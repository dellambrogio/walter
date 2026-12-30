// Talks to the router worker: one request at a time per caller, answers matched by id.

import type { LonLat } from '../geo'
import type { Route } from './route'
import type { Request, Response } from './worker'
import { track } from '../../../ui/shared/loading'

/** No route: why, and the index of the point that can't be reached, where one can be told */
export class RouteFailure extends Error {
  point?: number
  constructor(message: string, point?: number) {
    super(message)
    this.point = point
  }
}

let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, { resolve: (r: Route) => void; reject: (e: Error) => void }>()

function start(): Worker {
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  w.onmessage = ({ data }: MessageEvent<Response>) => {
    const request = pending.get(data.id)
    if (!request) return // aborted
    pending.delete(data.id)
    if (data.route) request.resolve(data.route)
    else request.reject(new RouteFailure(data.error ?? 'Routing failed', data.point))
  }
  // the worker failed (its script didn't load, or it crashed): what waits on it fails, and the next route starts another
  w.onerror = (e) => {
    e.preventDefault()
    for (const { reject } of pending.values()) reject(new Error(e.message || 'Routing failed'))
    pending.clear()
    w.terminate()
    if (worker === w) worker = null
  }
  return w
}

export function route(waypoints: LonLat[], signal?: AbortSignal, along = false): Promise<Route> {
  worker ??= start()
  const id = nextId++
  return track('Route', new Promise<Route>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'))
    pending.set(id, { resolve, reject })
    signal?.addEventListener('abort', () => {
      pending.delete(id)
      reject(new DOMException('Aborted', 'AbortError'))
    })
    worker!.postMessage({ id, waypoints, along } satisfies Request)
  }))
}
