// The trail router in a Web Worker, so the map stays smooth while tiles load and paths are searched.

import { DATA } from '../../bundle'
import type { LonLat } from '../geo'
import { Router, RouteError } from './route'

/** waypoints to pass through, or a line to follow (along) */
export type Request = { id: number; waypoints: LonLat[]; along?: boolean }
export type Response = { id: number; route?: Awaited<ReturnType<Router['route']>>; error?: string }

const get = async (path: string) => {
  const response = await fetch(DATA + path)
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return response
}
const router = new Router({
  index: () => get('trails/index.json').then((r) => r.json()),
  tile: (cx, cy) => get(`trails/${cx}_${cy}.bin.gz`).then((r) => r.arrayBuffer()),
})

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  let reply: Response
  try {
    reply = { id: data.id, route: await (data.along ? router.routeAlong(data.waypoints) : router.route(data.waypoints)) }
  } catch (e) {
    reply = { id: data.id, error: e instanceof RouteError ? e.message : `Routing failed: ${(e as Error).message}` }
  }
  self.postMessage(reply)
}
