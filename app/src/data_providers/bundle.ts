// The static data bundle (data/export/export_static.py), served next to the app under <base>/data/.

import { track } from '../ui/shared/loading'

export const DATA = `${import.meta.env.BASE_URL}data/`

/** A bundle file's name in the loading indicator */
export function bundleName(path: string): string {
  if (path.startsWith('stages/')) return 'Stage'
  if (path.startsWith('places/')) return 'Places'
  if (path.startsWith('sports/')) return path.includes('sledging') ? 'Sledge runs' : 'Ski trails'
  if (path.startsWith('winter_trails/')) return 'Trail'
  const names: Record<string, string> = {
    'stages.json': 'Stages',
    'routes.json': 'Routes',
    'lifts.geojson': 'Lifts',
    'sac_huts.geojson': 'SAC huts',
    'peaks.json': 'Peaks',
    'stops.json': 'Stops',
    'winter_trails.json': 'Ski trails and sledge runs',
    'myswitzerland.json': 'Stage descriptions',
    'fog/index.json': 'Fog forecast',
    'snow/index.json': 'Snow depth forecast',
    'wind/index.json': 'Wind forecast',
    'clouds/index.json': 'Clouds forecast',
    'xc_centres.json': 'Cross-country centres',
    'xc_routes.json': 'Cross-country routes',
    'webcams.geojson': 'Webcams',
    'personal/travel.json': 'Travel times',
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
      if (signal?.aborted) throw e
      await new Promise((resolve) => setTimeout(resolve, wait))
      if (signal?.aborted) throw e
    }
  }
  return ask()
}

/** A server's passing trouble, worth another try; any other answer (a 404: not in the bundle) is final */
export const isPassing = (status: number) => status >= 500 || status === 429

const cache = new Map<string, Promise<unknown>>()

/** A JSON file of the bundle, fetched once per page load. */
export function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let request = cache.get(path) as Promise<T> | undefined
  if (!request) {
    request = track(
      bundleName(path),
      retrying(async () => {
        const r = await fetch(DATA + path)
        if (isPassing(r.status)) throw new Error(`${path}: ${r.status}`)
        return r
      }).then((r) => {
        if (!r.ok) throw new Error(`${path}: ${r.status}`)
        return r.json() as Promise<T>
      }),
    )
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

/** The same, or null when the file doesn't exist (e.g. the personal bundle on the public site). */
export async function getOptionalJson<T>(path: string): Promise<T | null> {
  try {
    return await getJson<T>(path)
  } catch {
    return null
  }
}
