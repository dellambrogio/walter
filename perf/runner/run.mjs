// Walter's performance, measured the same way each time, to compare a change with the runs before it.
//
//   node perf/runner/run.mjs [local|live] [desktop|mobile] [--runs 3] [--trace] [scenario …]   (or: just perf …)
//
// local (default): this checkout, built for production (vite build) and served by vite preview with the local data
//   bundle (`just export-static`, and `just fog`, `just snow`, `just wind` for the weather layers), so it measures the
//   code as it is now. live: the site, https://heywalter.ch/.
// desktop (default): 1280 × 800. mobile: 390 × 844 at 2×, touch, the CPU slowed 4× and a 4G network (9 Mbit/s down,
//   150 ms), roughly a mid-range phone.
// Each scenario opens in a fresh headless Chrome (an empty cache, but the Welcome closed already) on this machine's GPU, so frame rates
// are this machine's: compare runs on the same machine. It waits until the network is quiet, then measures the frame
// rate idle and while the camera turns, pans and zooms, or, in the scenarios of the lists, the card and Plan
// (journeys.mjs), while the page scrolls. --runs: each scenario that many times, the median told.
// A QA run (`just qa`) on this machine slows everything down: a measurement waits for it to end (QA_WAIT_MS in all), is
// taken again when one started meanwhile, and the report says so if some were still taken beside one.
// --trace: each scenario once more, not counted, recorded as a trace that Perfetto (ui.perfetto.dev) or Chrome's
// Performance panel opens: what the main thread, the workers and the GPU were doing, frame by frame.
//
// Measured: the main bundle (local: its files, raw and gzipped), the load (page ready, the largest paint, when the
// network went quiet; kB fetched: the app's files, its data, the map's tiles and styles), the main thread's long frames
// (over 50 ms: how many, the longest, their blocking time), the JS heap, and the frame rate (fps, the 95th percentile
// and the worst frame, ms), and the slowest answer to a tap or a key.
// Results (perf/.runs/, gitignored): every measurement in the database perf.db (store.mjs; `just perf-ui` shows it), and
// <time>-<target>-<platform>/report.md, which compares with the last run like it (metrics.mjs), with its traces.

import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { launch, sleep } from '../../media/scripts/shared/cdp.mjs'
import { go, IN_PAGE, JOURNEYS } from './journeys.mjs'
import { BUNDLE, change, METRICS, previousOf, SCENARIOS, show } from './metrics.mjs'
import { openStore, runId, RUNS_DIR } from './store.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const FINDMAP = readFileSync(join(ROOT, 'media', 'scripts', 'shared', 'findmap.js'), 'utf8')
const VERSION = JSON.parse(readFileSync(join(ROOT, 'web', 'package.json'), 'utf8')).version
const LIVE = 'https://heywalter.ch/'
const PORT = 4199

// The day after today in Switzerland: the weather, fog and snow forecasts all cover it
const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })

const PLATFORMS = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 390, height: 844, scale: 2, mobile: true, cpu: 4, network: { latency: 150, downloadThroughput: (9e6 / 8) | 0, uploadThroughput: (1.5e6 / 8) | 0 } },
}

const argv = process.argv.slice(2)
const runsAt = argv.indexOf('--runs')
const RUNS = runsAt >= 0 ? Number(argv[runsAt + 1]) : 3
if (!(Number.isInteger(RUNS) && RUNS >= 1)) usage('--runs: a whole number, 1 or more')
const TRACE = argv.includes('--trace')
for (const a of argv) if (a.startsWith('--') && a !== '--runs' && a !== '--trace') usage(`no option ${a}`)
const words = argv.filter((a, i) => !a.startsWith('--') && (runsAt < 0 || i !== runsAt + 1))
const target = words.find((w) => w === 'local' || w === 'live') ?? 'local'
const platform = words.find((w) => w in PLATFORMS) ?? 'desktop'
const picked = words.filter((w) => w !== target && w !== platform)
for (const s of picked) if (!(s in SCENARIOS)) usage(`no scenario "${s}" (${Object.keys(SCENARIOS).join(', ')})`)
const scenarios = picked.length ? picked : Object.keys(SCENARIOS)

