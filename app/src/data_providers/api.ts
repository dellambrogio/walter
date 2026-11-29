// The one entry point the UI asks for data: each provider's data, combined where needed (a stage with its
// forecast, travel times or photos), and the visitor's own hikes. The types of each provider's data are in
// its types.ts and re-exported here.

import { DATA, getJson, getOptionalJson } from './swissmobility/data'
import { toLv95, toWgs84 } from './swisstopo/geo'
import { stagePhotos } from './wikimedia/photos'
import { route as routeInWorker } from './swisstopo/router/client'
import { getAll, getOne, loadOrigin, PLANNED, put, remove } from '../storage/store'
import { dayConnections } from './sbb/transport'
import { lineWeather, stagePoints, stageWeather } from './meteoswiss/weather'
import type { ForecastFile, LineWeather, Weather, WeatherPoints } from './meteoswiss/types'
import type { Connections, DayTravel, Station } from './sbb/types'
import type { RouteDetail, StageDetail, StageFile, StageRow, StageSummary } from './swissmobility/types'
import type { LiftCollection, LonLat, TrailRoute } from './swisstopo/types'

export type * from './meteoswiss/types'
export type * from './sbb/types'
export type * from './swissmobility/types'
export type * from './swisstopo/types'
export type * from './wikimedia/types'

const stageRows = (signal?: AbortSignal) => getJson<StageRow[]>('stages.json', signal)
// The personal bundle (`just export-static --personal`): only on a local build, never on the public site
const personalTravel = () => getOptionalJson<Record<string, DayTravel[]>>('personal/travel.json')

/** The station trips start and end at (chosen in the settings, kept in this browser), or null */
export type Origin = Station
export const fetchOrigin = async (): Promise<Origin | null> => loadOrigin()

const bestDay = (days: DayTravel[] | undefined) =>
  (days ?? []).filter((d) => d.travel_h !== null).sort((a, b) => a.travel_h! - b.travel_h! || a.day_h! - b.day_h!)[0] ?? null

export async function fetchStages(signal?: AbortSignal): Promise<StageSummary[]> {
  const [rows, travel] = await Promise.all([stageRows(signal), personalTravel()])
  const origin = loadOrigin()
  const station = origin ? toLv95([origin.lon, origin.lat]) : null
  return rows.map(({ wx: _wx, ends, ...s }) => {
    const best = bestDay(travel?.[s.id])
    const km = station ? Math.min(...ends.map(([x, y]) => Math.hypot(x - station[0], y - station[1]))) / 1000 : null
    return {
      ...s,
      station_km: km === null ? null : Math.round(km * 10) / 10,
      travel_h: best?.travel_h ?? null,
      day_h: best?.day_h ?? null,
      travel_day: best?.day ?? null,
    }
  })
}

export async function fetchStage(id: string, signal?: AbortSignal): Promise<StageDetail> {
  const [stage, travel] = await Promise.all([getJson<StageFile>(`stages/${encodeURIComponent(id)}.json`, signal), personalTravel()])
  return { ...stage, travel: travel?.[id] ?? [] }
}

export const fetchPhotos = async (id: string, signal?: AbortSignal) => stagePhotos(await fetchStage(id, signal), signal)

/** My past hikes (personal, from the Google Timeline), GeoJSON: only with the local personal bundle */
export type HikeProperties = {
  id: number
  date: string
  certain: boolean // false: probably a hike, but part of it was too fast for walking
  km: number
  hours: number
  gain_m: number | null
  top_m: number | null
}
export type HikeCollection = {
  type: 'FeatureCollection'
  features: { type: 'Feature'; geometry: { type: 'LineString'; coordinates: [number, number][] }; properties: HikeProperties }[]
}
export const fetchHikes = async (): Promise<HikeCollection | null> => getOptionalJson<HikeCollection>('personal/hikes.geojson')

export const fetchRoute = async (nr: string, signal?: AbortSignal): Promise<RouteDetail> => {
  const routes = await getJson<Record<string, RouteDetail>>('routes.json', signal)
  if (!routes[nr]) throw new Error(`route ${nr} not found`)
  return routes[nr]
}

/** 4.5 → "4 h 30" */
export function formatHours(h: number): string {
  const total = Math.round(h * 60)
  const minutes = total % 60
  return `${Math.floor(total / 60)} h${minutes ? ` ${String(minutes).padStart(2, '0')}` : ''}`
}

/** Routed in the browser (router/), on the trail tiles of the static bundle */
export const routeTrails = (waypoints: LonLat[], signal?: AbortSignal): Promise<TrailRoute> => routeInWorker(waypoints, signal)

