// The mountains' cast shadows for the sun at the time picked under the dock's calendar: map tiles made in Web
// Workers (shadow.worker.ts), sunshadow://<azimuth>/<altitude>/{z}/{x}/{y}. The sun is rounded (1° of azimuth,
// ½° of altitude) so a nudge of the slider reuses the tiles; a new sun's tiles replace the old ones as they come.

import * as maplibregl from 'maplibre-gl'
import { SWISS_BOUNDS } from '../../basemap/basemaps'
import { addLayer } from '../../ui/map/layerOrder'
import type { LayerContext } from '../common'
import { track } from '../../ui/shared/activity'
import type { Request, Response } from './shadow.worker'

const ID = 'sun-cast'
const POOL = Math.min(4, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2)))

type Job = { request: Omit<Request, 'id'>; resolve: (png: ArrayBuffer) => void; reject: (e: Error) => void; signal: AbortSignal }
const queue: Job[] = []
const idle: Worker[] = []
let workers = 0
let nextId = 1

function run(worker: Worker) {
  let job = queue.shift()
  while (job?.signal.aborted) job = queue.shift() // tiles the map no longer wants
  if (!job) {
    idle.push(worker)
    return
  }
  const id = nextId++
  const { resolve, reject } = job
  worker.onmessage = ({ data }: MessageEvent<Response>) => {
    if (data.id !== id) return
    if ('png' in data) resolve(data.png)
    else reject(new Error(data.error))
    run(worker)
  }
  // the worker failed (its script didn't load, or it crashed): its tile and the queued ones fail (the map asks again
  // when it needs them), and a new worker starts with the next tile
  worker.onerror = (e) => {
    e.preventDefault()
    worker.terminate()
    workers--
    reject(new Error(e.message || 'Shadow failed'))
    for (const queued of queue.splice(0)) queued.reject(new Error(e.message || 'Shadow failed'))
  }
  worker.postMessage({ id, ...job.request } satisfies Request)
}

function compute(request: Job['request'], signal: AbortSignal): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    // a tile the map no longer wants settles now (a queued one is then skipped), so it doesn't stay in the indicator
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
    queue.push({ request, resolve, reject, signal })
    const worker = idle.pop() ?? (workers < POOL ? (workers++, new Worker(new URL('./shadow.worker.ts', import.meta.url), { type: 'module' })) : null)
    if (worker) run(worker)
  })
}

maplibregl.addProtocol('sunshadow', async (params, abort) => {
  const [azimuth, altitude, z, x, y] = params.url.slice('sunshadow://'.length).split('/').map(Number)
  return { data: await track('Shadows', compute({ z, x, y, azimuth, altitude }, abort.signal)) }
})

export function addShadows({ map }: LayerContext) {
  map.addSource(ID, { type: 'raster', tiles: ['sunshadow://180/30/{z}/{x}/{y}'], tileSize: 256, minzoom: 7, maxzoom: 13, bounds: SWISS_BOUNDS })
  addLayer(map, { id: ID, type: 'raster', source: ID, layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 150 } })
}

/** Shows the shadows for a sun (none, or below the horizon: hidden); `strength` fades them in as the sun rises */
export function setShadows(map: maplibregl.Map, sun: { azimuth: number; altitude: number } | null, strength: number) {
  const on = !!sun && sun.altitude > 0 && strength > 0
  map.setLayoutProperty(ID, 'visibility', on ? 'visible' : 'none')
  if (!on) return
  const url = `sunshadow://${Math.round(sun.azimuth) % 360}/${Math.round(sun.altitude * 2) / 2}/{z}/{x}/{y}`
  const source = map.getSource<maplibregl.RasterTileSource>(ID)
  if (source && source.tiles?.[0] !== url) source.setTiles([url])
  map.setPaintProperty(ID, 'raster-opacity', strength)
}
