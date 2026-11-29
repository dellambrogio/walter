// swisstopo data: trail routing (in a Web Worker, on the trail tiles of the static bundle) and the lifts

import { getJson } from '../bundle'
import { route as routeInWorker } from './router/client'
import type { LiftCollection, LonLat, TrailRoute } from './types'

export type * from './types'

/** The quickest walk on the hiking trails through the waypoints, snapped to the nearest junctions */
export const routeTrails = (waypoints: LonLat[], signal?: AbortSignal): Promise<TrailRoute> => routeInWorker(waypoints, signal)

/** Cable cars, gondolas, chairlifts and lifts */
export const fetchLifts = (signal?: AbortSignal) => getJson<LiftCollection>('lifts.geojson', signal)
