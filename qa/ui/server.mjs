// The QA results in the browser: where each case stands, what fails and since when, every run, and the one going on.
// Reads qa/testcases/ and qa/.runs/qa.db (and brings into it a report.md put in qa/.runs/ by hand). For this machine only (127.0.0.1).
//
//   node qa/ui/server.mjs [--port 8097] [--open]   (or: just qa-ui)

import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { isFlaky, key, openStore, QA_DIR, readCases, RUNS_DIR, standing, targetsOf } from '../runner/store.mjs'

const argv = process.argv.slice(2)
const portAt = argv.indexOf('--port')
const PORT = portAt < 0 ? 8097 : Number(argv[portAt + 1])
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  console.error('--port: a number from 1 to 65535')
  process.exit(2)
}
const HOSTS = [`127.0.0.1:${PORT}`, `localhost:${PORT}`]
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"

const store = openStore()
const tally = (results) => results.reduce((n, r) => ({ ...n, [r.verdict]: (n[r.verdict] ?? 0) + 1 }), {})

function overview() {
  const history = store.history()
  const allStats = store.stats()
  const fallbackSeconds = Math.round(allStats.totals.avg_seconds || 240)
  const measuredTokPerSec = allStats.totals.tokens > 0 && allStats.totals.avg_seconds > 0 && allStats.totals.results > 0
    ? allStats.totals.tokens / (allStats.totals.avg_seconds * allStats.totals.results)
    : null
  const tokPerSec = measuredTokPerSec ?? 1800 // ballpark (~250k tokens for a typical 140 s run incl. cache)
  const cases = readCases().map((c) => ({
    id: c.id,
    title: c.title,
    area: c.area,
    targets: Object.fromEntries(
      targetsOf(c).map((t) => {
        const runs = history[key(c, t)] ?? []
        const { at, note, seconds } = runs.at(-1) ?? {}
        const timed = runs.filter((r) => r.seconds > 0 && (r.verdict === 'PASS' || r.verdict === 'FAIL'))
        const estSeconds = timed.length
          ? Math.round(timed.reduce((n, r) => n + r.seconds, 0) / timed.length)
          : seconds > 0 ? seconds : fallbackSeconds
        const withTok = timed.filter((r) => r.tokens > 0)
        const estTokens = withTok.length
          ? Math.round(withTok.reduce((n, r) => n + r.tokens, 0) / withTok.length)
          : Math.round(estSeconds * tokPerSec)
        const timeBasis = timed.length ? `avg of ${timed.length} past run${timed.length === 1 ? '' : 's'}` : seconds > 0 ? 'last run' : 'global avg'
        const tokenBasis = withTok.length ? `avg of ${withTok.length} measured run${withTok.length === 1 ? '' : 's'}` : measuredTokPerSec ? 'scaled from measured tokens/s' : 'rough estimate from duration (~1.8k tok/s incl. cache)'
        return [t, { ...standing(c, runs), at, note, seconds, estSeconds, estTokens, timeBasis, tokenBasis, flaky: isFlaky(runs), past: runs.map((r) => ({ verdict: r.verdict, at: r.at })) }]
      }),
    ),
  }))
  const runs = store.runs().map(({ results, waiting, running, report, ...r }) => ({
    ...r,
    tally: tally(results),
    waiting: waiting.length,
    tokens: results.reduce((n, r) => n + (r.tokens ?? 0), 0),
    cached: results.reduce((n, r) => n + (r.cached ?? 0), 0),
    cost: results.some((x) => x.cost != null) ? results.reduce((n, x) => n + (x.cost ?? 0), 0) : null,
    running,
    seconds: r.byRunner && r.finished ? (Date.parse(r.finished) - Date.parse(r.at)) / 1000 : null,
  }))
  return { cases, runs }
}

function caseOf(id) {
  const c = readCases().find((x) => x.id === id)
  if (!c) return null
  const history = store.history()
  const { hash, ...rest } = c
  return { ...rest, targets: Object.fromEntries(targetsOf(c).map((t) => [t, { ...standing(c, history[key(c, t)]), runs: store.caseResults(id, t).map((r) => ({ ...r, edited: Boolean(r.hash) && r.hash !== hash })) }])) }
}

function statsOf() {
  const history = store.history()
  const byArea = new Map()
  for (const c of readCases()) {
    const row = byArea.get(c.area) ?? { area: c.area, pass: 0, fail: 0, error: 0, skip: 0, changed: 0, new: 0 }
    for (const t of targetsOf(c)) row[standing(c, history[key(c, t)]).state]++
    byArea.set(c.area, row)
  }
  return { ...store.stats(), byArea: [...byArea.values()] }
}

function answer(url) {
  const id = url.searchParams.get('id') ?? ''
  if (url.pathname.startsWith('/api/')) store.sync()
  if (url.pathname === '/') return { type: 'text/html; charset=utf-8', body: readFileSync(join(QA_DIR, 'ui', 'index.html')) }
  let value = null
  if (url.pathname === '/api/overview') value = overview()
  else if (url.pathname === '/api/stats') value = statsOf()
  else if (url.pathname === '/api/case') value = caseOf(id)
  else if (url.pathname === '/api/run') value = store.run(id)
  else if (url.pathname === '/image') {
    // only a run's own pictures, by the names store.run lists: nothing else in qa/.runs/ is served
    const name = url.searchParams.get('name') ?? ''
    if (!store.run(id)?.images.includes(name)) return null
    const ext = name.split('.').pop().toLowerCase()
    return { type: `image/${ext === 'jpg' ? 'jpeg' : ext}`, body: readFileSync(join(RUNS_DIR, id, name)) }
  }
  return value && { type: 'application/json', body: JSON.stringify(value) }
}

const server = createServer((req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' })
    res.end(body)
  }
  // another site's page can't read this through a name of its own that points here
  if (!HOSTS.includes(req.headers.host)) return send(403, 'text/plain', 'Forbidden')
  if (req.method !== 'GET') return send(405, 'text/plain', 'Read only')
  try {
    const a = answer(new URL(req.url, `http://${HOSTS[0]}`))
    return a ? send(200, a.type, a.body) : send(404, 'text/plain', 'Not found')
  } catch (e) {
    console.error(e)
    return send(500, 'text/plain', String(e.message))
  }
})
const url = `http://127.0.0.1:${PORT}/`
const open = () => argv.includes('--open') && spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken: ${url} may be open already, or give another with --port` : e.message)
  process.exit(1)
})
server.listen(PORT, '127.0.0.1', () => {
  console.log(`QA results on ${url} (Ctrl-C to stop)`)
  open()
})