/** My planned hikes (personal): drawn on the map, kept in this browser (IndexedDB) */
export type PlannedHike = TrailRoute & { id: number; name: string; updated_at: string }
export type PlannedProperties = Pick<PlannedHike, 'id' | 'name' | 'km' | 'ascent' | 'descent' | 'time_h' | 'updated_at'>
export type PlannedCollection = {
  type: 'FeatureCollection'
  features: { type: 'Feature'; geometry: { type: 'LineString'; coordinates: LonLat[] }; properties: PlannedProperties }[]
}
export async function fetchPlanned(): Promise<PlannedCollection> {
  const hikes = (await getAll<PlannedHike>(PLANNED)).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  return {
    type: 'FeatureCollection',
    features: hikes.map(({ id, name, km, ascent, descent, time_h, updated_at, geometry }) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: geometry.coordinates.map(([lon, lat]) => [lon, lat] as LonLat) },
      properties: { id, name, km, ascent, descent, time_h, updated_at },
    })),
  }
}
export async function fetchPlannedHike(id: number): Promise<PlannedHike> {
  const hike = await getOne<PlannedHike>(PLANNED, id)
  if (!hike) throw new Error('Planned hike not found')
  return hike
}
/** Routes the waypoints again (the line always follows the trails) and stores the hike. */
export async function savePlanned(id: number | null, name: string, waypoints: LonLat[]): Promise<PlannedHike> {
  const route = await routeTrails(waypoints)
  const hike = { ...route, name: name.trim(), updated_at: new Date().toISOString(), ...(id === null ? {} : { id }) }
  const key = await put(PLANNED, hike)
  return { ...hike, id: Number(key) }
}
export const deletePlanned = (id: number) => remove(PLANNED, id)

/** All planned hikes as a JSON file to keep or move to another browser */
export async function exportPlanned(): Promise<Blob> {
  const hikes = await getAll<PlannedHike>(PLANNED)
  return new Blob([JSON.stringify({ walter: 'planned-hikes', version: 1, hikes }, null, 1)], { type: 'application/json' })
}
/** Adds the hikes of an exported file (as new hikes: ids are this browser's own); returns how many */
export async function importPlanned(file: Blob): Promise<number> {
  const data = JSON.parse(await file.text())
  if (data?.walter !== 'planned-hikes' || !Array.isArray(data.hikes)) throw new Error('Not a Walter planned hikes file')
  let count = 0
  for (const { id: _id, ...hike } of data.hikes as PlannedHike[]) {
    if (typeof hike.name !== 'string' || !Array.isArray(hike.waypoints) || hike.geometry?.type !== 'LineString') continue
    await put(PLANNED, hike)
    count++
  }
  return count
}

/** weather.json is refreshed by the deploy workflow every 3 hours; it isn't part of the data bundle */
const forecast = (signal?: AbortSignal) => getJson<ForecastFile>('weather.json', signal)
export async function fetchWeather(signal?: AbortSignal): Promise<Weather> {
  const [file, rows] = await Promise.all([forecast(signal), stageRows(signal)])
  return stageWeather(file, rows)
}
export async function fetchLineWeather(coordinates: TrailRoute['geometry']['coordinates'], signal?: AbortSignal): Promise<LineWeather> {
  const file = await forecast(signal)
  const line = coordinates.map(([lon, lat, z]) => [...toLv95([lon, lat]), z] as [number, number, number])
  const weather = lineWeather(file, line)
  if (!weather) throw new Error('no forecast')
  return weather
}

export const fetchLifts = (signal?: AbortSignal) => getJson<LiftCollection>('lifts.geojson', signal)

export async function fetchWeatherPoints(signal?: AbortSignal): Promise<WeatherPoints> {
  const [file, rows] = await Promise.all([forecast(signal), stageRows(signal)])
  return stagePoints(file, rows, toWgs84)
}

function station(): Origin {
  const origin = loadOrigin()
  if (!origin) throw new Error('Choose a start station first')
  return origin
}
export async function fetchConnections(id: string, date: string, pauseMin: number, backAfter: string | null, signal?: AbortSignal): Promise<Connections> {
  const stage = await fetchStage(id, signal)
  return dayConnections(station(), stage.start, stage.end, stage.time_h, date, backAfter, pauseMin, signal)
}
/** The same for any hike from `start` to `end` taking `timeH`, e.g. a planned one while it's drawn */
export const fetchLineConnections = (
  start: LonLat,
  end: LonLat,
  timeH: number,
  date: string,
  pauseMin: number,
  backAfter: string | null,
  signal?: AbortSignal,
) => dayConnections(station(), start, end, timeH, date, backAfter, pauseMin, signal)

/** Where the static bundle is served from, e.g. for the stage tiles */
export const STAGE_TILES = `${DATA}stages.pmtiles`
