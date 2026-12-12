// The wind and the peak gusts: MeteoSwiss's ICON-CH1 forecast (ICON-CH2's after its last hour) converted at build time (data/weather/wind.py) into the
// static bundle: wind/index.json and one RGB PNG per hour (8, 10 … 16, Swiss time; R the mean wind, G the direction it
// blows from, B the gust) on a ~2 km grid whose rows are even in Web Mercator y (as the snow's).

import { DATA, getOptionalJson } from '../bundle'
import { track } from '../../ui/shared/activity'
import { coarser, modelRuns } from './fog'
import type { FogGridBox, TrailWind, WindAt, WindDay, WindGrid, WindHour, WindIndex } from './types'

/** The forecast's index; null when the bundle has none (or it can't be read) */
export const fetchWindIndex = () => getOptionalJson<WindIndex>('wind/index.json')

/** A day's hours (YYYY-MM-DD); null when the run doesn't reach it */
export const windDay = (index: WindIndex, day: string): WindDay | null => index.days.find((d) => d.day === day && d.hours.length) ?? null

/** The hour shown for a day: `hour` (Swiss time) or the nearest the forecast has; null when the day isn't covered */
export function windHour(index: WindIndex, day: string, hour: number): WindHour | null {
  const hours = windDay(index, day)?.hours ?? []
  return hours.reduce<WindHour | null>((best, h) => (!best || Math.abs(h.hour - hour) < Math.abs(best.hour - hour) ? h : best), null)
}

/** An RGB PNG's three channels */
export async function decodeRgb(blob: Blob, box: FogGridBox): Promise<[Uint8Array, Uint8Array, Uint8Array]> {
  const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const canvas = new OffscreenCanvas(box.width, box.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bitmap, 0, 0)
  const rgba = ctx.getImageData(0, 0, box.width, box.height).data
  const n = box.width * box.height
  const out: [Uint8Array, Uint8Array, Uint8Array] = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)]
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) out[c][i] = rgba[i * 4 + c]
  return out
}

const grids = new Map<string, Promise<WindGrid>>()

/** An hour's grid, fetched once per page load */
export function fetchWindGrid(index: WindIndex, hour: WindHour): Promise<WindGrid> {
  let grid = grids.get(hour.file)
  if (!grid) {
    grid = track(
      'Wind map',
      fetch(`${DATA}wind/${hour.file}`)
        .then((r) => {
          if (!r.ok) throw new Error(`wind/${hour.file}: ${r.status}`)
          return r.blob()
        })
        .then((blob) => decodeRgb(blob, index.grid))
        .then(([speed, from, gust]) => ({ box: index.grid, speed, from, gust })),
    )
    grid.catch(() => grids.delete(hour.file))
    grids.set(hour.file, grid)
  }
  return grid
}

/** A day's grids, by hour (those that load) */
export async function fetchWindDay(index: WindIndex, day: WindDay): Promise<Map<number, WindGrid>> {
  const loaded = await Promise.allSettled(day.hours.map((h) => fetchWindGrid(index, h)))
  return new Map(loaded.flatMap((r, i) => (r.status === 'fulfilled' ? [[day.hours[i].hour, r.value] as const] : [])))
}

const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))

/** The cell of a point (row 0 north, rows even in Mercator y); -1 outside the grid */
export function windCell(box: FogGridBox, lon: number, lat: number): number {
  const x = Math.floor(((lon - box.west) / (box.east - box.west)) * box.width)
  const y = Math.floor(((mercatorY(box.north) - mercatorY(lat)) / (mercatorY(box.north) - mercatorY(box.south))) * box.height)
  return x < 0 || y < 0 || x >= box.width || y >= box.height ? -1 : y * box.width + x
}

/** The wind at a point (its ~2 km cell); null outside the grid */
export function windAt(grid: WindGrid, lon: number, lat: number): WindAt | null {
  const i = windCell(grid.box, lon, lat)
  if (i < 0) return null
  return { speed: grid.speed[i], from: (grid.from[i] * 360) / 256, gust: grid.gust[i] }
}

/** A trail's wind over a day: per hour the strongest over its points (the highest gust; its mean wind and direction
 *  where that is), and the day's highest gust and mean wind; null when no point is on the grid */
export function trailWind(grids: Map<number, WindGrid>, points: [number, number][]): TrailWind | null {
  const hours = [...grids.keys()].sort((a, b) => a - b).flatMap((hour) => {
    const grid = grids.get(hour)!
    let best: WindAt | null = null
    let speed = 0
    for (const [lon, lat] of points) {
      const at = windAt(grid, lon, lat)
      if (!at) continue
      speed = Math.max(speed, at.speed)
      if (!best || at.gust > best.gust) best = at
    }
    return best ? [{ ...best, speed, hour }] : []
  })
  if (!hours.length) return null
  return { hours, gust: Math.max(...hours.map((h) => h.gust)), speed: Math.max(...hours.map((h) => h.speed)) }
}

/** The way the wind blows from, as a compass point (N, NE, …) */
export const compass = (from: number) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((from % 360) + 360) % 360 / 45) % 8]

const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** The wind's row in the map's legend: the day and hour shown, or a message when there's nothing to show */
export type WindLegend = { when: string | null; message: string | null }

export function windLegend(index: WindIndex | null, day: string, hour: WindHour | null): WindLegend {
  if (!index) return { when: null, message: 'forecast not available' }
  if (!hour) {
    const last = index.days.filter((d) => d.hours.length).at(-1)?.day
    return { when: null, message: last ? `no forecast for ${dayName(day)} (until ${dayName(last)})` : 'no forecast' }
  }
  return { when: `${dayName(day)} ${String(hour.hour).padStart(2, '0')}:00${coarser(hour.model)}`, message: null }
}

/** The source, for the legend's details */
export const windSource = (index: WindIndex) =>
  `Wind: MeteoSwiss (${modelRuns(index, index.days.find((d) => d.hours.some((h) => h.model === 'ICON-CH2'))?.day ?? null)}). Mean wind and gusts at 10 m on a ~2 km grid: a hint, stronger than in a forest, and a narrow valley may have its own.`
