// SchweizMobil's routes and stages, from the static bundle. A stage gets its distance from the visitor's
// start station.

import { DATA, getJson } from '../bundle'
import { loadOrigin } from '../../storage/store'
import { toLv95, toWgs84 } from '../swisstopo/geo'
import type { RouteDetail, StageDetail, StageRow, StageSummary } from './types'

export type * from './types'
export { stageKey, swapStage } from './direction'

/** The stage lines as vector tiles, for the map */
export const STAGE_TILES = `${DATA}stages.pmtiles`

/** stages.json: also read by the forecast (each stage's forecast point) */
export const stageRows = (signal?: AbortSignal) => getJson<StageRow[]>('stages.json', signal)

/** Every stage, for the list, the filters and the map */
export async function fetchStages(signal?: AbortSignal): Promise<StageSummary[]> {
  const rows = await stageRows(signal)
  const origin = loadOrigin()
  const station = origin ? toLv95([origin.lon, origin.lat]) : null
  return rows.map(({ wx, ends, ...s }) => {
    const km = station ? Math.min(...ends.map(([x, y]) => Math.hypot(x - station[0], y - station[1]))) / 1000 : null
    return {
      ...s,
      top_m: wx?.top_m ?? null,
      ends: ends.map(toWgs84),
      station_km: km === null ? null : Math.round(km * 10) / 10,
      canton: s.canton ?? null,
    }
  })
}

/** One stage in full */
export const fetchStage = (id: string, signal?: AbortSignal) => getJson<StageDetail>(`stages/${encodeURIComponent(id)}.json`, signal)

/** The winter trails' own numbers (SchweizMobil's, e.g. "101"), by route nr ("S68987"): for the map's labels. The
 *  summer routes' nr is their number; a cantonal winter trail has none. */
export async function fetchWinterNumbers(signal?: AbortSignal): Promise<Record<string, string>> {
  const routes = await getJson<Record<string, RouteDetail>>('routes.json', signal)
  return Object.fromEntries(Object.entries(routes).filter(([, r]) => (r.level === 'snowshoe' || r.level === 'winter') && r.number).map(([nr, r]) => [nr, r.number!]))
}

/** One route with its stages */
export async function fetchRoute(nr: string, signal?: AbortSignal): Promise<RouteDetail> {
  const routes = await getJson<Record<string, RouteDetail>>('routes.json', signal)
  if (!routes[nr]) throw new Error(`route ${nr} not found`)
  return routes[nr]
}
