// Walter's performance, measured the same way each time, to compare a change with the runs before it.
//
//   node perf/runner/run.mjs [local|live] [desktop|mobile] [--runs 3] [scenario …]   (or: just perf …)
//
// local (default): this checkout, built for production (vite build) and served by vite preview with the local data
//   bundle (`just export-static`, and `just fog`, `just snow`, `just wind` for the weather layers), so it measures the
//   code as it is now. live: the site, https://heywalter.ch/.
// desktop (default): 1280 × 800. mobile: 390 × 844 at 2×, touch, the CPU slowed 4× and a 4G network (9 Mbit/s down,
//   150 ms), roughly a mid-range phone.
// Each scenario opens in a fresh headless Chrome (an empty cache, as a first visit) on this machine's GPU, so frame rates
// are this machine's: compare runs on the same machine. It waits until the network is quiet, then measures the frame
// rate idle and while the camera turns, pans and zooms. --runs: each scenario that many times, the median kept.
//
// Measured: the main bundle (local: its files, raw and gzipped), the load (page ready, the largest paint, when the
// network went quiet; kB fetched: the app's files, its data, the map's tiles and styles), the main thread's long frames
// (over 50 ms: how many, the longest, their blocking time), the JS heap, and the frame rate (fps, the 95th percentile
// and the worst frame, ms).
// Results (perf/.runs/, gitignored): <time>-<target>-<platform>/report.md (and result.json), each also in
// perf/.runs/history.json; the report compares with the last run of the same target and platform.

import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { launch, sleep } from '../../assets/runner/cdp.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUT = join(ROOT, 'perf', '.runs')
const HISTORY = join(OUT, 'history.json')
const FINDMAP = readFileSync(join(ROOT, 'assets', 'runner', 'findmap.js'), 'utf8')
const LIVE = 'https://heywalter.ch/'
const PORT = 4199

// The day after today in Switzerland: the weather, fog and snow forecasts all cover it
const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })

/** What is measured: the app as it opens from a link, in a fresh browser */
const SCENARIOS = {
  'hiking-2d': { about: 'Hiking, 2D, light base map', hash: '#map=7.3/46.8/8.23&base=light&activity=hiking' },
  'hiking-3d-weather': { about: 'Hiking, 3D, snow depth, fog and weather for tomorrow', hash: `#wxd=${tomorrow}&map=8.5/46.6/8.2/20/60&base=winter&ov=snow,fog,weather&3d=1&activity=hiking` },
  'xcski-3d': { about: 'Cross-country skiing, 3D, ski trails and wind', hash: '#map=8.5/46.6/8.2/0/60&base=winter&ov=xcski,wind&3d=1&activity=xcski' },
}

const PLATFORMS = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 390, height: 844, scale: 2, mobile: true, cpu: 4, network: { latency: 150, downloadThroughput: (9e6 / 8) | 0, uploadThroughput: (1.5e6 / 8) | 0 } },
}

const argv = process.argv.slice(2)
const runsAt = argv.indexOf('--runs')
const RUNS = runsAt >= 0 ? Number(argv[runsAt + 1]) : 3
if (!(RUNS >= 1)) usage('--runs: a number, 1 or more')
const words = argv.filter((a, i) => !a.startsWith('--') && i !== runsAt + 1)
const target = words.find((w) => w === 'local' || w === 'live') ?? 'local'
const platform = words.find((w) => w in PLATFORMS) ?? 'desktop'
const picked = words.filter((w) => w !== target && w !== platform)
for (const s of picked) if (!(s in SCENARIOS)) usage(`no scenario "${s}" (${Object.keys(SCENARIOS).join(', ')})`)
const scenarios = picked.length ? picked : Object.keys(SCENARIOS)

function usage(msg) {
  console.error(`${msg}\nusage: node perf/runner/run.mjs [local|live] [desktop|mobile] [--runs 3] [${Object.keys(SCENARIOS).join('|')} …]`)
  process.exit(2)
}

// --- The local build, served as the site would be ---

/** The production build of this checkout in a temporary folder, and its files' sizes */
function build() {
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'walter-perf-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'warn'], { cwd: join(ROOT, 'app'), stdio: ['ignore', 'ignore', 'inherit'] })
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
  const server = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(PORT), '--strictPort'], { cwd: join(ROOT, 'app'), stdio: 'ignore', detached: true })
  const url = `http://localhost:${PORT}/walter/`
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

