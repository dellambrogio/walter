// The performance results in the browser: where it stands, each number over the runs, two runs compared, the traces.
// Reads perf/.runs/perf.db. For this machine only (127.0.0.1).
//
//   node perf/ui/server.mjs [--port 8096] [--open]   (or: just perf-ui)

import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { openStore, PERF_DIR, RUNS_DIR } from '../runner/store.mjs'

const argv = process.argv.slice(2)
const portAt = argv.indexOf('--port')
const PORT = portAt < 0 ? 8096 : Number(argv[portAt + 1])
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  console.error('--port: a number from 1 to 65535')
  process.exit(2)
}
const HOSTS = [`127.0.0.1:${PORT}`, `localhost:${PORT}`]
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"

const store = openStore()

function answer(url) {
  if (url.pathname === '/') return { type: 'text/html; charset=utf-8', body: readFileSync(join(PERF_DIR, 'ui', 'index.html')) }
  if (url.pathname === '/metrics.mjs') return { type: 'text/javascript; charset=utf-8', body: readFileSync(join(PERF_DIR, 'runner', 'metrics.mjs')) }
  if (url.pathname === '/api/runs') return { type: 'application/json', body: JSON.stringify(store.runs()) }
  if (url.pathname === '/trace') {
    // only a run's own traces, by the names store.runs lists: nothing else in perf/.runs/ is served
    const id = url.searchParams.get('id')
    const name = url.searchParams.get('name')
    if (!store.runs().find((r) => r.id === id)?.traces.includes(name)) return null
    return { type: 'application/gzip', body: readFileSync(join(RUNS_DIR, id, name)) }
  }
  return null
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
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken: ${url} may be open already, or give another with --port` : e.message)
  process.exit(1)
})
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Performance results on ${url} (Ctrl-C to stop)`)
  if (argv.includes('--open')) spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
})
