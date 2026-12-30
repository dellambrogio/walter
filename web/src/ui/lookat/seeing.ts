// Talks to the visibility worker: for a standing point, the eye (soon) and the peaks seen from it (later).
// A new look supersedes the last one: the older answers never arrive.

import type { LngLat } from './geo'
import type { Eye, Seen } from './visibility'
import type { Request, Response } from './visibility.worker'
import { track } from '../shared/loading'

let worker: Worker | null = null
let nextId = 1
type Handlers = { id: number; eye: (e: Eye) => void; seen: (s: Seen[]) => void; spots: (s: Seen[]) => void; error: (e: Error) => void; end: () => void }
let handlers: Handlers | null = null

function start(): Worker {
  const w = new Worker(new URL('./visibility.worker.ts', import.meta.url), { type: 'module' })
  w.onmessage = ({ data }: MessageEvent<Response>) => {
    if (!handlers || handlers.id !== data.id) return // superseded
    if ('eye' in data) handlers.eye(data.eye)
    else if ('seen' in data) {
      if (import.meta.env.DEV) console.debug(`Peaks: ${data.seen.length} peaks seen; ${data.tiles} tiles in ${data.loadMs} ms, worked out in ${data.computeMs} ms`)
      handlers.seen(data.seen)
    } else if ('spots' in data) handlers.spots(data.spots)
    else handlers.error(new Error(data.error))
  }
  // the worker failed (its script didn't load, or it crashed): the look fails, and the next one starts another
  w.onerror = (e) => {
    e.preventDefault()
    handlers?.error(new Error(e.message || 'Finding the peaks failed'))
    w.terminate()
    if (worker === w) worker = null
  }
  return w
}

/** A promise and its resolve and reject (Promise.withResolvers, ES2024) */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (e: Error) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

/** Looks from a point: the eye's place and height, then the peaks seen, then
 *  which of the places on the ground given (Seen.index is theirs); stop() drops the answers still to come */
export function look(from: LngLat, places: LngLat[] = []): { eye: Promise<Eye>; seen: Promise<Seen[]>; spots: Promise<Seen[]>; stop: () => void } {
  worker ??= start()
  const id = nextId++
  const eye = deferred<Eye>()
  const seen = deferred<Seen[]>()
  const spots = deferred<Seen[]>()
  // a failed look shows no labels; whoever waits on either still hears of it
  eye.promise.catch(() => {})
  seen.promise.catch(() => {})
  spots.promise.catch(() => {})
  // In the indicator until the peaks arrive, it fails, or it is stopped or superseded (its answers then never come)
  const ended = deferred<void>()
  track('Peaks in view', Promise.race([seen.promise, ended.promise]).catch(() => {}))
  handlers?.end()
  const h = {
    id,
    end: () => ended.resolve(),
    eye: eye.resolve,
    seen: seen.resolve,
    spots: spots.resolve,
    error: (e: Error) => {
      eye.reject(e)
      seen.reject(e)
      spots.reject(e)
    },
  }
  handlers = h
  worker.postMessage({ id, from, spots: places } satisfies Request)
  return {
    eye: eye.promise,
    seen: seen.promise,
    spots: spots.promise,
    stop: () => {
      h.end()
      if (handlers === h) handlers = null
    },
  }
}
