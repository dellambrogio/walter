// The test cases of testcases/*.md, run by an AI: one headless `claude -p` or `agy -p` agent per case and target,
// driving its own headless Chrome through the Chrome DevTools MCP server. It follows the steps, checks the Expected
// and ends with PASS, FAIL: <what happened> or SKIP: <why>. Each run gets a folder,
// .test-runs/<time>-<target>/, with report.md and report.html.
//
//   node tools/qa/run.mjs [desktop|mobile|all] [name] [--html]      (or: just qa [target] [name] [--html])
//
// --html: open report.html in the browser when the run is over.
//
// name: a case id (SF-01), an area prefix (SF), or words of a title; none runs them all.
// QA_AGENT: claude or agy (default: agy when called from Antigravity, else claude).
// QA_DRY=1: only list the cases. QA_JOBS: agents at a time (default 3). QA_BUDGET: dollars at most per case
// (claude --max-budget-usd). QA_URL: the app (default the dev server, started when it isn't running).

import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CASES_DIR = join(ROOT, 'testcases')
const URL_ = process.env.QA_URL ?? 'http://localhost:5173/walter/'
const JOBS = Number(process.env.QA_JOBS ?? 3)
const AGENT = (process.env.QA_AGENT || (process.env.ANTIGRAVITY_AGENT ? 'agy' : 'claude')).trim().toLowerCase()
if (!['claude', 'agy'].includes(AGENT)) {
  console.error(`QA_AGENT: claude or agy (not "${AGENT}")`)
  process.exit(2)
}

const TARGETS = {
  desktop: { viewport: '1280x800', about: 'a desktop browser, window 1280 × 800, mouse and keyboard' },
  mobile: { viewport: '360x740', about: 'a phone: 360 × 740 portrait, touch (emulate a mobile device with touch if your tools allow; else use the narrow window)' },
}

const argv = process.argv.slice(2)
const html = argv.includes('--html') // open the HTML report in the browser
const [target = 'all', ...nameWords] = argv.filter((a) => a !== '--html')
const name = nameWords.join(' ').trim()
if (!['desktop', 'mobile', 'all'].includes(target)) {
  console.error(`target: desktop, mobile or all (not "${target}")`)
  process.exit(2)
}
const targets = target === 'all' ? ['desktop', 'mobile'] : [target]

