// Live from schweizmobil.ch: whether a snowshoe or winter hiking trail is open today, as its resort reports it to
// the Swiss snow report (WISPO), and that report's page. The same as the SchweizMobil app shows at the top of a trail.

import { track } from '../../ui/shared/activity'
import type { TrailStatus, WinterLand, WinterStatus } from './types'

export type * from './types'

const API = 'https://schweizmobil.ch/api/4/wispo_snow_report'
const STATUS: Record<string, TrailStatus> = { OPEN: 'open', CLOSED: 'closed', NOINFO: 'noinfo' }

// Once per page load and trail: the server keeps an answer 15 minutes anyway
const cache = new Map<string, Promise<WinterStatus>>()

/** The answer as the API gives it: {status: {content}, isStationActive: {content}, link: {content}}, or an error */
export function parseStatus(body: unknown): WinterStatus {
  const b = (body ?? {}) as { routes?: { routesArray?: unknown[] }; status?: { content?: unknown }; isStationActive?: { content?: unknown }; link?: { content?: unknown } }
  const r = (b.routes?.routesArray?.[0] ?? b) as typeof b
  const status = typeof r.status?.content === 'string' ? (STATUS[r.status.content] ?? null) : null
  const link = r.link?.content
  const report = r.isStationActive?.content && typeof link === 'string' && link.startsWith('https://') ? link : null
  return { status, report }
}

/** A trail's status by its SchweizMobil number (e.g. "121"); a cantonal trail has none, so no status */
export function fetchWinterStatus(land: WinterLand, number: string, signal?: AbortSignal): Promise<WinterStatus> {
  const key = `${land}/${number}`
  let request = cache.get(key)
  if (!request) {
    request = track(
      'Trail status',
      fetch(`${API}/${land}/${encodeURIComponent(number)}.json`).then((r) => {
        // A trail the snow report doesn't know answers 404 (or an error object): no live report
        if (r.status === 404) return { status: null, report: null }
        if (!r.ok) throw new Error(`trail status: ${r.status}`)
        return r.json().then(parseStatus)
      }),
    )
    request.catch(() => cache.delete(key)) // not kept when it failed
    cache.set(key, request)
  }
  if (!signal) return request
  return new Promise<WinterStatus>((resolve, reject) => {
    const abort = () => reject(new DOMException('Aborted', 'AbortError'))
    if (signal.aborted) return abort()
    signal.addEventListener('abort', abort, { once: true })
    request.then(resolve, reject)
  })
}