function usage(msg) {
  console.error(`${msg}\nusage: node perf/runner/run.mjs [local|live] [desktop|mobile] [--runs 3] [--trace] [${Object.keys(SCENARIOS).join('|')} …]`)
  process.exit(2)
}

// --- The local build, served as the site would be ---

/** The production build of this checkout in a temporary folder, and its files' sizes */
function build() {
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'walter-perf-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'warn'], { cwd: join(ROOT, 'web'), stdio: ['ignore', 'ignore', 'inherit'] })
  const assets = join(dir, 'assets')
  const files = readdirSync(assets)
    .filter((f) => /\.(m?js|css)$/.test(f))
    .map((f) => {
      const bytes = readFileSync(join(assets, f))
      return { file: f, kB: Math.round(bytes.length / 1024), gzipKB: Math.round(gzipSync(bytes, { level: 9 }).length / 1024) }
    })
    .sort((a, b) => b.kB - a.kB)
  return { dir, files }
}

/** vite preview over the build, with the local data (vite.config.ts's localData); resolves once it answers */
async function preview(dir) {
  const server = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(PORT), '--strictPort'], { cwd: join(ROOT, 'web'), stdio: 'ignore', detached: true })
  const url = `http://localhost:${PORT}/`
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) return { url, stop: () => { try { process.kill(-server.pid) } catch {} } }
    } catch {}
    await sleep(200)
  }
  try { process.kill(-server.pid) } catch {}
  throw new Error(`vite preview didn't answer on ${url} (port ${PORT} taken?)`)
}

// --- One scenario in a fresh browser ---

// What a trace records: the page's own work, its frames, the GPU's, and the JS functions sampled
const TRACED = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'loading', 'v8.execute', 'blink.user_timing', 'gpu', 'latencyInfo', 'disabled-by-default-v8.cpu_profiler']

/** Ends the trace and gives it whole, gzipped JSON */
async function endTrace(b) {
  const complete = new Promise((r) => b.on(({ method, params }) => method === 'Tracing.tracingComplete' && r(params)))
  await b.send('Tracing.end')
  const { stream, dataLossOccurred } = await complete
  if (dataLossOccurred) console.warn('the trace filled its buffer: some of it is missing')
  const chunks = []
  for (;;) {
    const { data, base64Encoded, eof } = await b.send('IO.read', { handle: stream, size: 1 << 20 })
    chunks.push(Buffer.from(data, base64Encoded ? 'base64' : 'utf8'))
    if (eof) break
  }
  await b.send('IO.close', { handle: stream })
  return Buffer.concat(chunks)
}

let browser // the one open now, closed on Ctrl-C

// --- QA beside it ---

const QA_WAIT_MS = 10 * 60_000 // the longest a run waits for QA, over all its measurements
const QA_RETRIES = 2 // how often a measurement is taken again when QA started during it
let waited = 0

