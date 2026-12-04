import { execSync } from 'node:child_process'
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Served from GitHub Pages at https://dellambrogio.github.io/walter/
const BASE = '/walter/'
const PROCESSED = resolve(import.meta.dirname, '../data/processed')

const TYPES: Record<string, string> = {
  '.json': 'application/json',
  '.geojson': 'application/geo+json',
  '.gz': 'application/octet-stream',
  '.pmtiles': 'application/octet-stream',
  '.md': 'text/markdown; charset=utf-8',
}

/**
 * In dev, <base>/data/ is the local bundle (`just export-static`), and
 * <base>/data/personal/ the personal one (`just export-static --personal`), which never goes to the site.
 * Range requests are answered, as GitHub Pages does, for the PMTiles file.
 */
function localData(): Plugin {
  const folders: [string, string][] = [
    [`${BASE}data/personal/`, join(PROCESSED, 'personal')],
    [`${BASE}data/`, join(PROCESSED, 'static')],
  ]
  return {
    name: 'walter-local-data',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0])
        const match = folders.find(([prefix]) => url.startsWith(prefix))
        if (!match) return next()
        const [prefix, root] = match
        const file = url === prefix ? root : normalize(join(root, url.slice(prefix.length)))
        if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
          res.statusCode = 404
          return res.end()
        }
        const size = statSync(file).size
        res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream')
        res.setHeader('Accept-Ranges', 'bytes')
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
        if (range) {
          const start = Number(range[1])
          const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
          res.statusCode = 206
          res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
          res.setHeader('Content-Length', end - start + 1)
          return createReadStream(file, { start, end }).pipe(res)
        }
        res.setHeader('Content-Length', size)
        createReadStream(file).pipe(res)
      })
    },
  }
}

// The opentransportdata.swiss key for the trip tracks (data_providers/sbb/ojp.ts): from the environment (the
// deploy workflow's secret) or .secrets/ locally. The browser calls the API with it, so it ends up in the site.
const OJP_SECRET = resolve(import.meta.dirname, '../.secrets/opentransportdata.swiss')
const OJP_KEY = (process.env.OJP_API_KEY ?? (existsSync(OJP_SECRET) ? readFileSync(OJP_SECRET, 'utf8') : '')).trim()

// The version (package.json) and what it was built from, for the About dialog and storage/version.ts
const VERSION = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8')).version as string
function commit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7)
  try {
    return execSync('git rev-parse --short HEAD', { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return ''
  }
}

export default defineConfig({
  base: BASE,
  define: {
    __OJP_KEY__: JSON.stringify(OJP_KEY),
    __APP_VERSION__: JSON.stringify(VERSION),
    __BUILD_COMMIT__: JSON.stringify(commit()),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [react(), localData()],
  server: { host: true },
})
