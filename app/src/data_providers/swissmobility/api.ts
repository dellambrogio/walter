// SchweizMobil's routes and stages, from the static bundle. A stage gets the precomputed travel times of
// the personal bundle when there is one, and its distance from the visitor's start station.

import { DATA, getJson, getOptionalJson } from '../bundle'
import { loadOrigin } from '../../storage/store'
import type { DayTravel } from '../sbb/types'
import { toLv95, toWgs84 } from '../swisstopo/geo'
import type { RouteDetail, StageDetail, StageFile, StageRow, StageSummary } from './types'

export type * from './types'
export { stageKey, swapStage } from './direction'
export { StageTileSource } from './tiles'

/** The stage lines as vector tiles, for the map */
export const STAGE_TILES = `${DATA}stages.pmtiles`

/** stages.json: also read by the forecast (each stage's forecast point) */
export const stageRows = (signal?: AbortSignal) => getJson<StageRow[]>('stages.json', signal)

// The personal bundle (`just export-static --personal`): only on a local build, never on the public site
const personalTravel = () => getOptionalJson<Record<string, DayTravel[]>>('personal/travel.json')

const bestDay = (days: DayTravel[] | undefined) =>
  (days ?? []).filter((d) => d.travel_h !== null).sort((a, b) => a.travel_h! - b.travel_h! || a.day_h! - b.day_h!)[0] ?? null

/** Every stage, for the list, the filters and the map */
export async function fetchStages(signal?: AbortSignal): Promise<StageSummary[]> {
  const [rows, travel] = await Promise.all([stageRows(signal), personalTravel()])
  const origin = loadOrigin()
  const station = origin ? toLv95([origin.lon, origin.lat]) : null
  return rows.map(({ wx, ends, ...s }) => {
    const best = bestDay(travel?.[s.id])
    const km = station ? Math.min(...ends.map(([x, y]) => Math.hypot(x - station[0], y - station[1]))) / 1000 : null
    return {
      ...s,
      top_m: wx?.top_m ?? null,
      ends: ends.map(toWgs84),
      station_km: km === null ? null : Math.round(km * 10) / 10,
      travel_h: best?.travel_h ?? null,
      day_h: best?.day_h ?? null,
      travel_day: best?.day ?? null,
      canton: s.canton ?? null,
    }
  })
}

/** One stage in full */
export async function fetchStage(id: string, signal?: AbortSignal): Promise<StageDetail> {
  const [stage, travel] = await Promise.all([getJson<StageFile>(`stages/${encodeURIComponent(id)}.json`, signal), personalTravel()])
  return { ...stage, travel: travel?.[id] ?? [] }
}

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
