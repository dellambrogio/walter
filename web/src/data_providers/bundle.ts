// The static data bundle (data/export/export_static.py), served under /data/: the site has one, app/'s, also for this app at /next/.

import { track } from '../ui/shared/loading'

export const DATA = import.meta.env.VITE_DATA_BASE_URL || '/data/'

const SPORTS: Record<string, string> = { cycling: 'Cycling routes', mtb: 'Mountain bike routes', skating: 'Skating routes', sledging: 'Sledge runs' }

/** A bundle file's name in the loading indicator */
export function bundleName(path: string): string {
  if (path.startsWith('stages/')) return 'Stage'
  if (path.startsWith('places/')) return 'Places'
  if (path.startsWith('rides/')) return 'Route'
  if (path.startsWith('sports/')) return SPORTS[path.slice(7, -8)] ?? 'Ski trails' // sports/<id>.geojson
  if (path.startsWith('winter_trails/')) return 'Trail'
  if (path.startsWith('forecast/hours/')) return 'Hourly weather'
  const names: Record<string, string> = {
    'stages.json': 'Stages',
    'routes.json': 'Routes',
    'lifts.geojson': 'Lifts',
    'sac_huts.geojson': 'SAC huts',
    'peaks.json': 'Peaks',
    'panorama.json': 'Views on the hikes',
    'stops.json': 'Stops',
    'winter_trails.json': 'Ski trails and sledge runs',
    'myswitzerland.json': 'Stage descriptions',
    'freshness.json': 'Data dates',
    'fog/index.json': 'Fog forecast',
    'snow/index.json': 'Snow depth forecast',
    'wind/index.json': 'Wind forecast',
    'clouds/index.json': 'Clouds forecast',
    'forecast/daily.json': 'Weather forecast',
    'avalanches/index.json': 'Avalanche bulletin',
    'ways/index.json': 'Closures on the hikes',
    'ways/rides.json': 'Cycling, mountain bike and skating routes',
    'accidents/index.json': 'Avalanche accidents',
    'xc_centres.json': 'Cross-country centres',
    'xc_routes.json': 'Cross-country routes',
    'webcams.geojson': 'Webcams',
  }
  return names[path] ?? path
}

const RETRY_MS = [500, 1500, 4000] // the waits before another try

/** `ask()` again, a few times, when it throws: the site's servers can fail for a moment (a deploy, a phone waking up),
 *  and what isn't loaded then (the hikes, the webcams) would be missing until the page is reloaded. Not once aborted. */
export async function retrying<T>(ask: () => Promise<T>, signal?: AbortSignal, waits: readonly number[] = RETRY_MS): Promise<T> {
  for (const wait of waits) {
    try {
      return await ask()
    } catch (e) {
      if (!signal?.aborted) await pause(wait, signal)
      if (signal?.aborted) throw e
    }
  }
  return ask()
}

/** Waits, or until aborted */
const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const end = () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', end)
      resolve()
    }
    const timer = setTimeout(end, ms)
    signal?.addEventListener('abort', end)
  })

/** A file of the bundle, read whole with `read`; asked again when the server or the connection fails, also halfway
 *  through. Any other answer is final (a 404: not in the bundle) */
async function getFile<T>(path: string, read: (r: Response) => Promise<T>): Promise<T> {
  const found = await retrying(async () => {
    const r = await fetch(DATA + path)
    if (r.status >= 500 || r.status === 429) throw new Error(`${path}: ${r.status}`)
    return r.ok ? { value: await read(r) } : { status: r.status }
  })
  if (!('value' in found)) throw new Error(`${path}: ${found.status}`)
  return found.value as T
}

/** An image of the bundle (a forecast's grid); the caller puts it in the indicator, with its decoding */
export const getBlob = (path: string): Promise<Blob> => getFile(path, (r) => r.blob())

const cache = new Map<string, Promise<unknown>>()

/** A JSON file of the bundle, fetched once per page load. */
export function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let request = cache.get(path) as Promise<T> | undefined
  if (!request) {
    request = track(bundleName(path), getFile(path, (r) => r.json() as Promise<T>))
    request.catch(() => cache.delete(path)) // not cached when it failed
    cache.set(path, request)
  }
  if (!signal) return request
  // Aborting stops waiting for the file, not the shared download
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(new DOMException('Aborted', 'AbortError'))
    if (signal.aborted) return abort()
    signal.addEventListener('abort', abort, { once: true })
    request.then(resolve, reject)
  })
}

/** The same, or null when the file doesn't exist (e.g. a forecast not made yet). */
export async function getOptionalJson<T>(path: string): Promise<T | null> {
  try {
    return await getJson<T>(path)
  } catch {
    return null
  }
}
