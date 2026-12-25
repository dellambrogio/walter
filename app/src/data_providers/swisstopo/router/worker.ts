// The trail router in a Web Worker, so the map stays smooth while tiles load and paths are searched.

import { DATA } from '../../bundle'
import type { LonLat } from '../geo'
import { Router, RouteError } from './route'

/** waypoints to pass through, or a line to follow (along) */
export type Request = { id: number; waypoints: LonLat[]; along?: boolean }
export type Response = { id: number; route?: Awaited<ReturnType<Router['route']>>; error?: string; point?: number }

const get = async (path: string) => {
  const response = await fetch(DATA + path)
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return response
}
const tiles = (folder: string) => ({
  index: () => get(`${folder}/index.json`).then((r) => r.json()),
  tile: (cx: number, cy: number) => get(`${folder}/${cx}_${cy}.bin.gz`).then((r) => r.arrayBuffer()),
})
const router = new Router(tiles('trails'), tiles('streets'))

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  let reply: Response
  try {
    reply = { id: data.id, route: await (data.along ? router.routeAlong(data.waypoints) : router.route(data.waypoints)) }
  } catch (e) {
    if (!(e instanceof RouteError)) console.warn('Routing failed', e)
    reply = e instanceof RouteError ? { id: data.id, error: e.message, point: e.point } : { id: data.id, error: 'The paths here could not be loaded. Are you online?' }
  }
  self.postMessage(reply)
}