/** Whether the QA runner is running on this machine (false where pgrep is missing) */
function qaRunning() {
  try {
    execFileSync('pgrep', ['-f', '^([^ ]*/)?node ([^ ]*/)?qa/runner/run\\.mjs'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

/** Waits for QA to end, as long as there's time left for it */
async function qaOver() {
  if (!qaRunning() || waited >= QA_WAIT_MS) return
  process.stdout.write('waiting for QA to end… ')
  while (qaRunning() && waited < QA_WAIT_MS) {
    await sleep(2000)
    waited += 2000
  }
}

/** The scenario measured with no QA beside it, if that can be had: its numbers, and whether QA was running */
async function measureAlone(url, name) {
  for (let i = 0; ; i++) {
    await qaOver()
    let beside = qaRunning()
    const watch = setInterval(() => { beside ||= qaRunning() }, 1000)
    let r
    try {
      r = await measure(url, name)
    } finally {
      clearInterval(watch)
    }
    if (!beside || i >= QA_RETRIES || waited >= QA_WAIT_MS) return { r, beside }
    process.stdout.write('QA started, again… ')
  }
}

/** The scenario's numbers; with traceFile, also its trace (which slows it down: those numbers don't count) */
async function measure(base, scenario, traceFile) {
  const p = PLATFORMS[platform]
  const b = (browser = await launch({ width: p.width, height: p.height, gpu: true }))
  try {
    const origin = new URL(base).origin
    const requests = new Map() // requestId → { url, kind }
    const bytes = { app: 0, data: 0, map: 0 }
    const inflight = new Set()
    let lastNet = Date.now()
    b.on(({ method, params }) => {
      if (method === 'Network.requestWillBeSent') {
        const url = params.request.url
        if (url.startsWith('data:') || url.startsWith('blob:')) return
        const kind = !url.startsWith(origin) ? 'map' : url.includes('/data/') ? 'data' : 'app'
        requests.set(params.requestId, { url, kind })
        // a worker's script never says it has finished
        if (!/worker[^/]*\.m?js$|\/Workers\//.test(url)) inflight.add(params.requestId)
        lastNet = Date.now()
      } else if (method === 'Network.loadingFinished' || method === 'Network.loadingFailed') {
        const r = requests.get(params.requestId)
        if (r && method === 'Network.loadingFinished') bytes[r.kind] += params.encodedDataLength
        inflight.delete(params.requestId)
        lastNet = Date.now()
      }
    })
    await b.send('Network.enable')
    if (p.mobile) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: p.width, height: p.height, deviceScaleFactor: p.scale, mobile: true })
      await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    }
    if (p.cpu) await b.send('Emulation.setCPUThrottlingRate', { rate: p.cpu })
    if (p.network) await b.send('Network.emulateNetworkConditions', { offline: false, ...p.network })
    const { conditions } = SCENARIOS[scenario]
    const journey = JOURNEYS[SCENARIOS[scenario].journey]
    // a visitor who has been here: else the Welcome is over the map (web/src/storage/onboarding.ts)
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('walter.version', ${JSON.stringify(VERSION)})` })
    if (journey) {
      // without public transport: a plan would ask transport.opendata.ch, whose answers take as long as they take
      await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('walter.no-transit', 'true');${IN_PAGE}` })
    }
    if (conditions) {
      // as left by an earlier visit (web/src/ui/mobile/mapWeather.ts); the tab Weather is opened below, and tomorrow picked there, as links don't keep them
      const choice = JSON.stringify({ conditions, shadow: false, day: tomorrow, minutes: 600, legend: true })
      await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('walter.mobile.conditions', ${JSON.stringify(choice)})` })
    }
    // the long frames from the start: an observer registered before the page's own code runs
    await b.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.__loaf = []; new PerformanceObserver((l) => window.__loaf.push(...l.getEntries().map((e) => [e.startTime, e.duration, e.blockingDuration]))).observe({ type: 'long-animation-frame', buffered: true })`,
    })

    if (traceFile) await b.send('Tracing.start', { transferMode: 'ReturnAsStream', streamFormat: 'json', streamCompression: 'gzip', traceConfig: { recordMode: 'recordUntilFull', traceBufferSizeInKb: 400_000, includedCategories: TRACED, excludedCategories: ['*'] } })

    const t0 = Date.now()
    await b.send('Page.navigate', { url: base + SCENARIOS[scenario].hash(tomorrow) })
    if (conditions) {
      const press = async (what) => {
        while (!(await b.evaluate(`!!${what}`)) && Date.now() - t0 < 30_000) await sleep(50)
        await b.evaluate(`${what}.click()`)
      }
      await press(`[...document.querySelectorAll('.m-tabs button')].find((e) => e.textContent === 'Weather')`)
      await press(`document.querySelectorAll('[role="dialog"] .m-country-day')[1]`) // The next days: today, tomorrow
      await sleep(500)
      // a phone has the layers in a sheet, closed
      const seen = p.mobile ? conditions.length : await b.evaluate(`document.querySelectorAll('.m-weather .m-tiles [aria-checked="true"]').length`)
      if (seen !== conditions.length) throw new Error(`${seen} of ${conditions.length} conditions are on`)
    }
    // quiet: nothing in flight (a long poll aside) for 2.5 s, at most 60 s
    while (Date.now() - t0 < 60_000) {
      await sleep(250)
      if (SCENARIOS[scenario].flyover) {
        // it goes on loading as it flies: ready when it can be played
        if (await b.evaluate(`!!document.querySelector('.flyover-play:not(:disabled)')`)) break
      } else if (Date.now() - t0 > 3000 && inflight.size === 0 && Date.now() - lastNet > 2500) break
    }
    const load = await b.evaluate(`(async () => {
      const nav = performance.getEntriesByType('navigation')[0]
      const lcp = await new Promise((r) => { new PerformanceObserver((l) => { const e = l.getEntries(); r(e.at(-1)?.startTime ?? null) }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => r(null), 500) })
      const quiet = Math.max(0, ...performance.getEntriesByType('resource').map((r) => r.responseEnd))
      const long = window.__loaf.filter(([, d]) => d > 50)
      return {
        readyMs: Math.round(nav.domContentLoadedEventEnd), lcpMs: lcp && Math.round(lcp), quietMs: Math.round(quiet),
        longFrames: long.length, longestMs: Math.round(Math.max(0, ...long.map(([, d]) => d))), blockingMs: Math.round(long.reduce((s, [, , b]) => s + b, 0)),
        heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6),
      }
    })()`)
    if (SCENARIOS[scenario].flyover && !(await b.evaluate(`!!document.querySelector('.flyover-play:not(:disabled)')`))) throw new Error('the Flyover was not ready after 60 s')
    if (!(await b.evaluate(FINDMAP))) throw new Error('the map was not found on the page')
    // the main thread's time at work, of the time gone by, while f runs
    await b.send('Performance.enable')
    const work = async () => Object.fromEntries((await b.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
    const busy = async (f) => {
      const before = await work()
      const value = await f()
      const after = await work()
      return { ...value, busy: Math.round((100 * (after.TaskDuration - before.TaskDuration)) / (after.Timestamp - before.Timestamp)) }
    }
    await b.evaluate(`{
      const map = window.__map
      window.__glLost = false
      map.on('webglcontextlost', () => { window.__glLost = true })
      const glLost = () => window.__glLost || !map.style
      const sample = async (run) => {
        if (glLost()) throw new Error('WebGL context lost')
        const t = []
        let on = true
        const f = (ts) => { if (!on) return; t.push(ts); requestAnimationFrame(f) }
        requestAnimationFrame(f)
        try {
          await run()
        } finally {
          on = false
        }
        if (glLost()) throw new Error('WebGL context lost')
        const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b)
        return { fps: Math.round((t.length - 1) / ((t.at(-1) - t[0]) / 1000)), p95Ms: Math.round(d[Math.floor(d.length * 0.95)]), worstMs: Math.round(d.at(-1)) }
      }
      const move = (opts) => new Promise((resolve, reject) => {
        if (glLost()) return reject(new Error('WebGL context lost'))
        const done = (err) => {
          clearTimeout(timer)
          map.off('moveend', onEnd)
          map.off('webglcontextlost', onLost)
          err ? reject(err) : resolve()
        }
        const onEnd = () => done()
        const onLost = () => done(new Error('WebGL context lost'))
        const timer = setTimeout(() => done(new Error('moveend timed out after 15 s')), 15_000)
        map.on('moveend', onEnd)
        map.on('webglcontextlost', onLost)
        map.easeTo({ ...opts, duration: 2500 })
      })
      const c = map.getCenter()
      window.__idle = () => sample(() => new Promise((r) => setTimeout(r, 4000)))
      window.__flying = () => sample(() => new Promise((r) => setTimeout(r, 7500)))
      window.__scrolling = (selector) => sample(() => window.__scroll(selector, 7500))
      window.__moving = () => sample(async () => {
        await move({ bearing: map.getBearing() + 60 })
        await move({ center: [c.lng + 0.3, c.lat - 0.15] })
        await move({ zoom: map.getZoom() + 1.5 })
      })
    }`)
    let idle, moving
    if (SCENARIOS[scenario].flyover) {
      const press = (label) => b.evaluate(`document.querySelector('.flyover-play[aria-label="${label}"]')?.click()`)
      await press('Play') // if it isn't flying already
      moving = await busy(() => b.evaluate('window.__flying()'))
      await press('Pause')
      await sleep(1000)
      idle = await busy(() => b.evaluate('window.__idle()'))
    } else if (journey) {
      await go(b, journey.before, p.mobile)
      await sleep(1500) // what came with it is drawn
      idle = await busy(() => b.evaluate('window.__idle()'))
      moving = await busy(() => b.evaluate(`window.__scrolling(${JSON.stringify(journey.scroll)})`))
      await go(b, journey.after, p.mobile)
      const answers = (await b.evaluate('window.__answers')).sort((x, y) => y.ms - x.ms)
      load.answerMs = Math.max(16, answers[0]?.ms ?? 0)
      for (const a of answers.slice(0, 3)) console.log(`  ${a.ms} ms: ${a.what} (at ${a.at} ms, waited ${a.waited}, worked ${a.worked})`)
    } else {
      idle = await busy(() => b.evaluate('window.__idle()'))
      moving = await busy(() => b.evaluate('window.__moving()'))
    }
    if (traceFile) writeFileSync(traceFile, await endTrace(b))
    for (const [k, v] of Object.entries(bytes)) load[`${k}KB`] = Math.round(v / 1024)
    load.heapMB = Math.max(load.heapMB, await b.evaluate(`Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)`))
    await b.send('HeapProfiler.collectGarbage')
    const keptMB = await b.evaluate(`Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)`)
    return { ...load, keptMB, busyIdle: idle.busy, busyMoving: moving.busy, fpsIdle: idle.fps, fps: moving.fps, p95Ms: moving.p95Ms, worstMs: moving.worstMs }
  } finally {
    browser = null
    await b.close()
  }
}