// The cases: each `### ID Title` of a file, with the file's own intro (e.g. "Run on Android…")
function readCases() {
  const cases = []
  for (const file of readdirSync(CASES_DIR).filter((f) => /^\d\d-.*\.md$/.test(f)).sort()) {
    const text = readFileSync(join(CASES_DIR, file), 'utf8')
    const [head, ...parts] = text.split(/^### /m)
    const intro = head.replace(/^# .*\n/, '').trim()
    for (const part of parts) {
      const [titleLine, ...body] = part.split('\n')
      const [id, ...title] = titleLine.trim().split(' ')
      cases.push({ file, id, title: title.join(' '), intro, body: body.join('\n').trim(), phoneOnly: file.startsWith('08-') })
    }
  }
  return cases
}

const matches = (c) => {
  if (!name) return true
  const q = name.toLowerCase()
  const id = c.id.toLowerCase()
  if (/^[a-z]{2}(-\d+)?$/.test(q)) return id === q || id.startsWith(`${q}-`) // a case or an area
  return `${id} ${c.title.toLowerCase()}`.includes(q)
}

const setup = readFileSync(join(CASES_DIR, 'README.md'), 'utf8').match(/## Setup\n([\s\S]*?)\n## /)?.[1].trim() ?? ''

function prompt(c, t) {
  return `You are a QA tester of Walter, a web map of Swiss hikes (MapLibre). Run one manual test case in the browser
your chrome-devtools tools control, and judge it.

The app: ${URL_}
The browser: ${TARGETS[t].about}. It is a fresh profile: no settings, no saved hikes.

How the test cases are run (testcases/README.md):
${setup}

${c.intro ? `About this area:\n${c.intro}\n\n` : ''}The test case (testcases/${c.file}):
### ${c.id} ${c.title}
${c.body}

How to work:
- Do what a person would: click, type, press keys, scroll, take screenshots and snapshots to see the page.
- The map is a canvas. To find something drawn on it (a stage line, a webcam, a hut…), evaluate script with the
  MapLibre map at window.__walterMap: e.g. queryRenderedFeatures(undefined, { layers: ['stages-hit'] }) and
  project() a coordinate to screen pixels, then click there. Layer ids: stages-hit (SchweizMobil stages),
  my-hikes-hit, webcams, huts, lifts-hit, carsharing, place-<kind>, overlay-<id>. Wait for the map to settle
  (no isMoving(), areTilesLoaded()) before reading it.
- Set up what "Needs" asks for through the app itself (Settings, the dock…) unless that is impossible.
- Check every point of "Expected". Something outside the browser (another device, the home screen, a clipboard
  paste into another app) can't be checked: say so.
- Don't change anything but this browser's page. Use only the chrome-devtools browser tools (no shell commands or file access). Be quick: no more steps than the case needs.

End your answer with one line, exactly one of:
PASS
FAIL: <what differed from Expected, briefly>
SKIP: <why it can't be run here>`
}

/** Runs one agent; resolves to { verdict, note, text, seconds } */
function runCase(c, t) {
  const dir = mkdtempSync(join(tmpdir(), 'walter-qa-'))
  const mcpArgs = ['-y', 'chrome-devtools-mcp@latest', '--headless', '--isolated', '--chrome-arg=--enable-unsafe-swiftshader', `--viewport=${TARGETS[t].viewport}`]
  const mcpConfig = JSON.stringify({ mcpServers: { 'chrome-devtools': { command: 'npx', args: mcpArgs } } })
  let cmd, cmdArgs
  if (AGENT === 'agy') {
    const pluginDir = join(dir, '.agents', 'plugins', 'chrome-devtools')
    mkdirSync(pluginDir, { recursive: true })
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({ name: 'chrome-devtools' }))
    writeFileSync(join(pluginDir, 'mcp_config.json'), mcpConfig)
    cmd = process.env.ANTIGRAVITY_AGENTAPI_EXE || 'agy'
    cmdArgs = ['-p', prompt(c, t), '--output-format', 'json', '--disable-slash-commands', '--dangerously-skip-permissions']
  } else {
    const mcp = join(dir, 'mcp.json')
    writeFileSync(mcp, mcpConfig)
    cmd = 'claude'
    cmdArgs = ['-p', prompt(c, t), '--mcp-config', mcp, '--strict-mcp-config', '--allowedTools', 'mcp__chrome-devtools', '--tools', '', '--output-format', 'json', ...(process.env.QA_BUDGET ? ['--max-budget-usd', process.env.QA_BUDGET] : [])]
  }
  const started = Date.now()
  return new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    let done = false
    const finish = (res) => {
      if (done) return
      done = true
      rmSync(dir, { recursive: true, force: true })
      resolve(res)
    }
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('error', (e) => finish({ verdict: 'ERROR', note: e.message, text: e.message, seconds: Math.round((Date.now() - started) / 1000) }))
    child.on('close', () => {
      const seconds = Math.round((Date.now() - started) / 1000)
      let text = ''
      try {
        const parsed = JSON.parse(out)
        text = parsed.result ?? parsed.response ?? parsed.error ?? ''
      } catch {
        text = (out || err).trim()
      }
      const last = text.trim().split('\n').reverse().find((l) => /^(PASS|FAIL|SKIP)\b/.test(l.trim()))?.trim()
      if (!last) return finish({ verdict: 'ERROR', note: (err || text).trim().split('\n').slice(-3).join(' ') || 'no verdict', text, seconds })
      const [, verdict, note = ''] = last.match(/^(PASS|FAIL|SKIP):?\s*(.*)$/)
      finish({ verdict, note, text, seconds })
    })
  })
}

async function serverUp() {
  try {
    return (await fetch(URL_)).ok
  } catch {
    return false
  }
}

async function main() {
  const jobs = []
  for (const t of targets) for (const c of readCases().filter(matches)) if (t === 'mobile' || !c.phoneOnly) jobs.push({ c, t })
  if (!jobs.length) {
    console.error(`No test case matches "${name}"`)
    process.exit(2)
  }

  if (process.env.QA_DRY) {
    console.log(`(agent: ${AGENT}${html ? '; --html: a report page would open after the run' : ''})`)
    for (const { c, t } of jobs) console.log(`[${t}] ${c.id} ${c.title}`)
    return
  }

  let server = null
  if (!(await serverUp())) {
    if (process.env.QA_URL) throw new Error(`${URL_} is not reachable`)
    console.log('Starting the dev server…')
    server = spawn('npx', ['vite', '--port', '5173', '--strictPort'], { cwd: join(ROOT, 'app'), stdio: 'ignore', detached: true })
    for (let i = 0; i < 60 && !(await serverUp()); i++) await new Promise((r) => setTimeout(r, 1000))
  }

  console.log(`${jobs.length} case${jobs.length === 1 ? '' : 's'} (${targets.join(', ')}, ${AGENT}), ${JOBS} at a time\n`)
  const results = []
  let next = 0
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++]
      const r = await runCase(job.c, job.t)
      results.push({ ...job, ...r })
      console.log(`${r.verdict.padEnd(5)} [${job.t}] ${job.c.id} ${job.c.title}${r.note ? ` — ${r.note}` : ''} (${r.seconds}s)`)
    }
  }
  await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, worker))
  if (server) process.kill(-server.pid)

  // The report: the cases in order, with each agent's account
  const order = (r) => jobs.findIndex((j) => j.c === r.c && j.t === r.t)
  results.sort((a, b) => order(a) - order(b))
  const tally = (v) => results.filter((r) => r.verdict === v).length
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const outDir = join(ROOT, '.test-runs', `${stamp}-${target}`)
  mkdirSync(outDir, { recursive: true })
  const title = `QA run ${stamp} (${targets.join(', ')}, ${AGENT}${name ? `, "${name}"` : ''})`
  const report = join(outDir, 'report.md')
  writeFileSync(
    report,
    [
      `# ${title}`,
      '',
      `${tally('PASS')} pass, ${tally('FAIL')} fail, ${tally('SKIP')} skipped, ${tally('ERROR')} errors`,
      '',
      '| Verdict | Target | Case | Note | Time |',
      '| --- | --- | --- | --- | --- |',
      ...results.map((r) => `| ${r.verdict} | ${r.t} | ${r.c.id} ${r.c.title} | ${(r.note ?? '').replace(/\|/g, '\\|')} | ${r.seconds}s |`),
      '',
      ...results.flatMap((r) => [`## ${r.c.id} ${r.c.title} [${r.t}]: ${r.verdict}${r.note ? `: ${r.note}` : ''}`, '', r.text.trim(), '']),
    ].join('\n'),
  )
  const page = join(outDir, 'report.html')
  writeFileSync(page, htmlReport({ title, results, tally }))
  if (html) spawn('xdg-open', [page], { stdio: 'ignore', detached: true }).unref()
  console.log(`\n${tally('PASS')} pass, ${tally('FAIL')} fail, ${tally('SKIP')} skipped, ${tally('ERROR')} errors. Reports: ${outDir}/ (report.md, report.html)`)
  process.exit(tally('FAIL') || tally('ERROR') ? 1 : 0)
}

