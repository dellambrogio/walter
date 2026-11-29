// The static data bundle (data/export/export_static.py), served next to the app under <base>/data/.

export const DATA = `${import.meta.env.BASE_URL}data/`

const cache = new Map<string, Promise<unknown>>()

/** A JSON file of the bundle, fetched once per page load. */
export function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let request = cache.get(path) as Promise<T> | undefined
  if (!request) {
    request = fetch(DATA + path).then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`)
      return r.json() as Promise<T>
    })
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
