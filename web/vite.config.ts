import { execSync } from 'node:child_process'
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, relative, resolve } from 'node:path'
import { createGzip } from 'node:zlib'
import react from '@vitejs/plugin-react'
import { defineConfig, type Connect, type Plugin } from 'vite'

// Served from GitHub Pages at https://heywalter.ch/next/, beside app/, which is the site itself (.github/workflows/site.yml); in dev at the root
const SITE_BASE = '/next/'
const DATA_BASE = '/data/' // app/'s, for both: data_providers/bundle.ts
const PROCESSED = resolve(import.meta.dirname, '../data/processed')

const TYPES: Record<string, string> = {
  '.json': 'application/json',
  '.geojson': 'application/geo+json',
  '.gz': 'application/octet-stream',
  '.pmtiles': 'application/octet-stream',
  '.md': 'text/markdown; charset=utf-8',
}

/**
 * In dev and preview (a production build served locally), /data/ is the local bundle
 * (`just export-static`). Range requests are answered, as GitHub Pages does, for the PMTiles file.
 */
function localData(): Plugin {
  const prefix = DATA_BASE
  const root = join(PROCESSED, 'static')
  const serve: Connect.NextHandleFunction = (req, res, next) => {
    const url = decodeURIComponent((req.url ?? '').split('?')[0])
    if (!url.startsWith(prefix)) return next()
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
    if (/\.(geo)?json$/.test(file) && /\bgzip\b/.test(String(req.headers['accept-encoding']))) {
      res.setHeader('Content-Encoding', 'gzip') // as GitHub Pages does, so the bytes are those the site sends
      return createReadStream(file).pipe(createGzip()).pipe(res)
    }
    res.setHeader('Content-Length', size)
    createReadStream(file).pipe(res)
  }
  return {
    name: 'walter-local-data',
    configureServer: (server) => void server.middlewares.use(serve),
    configurePreviewServer: (server) => void server.middlewares.use(serve),
  }
}

/** <base>/cesium/ is CesiumJS's own files (its workers, textures and decoders), for the Flyover: served in dev, copied
 *  into the build. A browser downloads only those it uses, at the first flyover */
function cesiumFiles(): Plugin {
  const prefix = '/cesium/' // dev's: a build has them as files
  const root = resolve(import.meta.dirname, 'node_modules/@cesium/engine/Build')
  const types: Record<string, string> = { '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.jpg': 'image/jpeg', '.png': 'image/png' }
  return {
    name: 'walter-cesium-files',
    configureServer: (server) => void server.middlewares.use((req, res, next) => {
      const url = decodeURIComponent((req.url ?? '').split('?')[0])
      if (!url.startsWith(prefix)) return next()
      const file = normalize(join(root, url.slice(prefix.length)))
      if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
        res.statusCode = 404
        return res.end()
      }
      res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream')
      createReadStream(file).pipe(res)
    }),
    generateBundle() {
      for (const folder of ['Assets', 'ThirdParty', 'Workers']) {
        for (const file of readdirSync(join(root, folder), { recursive: true, withFileTypes: true })) {
          if (!file.isFile()) continue
          const path = join(file.parentPath, file.name)
          this.emitFile({ type: 'asset', fileName: `cesium/${relative(root, path)}`, source: readFileSync(path) })
        }
      }
    },
  }
}

/**
 * MapLibre bug (6.21 and 6.22): queryRenderedFeatures widens its hit area by maxPitchScaleFactor, worked
 * out from the screen's top-left corner. Tilted far enough that the corner is in the sky (about 72° and more), the
 * factor comes out negative and every query finds nothing: no stage, webcam, hut or hike could be clicked. The
 * corner is then past the horizon, so infinitely far: a large factor is the honest value. It only widens the
 * candidates; the exact hit test decides. Fails the build if a new MapLibre no longer has the code to patch.
 */
const PITCH_FACTOR = /(maxPitchScaleFactor\((\w+)\)\{if\(!\2\.pixelMatrixInverse\)return 1;[^}]*?return )([^;}]+\/\2\.cameraToCenterDistance)\}/
function maplibrePitchFix(): Plugin {
  return {
    name: 'walter-maplibre-pitch-fix',
    transform(code, id) {
      if (!/maplibre-gl\/dist\/maplibre-gl(-dev)?\.mjs$/.test(id.split('?')[0])) return
      if (!PITCH_FACTOR.test(code)) throw new Error('maplibrePitchFix: maxPitchScaleFactor not found in MapLibre; check whether the bug is fixed and drop the plugin')
      return { code: code.replace(PITCH_FACTOR, (_, head, _cam, expr) => `${head}(f=>f>0&&f<50?f:50)(${expr})}`), map: null }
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

// The data Release the deploy puts on the site (data/release.txt), for the Data dialog; '' on this machine, where
// the data is the local bundle, whatever was last published
function dataRelease(): string {
  const file = resolve(import.meta.dirname, '../data/release.txt')
  return process.env.GITHUB_ACTIONS && existsSync(file) ? readFileSync(file, 'utf8').trim() : ''
}

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? SITE_BASE : '/',
  define: {
    __OJP_KEY__: JSON.stringify(OJP_KEY),
    __APP_VERSION__: JSON.stringify(VERSION),
    __BUILD_COMMIT__: JSON.stringify(commit()),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
    __DATA_RELEASE__: JSON.stringify(dataRelease()),
  },
  plugins: [react(), localData(), cesiumFiles(), maplibrePitchFix()],
  optimizeDeps: { exclude: ['maplibre-gl'] }, // served as is (it's ESM), so maplibrePitchFix reaches it in dev too
  server: { port: 5180, strictPort: true, host: true, fs: { allow: ['.', '../doc/typography/logos'] } }, // the logos: About shows the identity's own files
}))
