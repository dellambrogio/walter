// Snow depth: measured at MeteoSwiss's stations, and from its ICON-CH1 and ICON-CH2 models (the raster map, below).
//
// The stations: read by the browser from MeteoSwiss's open data on
// data.geo.admin.ch: the manual stations (~250, read once a day at 07:00, some with the SLF) and the automatic
// ones (~75 SwissMetNet stations, every 10 minutes). Two GeoJSON files (~260 kB and ~85 kB) in LV95, merged,
// cached in this browser for half an hour.

import { CACHE, getOne, put } from '../../storage/store'
import { track } from '../../ui/shared/loading'
import { getBlob, getOptionalJson } from '../bundle'
import { decodeGrey } from './fog'
import { toWgs84 } from '../swisstopo/geo'
import type { SnowCollection, SnowDay, SnowGrid, SnowIndex, SnowProperties } from './types'

const FILES = {
  manual: 'ch.meteoschweiz.messwerte-gesamtschnee-1d',
  auto: 'ch.meteoschweiz.messwerte-schneehoehe-automatisch-10min',
} as const
const url = (layer: string) => `https://data.geo.admin.ch/${layer}/${layer}_en.json`
const CACHE_KEY = 'meteoswiss-snow'
const FRESH_MS = 30 * 60_000
const NO_DATA = 99999 // the files' value for a station that sent nothing
/** A measurement older than this is left out: a station that stopped (most manual ones only report in winter) */
export const SNOW_MAX_AGE_MS = 3 * 24 * 3600_000

/** A station of a file, as much of it as we read */
type SourceStation = {
  id: string
  geometry: { coordinates: [number, number] }
  properties: { station_name: string; value: number | null; reference_ts: string; altitude?: string }
}
export type SourceFile = { features: SourceStation[] }

type Cached = { fetched_at: number; snow: SnowCollection }

/**
 * The stations with a recent measurement, in WGS84. A station in both files (the same id) is kept once: its
 * newer measurement, the automatic one when both are as new.
 */
export function snowStations(files: { manual: SourceFile | null; auto: SourceFile | null }, now = Date.now(), maxAge = SNOW_MAX_AGE_MS): SnowCollection {
  const byId = new Map<string, GeoJSON.Feature<GeoJSON.Point, SnowProperties>>()
  for (const kind of ['auto', 'manual'] as const) {
    for (const f of files[kind]?.features ?? []) {
      const { value, reference_ts, station_name, altitude } = f.properties
      const time = Date.parse(reference_ts)
      const [east, north] = f.geometry.coordinates
      if (typeof value !== 'number' || value === NO_DATA || value < 0 || !Number.isFinite(time)) continue
      if (now - time > maxAge || !Number.isFinite(east) || !Number.isFinite(north)) continue
      const known = byId.get(f.id)
      if (known && Date.parse(known.properties.time) >= time) continue
      const height = parseFloat(altitude ?? '')
      byId.set(f.id, {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: toWgs84([east, north]).map((v) => Math.round(v * 1e5) / 1e5) },
        properties: {
          id: f.id,
          name: station_name,
          height_m: Number.isFinite(height) ? Math.round(height) : null,
          depth_cm: Math.round(value),
          time: new Date(time).toISOString(),
          kind,
        },
      })
    }
  }
  return { type: 'FeatureCollection', features: [...byId.values()] }
}

/** A measurement file of MeteoSwiss's, by its layer's name */
export async function getFile(layer: string, signal?: AbortSignal): Promise<SourceFile> {
  const response = await fetch(url(layer), { signal })
  if (!response.ok) throw new Error(`MeteoSwiss ${layer}: ${response.status}`)
  return (await response.json()) as SourceFile
}

/** The stations: from this browser's cache while it's fresh, else from data.geo.admin.ch (the old ones if that fails).
 *  One file failing still gives the other's stations. */
export async function loadSnow(signal?: AbortSignal): Promise<SnowCollection> {
  const cached = await getOne<Cached>(CACHE, CACHE_KEY).catch(() => undefined)
  if (cached && Date.now() - cached.fetched_at < FRESH_MS) return cached.snow
  try {
    const [manual, auto] = await track('Snow stations', Promise.allSettled([getFile(FILES.manual, signal), getFile(FILES.auto, signal)]))
    signal?.throwIfAborted()
    if (manual.status === 'rejected' && auto.status === 'rejected') throw manual.reason
    const result = snowStations({
      manual: manual.status === 'fulfilled' ? manual.value : null,
      auto: auto.status === 'fulfilled' ? auto.value : null,
    })
    if (manual.status === 'fulfilled' && auto.status === 'fulfilled') {
      await put(CACHE, { fetched_at: Date.now(), snow: result } satisfies Cached, CACHE_KEY).catch(() => undefined)
    }
    return result
  } catch (e) {
    if (cached && (e as Error).name !== 'AbortError') return cached.snow
    throw e
  }
}

