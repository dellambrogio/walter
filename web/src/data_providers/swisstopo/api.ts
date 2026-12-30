// swisstopo data: trail routing (in a Web Worker, on the trail tiles of the static bundle) and the lifts

import { DATA, getJson } from '../bundle'
import { route as routeInWorker } from './router/client'
import type { LiftCollection, LonLat, TrailRoute } from './types'

export type * from './types'
export { RouteFailure } from './router/client'

/** The quickest walk on the hiking trails (and the streets near the waypoints) through the waypoints, snapped onto them */
export const routeTrails = (waypoints: LonLat[], signal?: AbortSignal): Promise<TrailRoute> => routeInWorker(waypoints, signal)
/** The hiking trails along a line (a SchweizMobil stage), through the junctions on it */
export const routeAlongTrails = (line: LonLat[], signal?: AbortSignal): Promise<TrailRoute> => routeInWorker(line, signal, true)

/** The hiking trails' lines as vector tiles, for the map */
export const TRAIL_LINE_TILES = `${DATA}trail_lines.pmtiles`

/** Cable cars, gondolas, chairlifts and lifts */
export const fetchLifts = (signal?: AbortSignal) => getJson<LiftCollection>('lifts.geojson', signal)