async function measure(base, scenario) {
  const p = PLATFORMS[platform]
  const b = await launch({ width: p.width, height: p.height, gpu: true })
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
        inflight.add(params.requestId)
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
    // the long frames from the start: an observer registered before the page's own code runs
    await b.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.__loaf = []; new PerformanceObserver((l) => window.__loaf.push(...l.getEntries().map((e) => [e.startTime, e.duration, e.blockingDuration]))).observe({ type: 'long-animation-frame', buffered: true })`,
    })

    const t0 = Date.now()
    await b.send('Page.navigate', { url: base + SCENARIOS[scenario].hash })
    // quiet: nothing in flight (a long poll aside) for 2.5 s, at most 60 s
    while (Date.now() - t0 < 60_000) {
      await sleep(250)
      if (Date.now() - t0 > 3000 && inflight.size === 0 && Date.now() - lastNet > 2500) break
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
    if (!(await b.evaluate(FINDMAP))) throw new Error('the map was not found on the page')
    const motion = await b.evaluate(`(async () => {
      const map = window.__map
      const sample = async (run) => {
        const t = []
        let on = true
        const f = (ts) => { if (!on) return; t.push(ts); requestAnimationFrame(f) }
        requestAnimationFrame(f)
        await run()
        on = false
        const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b)
        return { fps: Math.round((t.length - 1) / ((t.at(-1) - t[0]) / 1000)), p95Ms: Math.round(d[Math.floor(d.length * 0.95)]), worstMs: Math.round(d.at(-1)) }
      }
      const move = (opts) => new Promise((r) => { map.once('moveend', r); map.easeTo({ ...opts, duration: 2500 }) })
      const idle = await sample(() => new Promise((r) => setTimeout(r, 2000)))
      const c = map.getCenter()
      const moving = await sample(async () => {
        await move({ bearing: map.getBearing() + 60 })
        await move({ center: [c.lng + 0.3, c.lat - 0.15] })
        await move({ zoom: map.getZoom() + 1.5 })
      })
      return { idle, moving }
    })()`)
    load.kB = Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, Math.round(v / 1024)]))
    load.heapMB = Math.max(load.heapMB, await b.evaluate(`Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)`))
    return { ...load, fpsIdle: motion.idle.fps, fps: motion.moving.fps, p95Ms: motion.moving.p95Ms, worstMs: motion.moving.worstMs }
  } finally {
    await b.close()
  }
}

const median = (xs) => {
  const s = xs.filter((x) => x != null).sort((a, b) => a - b)
  return s.length ? s[(s.length - 1) >> 1] : null
}

/** The median of each number over the runs (kB per kind too) */
function medianOf(results) {
  const out = {}
  for (const k of Object.keys(results[0])) {
    out[k] = typeof results[0][k] === 'object' && results[0][k] ? Object.fromEntries(Object.keys(results[0][k]).map((j) => [j, median(results.map((r) => r[k][j]))])) : median(results.map((r) => r[k]))
  }
  return out
}

// --- The report ---

const COLUMNS = [
  // [label, value of a result, lower is better]
  ['Quiet (s)', (r) => r.quietMs / 1000, true],
  ['Largest paint (s)', (r) => (r.lcpMs ?? 0) / 1000, true],
  ['Long frames', (r) => r.longFrames, true],
  ['Blocking (ms)', (r) => r.blockingMs, true],
  ['App kB', (r) => r.kB.app, true],
  ['Data kB', (r) => r.kB.data, true],
  ['Map kB', (r) => r.kB.map, true],
  ['Heap MB', (r) => r.heapMB, true],
  ['fps idle', (r) => r.fpsIdle, false],
  ['fps moving', (r) => r.fps, false],
  ['p95 frame (ms)', (r) => r.p95Ms, true],
  ['Worst frame (ms)', (r) => r.worstMs, true],
]

const fmt = (v) => (v == null ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(2))

/** A value with its change from before, when it changed by more than noise (5 % and one unit of its scale) */
function cell(v, before, lowerBetter) {
  if (before == null || v == null) return fmt(v)
  const d = v - before
  if (Math.abs(d) < Math.max(Math.abs(before) * 0.05, Number.isInteger(v) ? 1 : 0.05)) return fmt(v)
  const better = lowerBetter ? d < 0 : d > 0
  return `${fmt(v)} (${d > 0 ? '+' : ''}${fmt(Number.isInteger(d) ? d : Math.round(d * 100) / 100)} ${better ? '✓' : '✗'})`
}

function report(run, previous) {
  const lines = [
    `# Performance: ${run.target}, ${run.platform}`,
    '',
    `${run.at} · ${run.url} · commit ${run.commit}${run.dirty ? ' (with uncommitted changes)' : ''} · ${run.gpu} · median of ${run.runs} run${run.runs > 1 ? 's' : ''}`,
    previous ? `Compared with ${previous.at} (commit ${previous.commit}${previous.dirty ? ', with uncommitted changes' : ''}): ✓ better, ✗ worse, changes under 5 % not shown.` : 'No earlier run of this target and platform to compare with.',
    '',
  ]
  if (run.bundle) {
    const total = (k) => run.bundle.reduce((s, f) => s + f[k], 0)
    const before = previous?.bundle && Object.fromEntries(['kB', 'gzipKB'].map((k) => [k, previous.bundle.reduce((s, f) => s + f[k], 0)]))
    lines.push('## Bundle', '', '| File | kB | gzip kB |', '|---|---:|---:|')
    for (const f of run.bundle) lines.push(`| ${f.file} | ${f.kB} | ${f.gzipKB} |`)
    lines.push(`| **all** | **${cell(total('kB'), before?.kB, true)}** | **${cell(total('gzipKB'), before?.gzipKB, true)}** |`, '')
  }
  lines.push('## Scenarios', '', `| Scenario | ${COLUMNS.map(([l]) => l).join(' | ')} |`, `|---|${COLUMNS.map(() => '---:').join('|')}|`)
  for (const [name, r] of Object.entries(run.scenarios)) {
    const p = previous?.scenarios?.[name]
    lines.push(`| ${name} | ${COLUMNS.map(([, f, low]) => cell(f(r), p ? f(p) : null, low)).join(' | ')} |`)
  }
  lines.push('', ...Object.keys(run.scenarios).map((n) => `- **${n}**: ${SCENARIOS[n].about}`), '')
  lines.push(
    'Quiet: when the network went quiet after opening the page. Long frames: main-thread frames over 50 ms while loading;',
    'blocking: their time past 50 ms. kB: fetched over the network (compressed). fps moving: while the camera turns, pans',
    'and zooms (7.5 s); p95 and worst: the frame times then.',
  )
  return lines.join('\n') + '\n'
}

