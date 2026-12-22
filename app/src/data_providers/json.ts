import { track } from '../ui/shared/loading'

/** A service's JSON answer, in the loading indicator as `name` until all of it is in (not only its first bytes) */
export function askJson<T>(name: string, service: string, url: string, signal?: AbortSignal): Promise<T> {
  return track(name, fetch(url, { signal }).then((r) => {
    if (!r.ok) throw new Error(`${service}: ${r.status}`)
    return r.json() as Promise<T>
  }))
}