const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])

/** The report as one self-contained page: the tally, then a row per case that opens to the case and the agent's account */
function htmlReport({ title, results, tally }) {
  const colours = { PASS: '#1baf7a', FAIL: '#e5322d', SKIP: '#8a8984', ERROR: '#eb6834' }
  const rows = results
    .map(
      (r) => `<details class="${r.verdict.toLowerCase()}"${r.verdict === 'FAIL' || r.verdict === 'ERROR' ? ' open' : ''}>
  <summary><span class="verdict" style="background:${colours[r.verdict]}">${r.verdict}</span>
    <span class="target">${r.t}</span> <strong>${esc(r.c.id)}</strong> ${esc(r.c.title)}
    ${r.note ? `<span class="note">${esc(r.note)}</span>` : ''}<span class="time">${r.seconds}s</span></summary>
  <div class="body">
    <h3>The case <small>testcases/${esc(r.c.file)}</small></h3><pre>${esc(r.c.body)}</pre>
    <h3>The agent</h3><pre>${esc(r.text.trim() || '(nothing)')}</pre>
  </div>
</details>`,
    )
    .join('\n')
  const counts = ['PASS', 'FAIL', 'SKIP', 'ERROR'].map((v) => `<span class="count" style="color:${colours[v]}">${tally(v)} ${v.toLowerCase()}</span>`).join('')
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  body { margin: 0 auto; max-width: 1000px; padding: 24px; font: 14px/1.45 system-ui, sans-serif; color: #0b0b0b; background: #f4f3ef; }
  h1 { font-size: 20px; margin: 0 0 6px; }
  .counts { display: flex; gap: 16px; margin: 0 0 20px; font-weight: 700; font-size: 15px; }
  .filter { margin: 0 0 12px; display: flex; gap: 6px; }
  .filter button { font: inherit; padding: 3px 10px; border: 1px solid #d8d6d0; border-radius: 999px; background: #fff; cursor: pointer; }
  .filter button[aria-pressed=true] { background: #0b0b0b; color: #fff; border-color: #0b0b0b; }
  details { background: #fff; border-radius: 10px; margin: 0 0 6px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  summary { display: flex; align-items: baseline; gap: 8px; padding: 9px 12px; cursor: pointer; }
  .verdict { flex: none; width: 46px; text-align: center; color: #fff; font-size: 11px; font-weight: 700; border-radius: 4px; padding: 1px 0; }
  .target { color: #6b6a66; font-size: 12px; }
  .note { color: #52514e; flex: 1; }
  .time { margin-left: auto; color: #8a8984; font-size: 12px; }
  .body { padding: 0 14px 12px; border-top: 1px solid #eee; }
  h3 { font-size: 13px; margin: 12px 0 4px; } h3 small { font-weight: 400; color: #8a8984; }
  pre { white-space: pre-wrap; margin: 0; padding: 10px; background: #f7f6f2; border-radius: 6px; font: 12.5px/1.45 ui-monospace, monospace; }
</style></head><body>
<h1>${esc(title)}</h1>
<div class="counts">${counts}</div>
<div class="filter">${['all', 'pass', 'fail', 'skip', 'error'].map((v) => `<button aria-pressed="${v === 'all'}" data-v="${v}">${v}</button>`).join('')}</div>
${rows}
<script>
  for (const b of document.querySelectorAll('.filter button'))
    b.onclick = () => {
      for (const o of document.querySelectorAll('.filter button')) o.setAttribute('aria-pressed', o === b)
      for (const d of document.querySelectorAll('details')) d.hidden = b.dataset.v !== 'all' && !d.classList.contains(b.dataset.v)
    }
</script>
</body></html>
`
}

main()