// --- Run ---

const git = (...a) => execFileSync('git', a, { cwd: ROOT }).toString().trim()
let built, server
const stopAll = () => {
  server?.stop()
  if (built) rmSync(built.dir, { recursive: true, force: true })
}
process.on('SIGINT', () => { stopAll(); process.exit(130) })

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

  const results = {}
  for (const name of scenarios) {
    const runs = []
    for (let i = 0; i < RUNS; i++) {
      process.stdout.write(`${name} ${i + 1}/${RUNS}… `)
      const r = await measure(url, name)
      console.log(`quiet ${(r.quietMs / 1000).toFixed(1)} s, ${r.fps} fps moving, heap ${r.heapMB} MB`)
      runs.push(r)
    }
    results[name] = medianOf(runs)
  }

  const at = new Date()
  const run = {
    at: at.toISOString(), target, platform, url, runs: RUNS, gpu,
    commit: git('rev-parse', '--short', 'HEAD'), dirty: target === 'local' && git('status', '--porcelain', '--', 'app').length > 0,
    bundle: built?.files ?? null, scenarios: results,
  }
  mkdirSync(OUT, { recursive: true })
  const history = existsSync(HISTORY) ? JSON.parse(readFileSync(HISTORY, 'utf8')) : []
  const previous = history.filter((h) => h.target === target && h.platform === platform).at(-1)
  const folder = join(OUT, `${at.toISOString().slice(0, 19).replaceAll(':', '-')}-${target}-${platform}`)
  mkdirSync(folder, { recursive: true })
  const md = report(run, previous)
  writeFileSync(join(folder, 'report.md'), md)
  writeFileSync(join(folder, 'result.json'), JSON.stringify(run, null, 2) + '\n')
  history.push(run)
  writeFileSync(HISTORY, JSON.stringify(history, null, 1) + '\n')
  console.log('\n' + md + `\n${join(folder, 'report.md')}`)
} catch (e) {
  console.error(e.message ?? e)
  process.exitCode = 1
} finally {
  stopAll()
}