// --- The report ---

/** A value with its change from before, when it's more than noise */
function cell(m, v, before) {
  const c = change(m, before, v)
  return c ? `${show(m, v)} (${c.by > 0 ? '+' : ''}${show(m, c.by)} ${c.better ? '✓' : '✗'})` : show(m, v)
}

function report(run, previous, disturbed) {
  const lines = [
    `# Performance: ${run.target}, ${run.platform}`,
    '',
    `${run.at} · ${run.url} · commit ${run.commit}${run.dirty ? ' (with uncommitted changes)' : ''} · ${run.gpu} · median of ${run.repeats} run${run.repeats > 1 ? 's' : ''}`,
    previous ? `Compared with ${previous.at} (commit ${previous.commit}${previous.dirty ? ', with uncommitted changes' : ''}): ✓ better, ✗ worse, changes under 5 % not shown.` : 'No earlier run like it to compare with.',
    '',
  ]
  if (disturbed.length) lines.push(`**Taken beside a QA run, so slower than they are:** ${disturbed.join(', ')}.`, '')
  if (run.bundle) {
    lines.push('## Bundle', '', '| File | kB | gzip kB |', '|---|---:|---:|')
    for (const f of run.bundle) lines.push(`| ${f.file} | ${f.kB} | ${f.gzipKB} |`)
    const kB = (r) => r?.bundle?.reduce((n, f) => n + f.kB, 0)
    lines.push(`| **all** | **${cell(BUNDLE, kB(run), kB(previous))}** | **${cell(BUNDLE, run.gzipKB, previous?.gzipKB)}** |`, '')
  }
  const names = Object.keys(run.scenarios)
  lines.push('## Scenarios', '', `| | ${names.join(' | ')} |`, `|---|${names.map(() => '---:').join('|')}|`)
  for (const m of METRICS) lines.push(`| ${m.label}${m.unit && ` (${m.unit})`} | ${names.map((n) => cell(m, run.scenarios[n][m.key], previous?.scenarios[n]?.[m.key])).join(' | ')} |`)
  lines.push('', ...names.map((n) => `- **${n}**: ${SCENARIOS[n].about}`), '', ...METRICS.map((m) => `- ${m.label}: ${m.about}`))
  return lines.join('\n') + '\n'
}