const swissDay = (t: number) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
const swissTime = (t: number) => new Date(t).toLocaleTimeString('de-CH', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit' })

/** When and how a station measured, e.g. "today 07:00, by an observer", "yesterday 10:30, automatic" */
export function snowWhen({ time, kind }: Pick<SnowProperties, 'time' | 'kind'>, now = Date.now()): string {
  const t = Date.parse(time)
  const day = swissDay(t)
  const when =
    day === swissDay(now) ? 'today'
    : day === swissDay(now - 24 * 3600_000) ? 'yesterday'
    : new Date(t).toLocaleDateString('en-GB', { timeZone: 'Europe/Zurich', weekday: 'short', day: 'numeric', month: 'short' })
  return `${when} ${swissTime(t)}, ${kind === 'manual' ? 'by an observer' : 'automatic'}`
}

// --- The model's snow depth: ICON-CH1 (ICON-CH2 after its last day, to the 5th), converted at build time (data/weather/snow.py, `just snow`) into the static
// bundle: snow/index.json and one 8-bit PNG per day (the depth in step_cm steps) on a ~1 km grid ---

/** The model's index; null when the bundle has none (or it can't be read) */
export const fetchSnowIndex = () => getOptionalJson<SnowIndex>('snow/index.json')

/** The model's day for a day (YYYY-MM-DD); null when the run doesn't reach it */
export const snowDay = (index: SnowIndex, day: string): SnowDay | null => index.days.find((d) => d.day === day) ?? null

const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))

/** The model's snow depth at a point, cm (its ~1 km cell); null outside the grid */
export function snowAt({ box, step_cm, values }: SnowGrid, lon: number, lat: number): number | null {
  const x = Math.floor(((lon - box.west) / (box.east - box.west)) * box.width)
  const y = Math.floor(((mercatorY(box.north) - mercatorY(lat)) / (mercatorY(box.north) - mercatorY(box.south))) * box.height)
  if (x < 0 || y < 0 || x >= box.width || y >= box.height) return null
  return values[y * box.width + x] * step_cm
}

/** A hike's snow depth: the most at its trail ends and the middle of its box, cm; null when none is on the grid */
export function hikeSnow(grid: SnowGrid, ends: [number, number][], [west, south, east, north]: [number, number, number, number]): number | null {
  const depths = [...ends, [(west + east) / 2, (south + north) / 2] as [number, number]]
    .map(([lon, lat]) => snowAt(grid, lon, lat))
    .filter((d): d is number => d !== null)
  return depths.length ? Math.max(...depths) : null
}

const STEP_DEG = 0.004 // ~300-450 m: no ~1 km cell on a long straight piece is stepped over

/** The most snow along a line (lon, lat), cm: a pass between its ends counts too; null when none of it is on the grid */
export function lineSnow(grid: SnowGrid, line: [number, number][]): number | null {
  let most: number | null = null
  line.forEach(([lon, lat], i) => {
    const [fromLon, fromLat] = line[i - 1] ?? [lon, lat]
    const steps = Math.max(Math.ceil(Math.max(Math.abs(lon - fromLon), Math.abs(lat - fromLat)) / STEP_DEG), 1)
    for (let k = 1; k <= steps; k++) {
      const depth = snowAt(grid, fromLon + ((lon - fromLon) * k) / steps, fromLat + ((lat - fromLat) * k) / steps)
      if (depth !== null && (most === null || depth > most)) most = depth
    }
  })
  return most
}

const grids = new Map<string, Promise<SnowGrid>>()

/** One day's grid, fetched once per page load */
export function fetchSnowGrid(index: SnowIndex, day: SnowDay): Promise<SnowGrid> {
  let grid = grids.get(day.file)
  if (!grid) {
    grid = track(
      'Snow depth map',
      getBlob(`snow/${day.file}`)
        .then((blob) => decodeGrey(blob, index.grid))
        .then((values) => ({ box: index.grid, step_cm: index.step_cm, values })),
    )
    grid.catch(() => grids.delete(day.file))
    grids.set(day.file, grid)
  }
  return grid
}