// --- Run ---

const git = (...a) => execFileSync('git', a, { cwd: ROOT }).toString().trim()
let built, server, store, id
const stopAll = () => {
  server?.stop()
  if (built) rmSync(built.dir, { recursive: true, force: true })
}
process.on('SIGINT', async () => {
  await browser?.close().catch(() => {})
  stopAll()
  process.exit(130)
})

try {
  let url = LIVE
  if (target === 'local') {
    if (!existsSync(join(ROOT, 'data', 'processed', 'static', 'stages.json'))) throw new Error("no local data bundle: run 'just export-static' first")
    process.stdout.write('Building… ')
    built = build()
    server = await preview(built.dir)
    url = server.url
    console.log(`served on ${url}`)
  }
  const gpu = await (async () => {
    const b = await launch({ width: 200, height: 200, gpu: true })
    try {
      return await b.evaluate(`(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown GPU' })()`)
    } finally {
      await b.close()
    }
  })()
  if (/swiftshader|llvmpipe/i.test(gpu)) console.warn(`warning: software rendering (${gpu}): the frame rates mean little`)

  const at = new Date().toISOString()
  id = runId(at, target, platform)
  const folder = join(RUNS_DIR, id)
  store = openStore()
  // live: the site's own commit isn't known, this is the checkout's
  store.startRun({
    id, at, target, platform, url, gpu, repeats: RUNS, planned: scenarios,
    commit: git('rev-parse', '--short', 'HEAD'), subject: git('log', '-1', '--format=%s'), dirty: target === 'local' && git('status', '--porcelain', '--', 'web').length > 0,
  }, built?.files)
  mkdirSync(folder, { recursive: true })
  const disturbed = [] // the measurements taken beside a QA run
  for (const name of scenarios) {
    for (let i = 1; i <= RUNS; i++) {
      process.stdout.write(`${name} ${i}/${RUNS}… `)
      const { r, beside } = await measureAlone(url, name)
      if (beside) disturbed.push(`${name} ${i}/${RUNS}`)
      store.addSample(id, name, i, r)
      console.log(`quiet ${(r.quietMs / 1000).toFixed(1)} s, ${r.fps} fps moving, kept ${r.keptMB} MB, busy ${r.busyIdle} % still, ${r.busyMoving} % moving${beside ? ', beside a QA run' : ''}`)
    }
    if (TRACE) {
      process.stdout.write(`${name} trace… `)
      await measure(url, name, join(folder, `${name}.trace.json.gz`))
      console.log('saved')
    }
  }
  store.endRun(id)

  const runs = store.runs()
  const run = runs.find((r) => r.id === id)
  const md = report(run, previousOf(run, runs), disturbed)
  writeFileSync(join(folder, 'report.md'), md)
  console.log(`\n${md}\n${join(folder, 'report.md')}\nIn the browser: just perf-ui`)
} catch (e) {
  console.error(e.message ?? e)
  if (store) store.endRun(id, String(e.message ?? e))
  process.exitCode = 1
} finally {
  stopAll()
}
