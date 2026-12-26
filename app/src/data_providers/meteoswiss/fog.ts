// The sea of fog: MeteoSwiss's ICON-CH1 forecast (ICON-CH2's after its last hour, to the 5th day) converted at build time (data/weather/fog.py) into the static
// bundle: fog/index.json and one 8-bit PNG per hour (the fog top in 20 m steps, 255 overcast) on a ~1 km grid.

import { getBlob, getOptionalJson } from '../bundle'
import { track } from '../../ui/shared/loading'
import type { FogAt, FogGrid, FogGridBox, FogHour, FogIndex, ModelName, ModelRuns } from './types'

/** The PNG value for overcast */
export const FOG_OVERCAST = 255
const EDGE_CELLS = 8 // the fog fades out over this many cells at the grid's edges
/** The hour (Swiss time) that stands for a day */
export const FOG_HOUR = 10

// An hour's Swiss date and hour, worked out once per forecast hour: toLocaleString with a time zone makes a new
// formatter each call, and fogHour runs on each render of the app, over every hour of the forecast
const DATE = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' })
const HOUR = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hour12: false })
const swiss = new Map<string, { date: string; hour: number }>()
const inSwitzerland = (iso: string) => {
  let s = swiss.get(iso)
  if (!s) swiss.set(iso, (s = { date: DATE.format(new Date(iso)), hour: Number(HOUR.format(new Date(iso))) }))
  return s
}
const swissDate = (iso: string) => inSwitzerland(iso).date
const swissHour = (iso: string) => inSwitzerland(iso).hour

/** The fog forecast's index; null when the bundle has none (or it can't be read) */
export const fetchFogIndex = () => getOptionalJson<FogIndex>('fog/index.json')

/**
 * The hour shown for a day (YYYY-MM-DD): `hour` (Swiss time; the hour of the dock's light, else FOG_HOUR) if the
 * forecast has it, else the nearest one of that day; null when the day isn't covered
 */
export function fogHour(index: FogIndex, day: string, hour: number = FOG_HOUR): FogHour | null {
  let best: FogHour | null = null
  for (const h of index.hours) {
    if (swissDate(h.time) !== day) continue
    if (!best || Math.abs(swissHour(h.time) - hour) < Math.abs(swissHour(best.time) - hour)) best = h
  }
  return best
}

/** The hours (Swiss time) the forecast has for a day */
export const fogHours = (index: FogIndex, day: string): number[] =>
  index.hours.filter((h) => swissDate(h.time) === day).map((h) => swissHour(h.time))

/** The days the forecast covers, in order */
export const fogDays = (index: FogIndex) => [...new Set(index.hours.map((h) => swissDate(h.time)))].sort()

const grids = new Map<string, Promise<FogGrid>>()

/** One hour's grid, fetched once per page load */
export const fetchFogGrid = (index: FogIndex, hour: FogHour): Promise<FogGrid> => fetchGrid(index, hour.file)

/** One hour's cloud deck (values: the overcast's cloud top in step_m steps, 0 none); null when the bundle has none */
export const fetchDeckGrid = (index: FogIndex, hour: FogHour): Promise<FogGrid> | null => (hour.deck ? fetchGrid(index, hour.deck) : null)

function fetchGrid(index: FogIndex, file: string): Promise<FogGrid> {
  let grid = grids.get(file)
  if (!grid) {
    grid = track(
      'Fog map',
      getBlob(`fog/${file}`)
        .then((blob) => decodeGrey(blob, index.grid))
        .then((values) => ({ box: index.grid, step_m: index.step_m, values })),
    )
    grid.catch(() => grids.delete(file))
    grids.set(file, grid)
  }
  return grid
}

/** An 8-bit greyscale PNG's values, as drawn (no colour conversion); also the snow depth's grid (snow.ts) */
export async function decodeGrey(blob: Blob, box: FogGridBox): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const canvas = new OffscreenCanvas(box.width, box.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bitmap, 0, 0)
  const rgba = ctx.getImageData(0, 0, box.width, box.height).data
  const values = new Uint8Array(box.width * box.height)
  for (let i = 0; i < values.length; i++) values[i] = rgba[i * 4]
  return values
}

/** How far in from the grid's edge a point is, in cells (0 at the edge, negative outside) */
export function edgeCells(box: FogGridBox, lon: number, lat: number): number {
  const x = ((lon - box.west) / (box.east - box.west)) * box.width
  const y = ((box.north - lat) / (box.north - box.south)) * box.height
  return Math.min(x, y, box.width - x, box.height - y)
}

/** fogAt's fade at the grid's edges, 0-1: what its fog and overcast shares are scaled by */
export const gridEdge = (box: FogGridBox, lon: number, lat: number) => Math.min(1, Math.max(0, edgeCells(box, lon, lat) / EDGE_CELLS))

/**
 * What a point has, blended between the four nearest cell centres: `fog` and `overcast` the share (0-1) of
 * those cells with fog or overcast, `top_m` the fog top of the foggy ones (0 if none), so the fog's edges and its
 * top change smoothly rather than in 1 km steps.
 */
export function fogAt(grid: FogGrid, lon: number, lat: number): FogAt {
  const { box, values, step_m } = grid
  const x = ((lon - box.west) / (box.east - box.west)) * box.width - 0.5
  const y = ((box.north - lat) / (box.north - box.south)) * box.height - 0.5
  const x0 = Math.floor(x), y0 = Math.floor(y)
  const fx = x - x0, fy = y - y0
  let fog = 0, overcast = 0, top = 0
  for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const cx = x0 + dx, cy = y0 + dy
    if (w === 0 || cx < 0 || cy < 0 || cx >= box.width || cy >= box.height) continue
    const v = values[cy * box.width + cx]
    if (v === FOG_OVERCAST) overcast += w
    else if (v > 0) {
      fog += w
      top += w * v * step_m
    }
  }
  // Faded out over the grid's outer cells, rather than cut off at its edge
  const edge = gridEdge(box, lon, lat)
  return { fog: fog * edge, overcast: overcast * edge, top_m: fog > 1e-6 ? top / fog : 0 }
}

/** How far the fog reaches past the forecast's foggy cells, in cells (~1 km), and how it thins out on the way */
const REACH = 3
const REACH_SIGMA = 1.2
const REACH_GAIN = 3.5 // a straight edge of the forecast is still full fog, a cell past it about half
const kernel = Array.from({ length: 2 * REACH + 1 }, (_, i) => Math.exp(-((i - REACH) ** 2) / (2 * REACH_SIGMA ** 2)))
const kernelSum = kernel.reduce((a, b) => a + b, 0)

/** Per cell: the share of fog around it, that fog's top (m) and the share of overcast, all weighted by nearness */
type Reach = { share: Float32Array; top: Float32Array; grey: Float32Array }
const reaches = new WeakMap<FogGrid, Reach>()

function reachOf(grid: FogGrid): Reach {
  const known = reaches.get(grid)
  if (known) return known
  const { box: { width, height }, values, step_m } = grid
  // Along the rows, then down the columns
  const blur = (from: Float32Array, step: number, along: number, position: (k: number) => number) => {
    const to = new Float32Array(from.length)
    for (let k = 0; k < from.length; k++) {
      const p = position(k)
      let sum = 0
      for (let d = Math.max(-REACH, -p); d <= Math.min(REACH, along - 1 - p); d++) sum += from[k + d * step] * kernel[d + REACH]
      to[k] = sum / kernelSum
    }
    return to
  }
  const around = (from: Float32Array) => blur(blur(from, 1, width, (k) => k % width), width, height, (k) => Math.floor(k / width))
  const foggy = (v: number) => v > 0 && v !== FOG_OVERCAST
  const share = around(Float32Array.from(values, (v) => (foggy(v) ? 1 : 0)))
  const top = around(Float32Array.from(values, (v) => (foggy(v) ? v * step_m : 0)))
  for (let k = 0; k < top.length; k++) top[k] = share[k] > 1e-6 ? top[k] / share[k] : 0
  const grey = around(Float32Array.from(values, (v) => (v === FOG_OVERCAST ? 1 : 0)))
  const reach = { share, top, grey }
  reaches.set(grid, reach)
  return reach
}

/**
 * fogAt for drawing against the real ground: the fog reaches a little past the forecast's foggy cells, thinning out,
 * its top going on level. The forecast is yes or no per ~1 km cell, by the model's own coarse ground: a cell beside
 * the fog is often clear only because its mean height is above the top. Cut off there, the fog had straight edges
 * across valleys and foothills; reaching past, it ends where the slope comes out of it. None over overcast cells.
 */
export function fogNear(grid: FogGrid, lon: number, lat: number): FogAt {
  const { box } = grid
  const at = fogAt(grid, lon, lat)
  const edge = gridEdge(box, lon, lat)
  if (edge === 0) return at
  const { share, top, grey } = reachOf(grid)
  const x = ((lon - box.west) / (box.east - box.west)) * box.width - 0.5
  const y = ((box.north - lat) / (box.north - box.south)) * box.height - 0.5
  const x0 = Math.floor(x), y0 = Math.floor(y)
  const fx = x - x0, fy = y - y0
  let fog = 0, metres = 0, clouds = 0
  for (const [cx, cy, w] of [[x0, y0, (1 - fx) * (1 - fy)], [x0 + 1, y0, fx * (1 - fy)], [x0, y0 + 1, (1 - fx) * fy], [x0 + 1, y0 + 1, fx * fy]]) {
    if (cx < 0 || cy < 0 || cx >= box.width || cy >= box.height) continue
    const k = cy * box.width + cx
    fog += w * share[k]
    metres += w * share[k] * top[k]
    clouds += w * grey[k]
  }
  if (fog < 1e-6) return { ...at, fog: 0, top_m: 0 }
  return { fog: Math.min(1, fog * REACH_GAIN) * (edge - at.overcast), overcast: at.overcast, top_m: metres / fog, mix: fog / (fog + clouds) }
}

/** The cloud deck's top at a point (m; its grid cell's), 0 where there's none */
export function deckAt(deck: FogGrid, lon: number, lat: number): number {
  const { box, values, step_m } = deck
  const c = Math.floor(((lon - box.west) / (box.east - box.west)) * box.width)
  const r = Math.floor(((box.north - lat) / (box.north - box.south)) * box.height)
  return c < 0 || r < 0 || c >= box.width || r >= box.height ? 0 : values[r * box.width + c] * step_m
}

/**
 * Whether a hike is out of the fog, in the middle of its box: where it's overcast, its highest point (`top_m`)
 * above the cloud deck's top (with an hour's `deck`, else never); else either no sea of fog there or its highest
 * point above the fog's top
 */
export function aboveFog(grid: FogGrid, [west, south, east, north]: [number, number, number, number], top_m: number | null, deck?: FogGrid | null): boolean {
  const lon = (west + east) / 2, lat = (south + north) / 2
  const at = fogAt(grid, lon, lat)
  if (at.overcast >= 0.5) {
    const clouds = deck ? deckAt(deck, lon, lat) : 0
    return clouds > 0 && top_m !== null && top_m > clouds
  }
  if (at.fog < 0.5) return true
  return top_m !== null && top_m > at.top_m
}

/** The fog's row in the map's legend: the day and hour shown, the Plateau's fog top, whether it's overcast (in
 *  places, or mostly: then no fog top), or a message when there's nothing to show */
export type FogLegend = { when: string | null; message: string | null; top: string | null; overcast: 'places' | 'mostly' | null }

export function fogLegend(index: FogIndex | null, day: string, hour: FogHour | null): FogLegend {
  const none = (message: string): FogLegend => ({ when: null, message, top: null, overcast: null })
  if (!index) return none('forecast not available')
  if (!hour) {
    const last = fogDays(index).at(-1)
    return none(last ? `no forecast for ${dayName(day)} (until ${dayName(last)})` : 'no forecast')
  }
  const when = `${dayName(day)} ${String(swissHour(hour.time)).padStart(2, '0')}:00${coarser(hour.model)}`
  const overcast = hour.overcast >= 0.5 && hour.plateau_m === null ? 'mostly' : hour.overcast >= 0.1 ? 'places' : null
  const top = hour.plateau_m === null ? null : `~${hour.plateau_m.toLocaleString('de-CH')} m`
  return { when, message: top || overcast === 'mostly' ? null : 'no sea of fog', top, overcast }
}

/** After the legend's day and hour, for an hour from the coarser ICON-CH2 (days 3-5): which, so a blockier map
 *  makes sense; nothing for ICON-CH1's */
export const coarser = (model: ModelName | undefined) => (model === 'ICON-CH2' ? ' · ICON-CH2, ~2 km' : '')

const runTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/Zurich', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** The models and their runs, for a source line: ICON-CH1's, then ICON-CH2's and the first day it gives
 *  (`from`: the index's first day from it; none: no ICON-CH2 in the index) */
export function modelRuns(index: { run: string; runs?: ModelRuns }, from: string | null): string {
  const ch1 = `ICON-CH1, run ${runTime(index.runs?.['ICON-CH1'] ?? index.run)}`
  const ch2 = index.runs?.['ICON-CH2']
  return ch2 && from ? `${ch1}; from ${dayName(from)} ICON-CH2, run ${runTime(ch2)}` : ch1
}

/** The source, for the legend's details */
export const fogSource = (index: FogIndex) => {
  const first = index.hours.find((h) => h.model === 'ICON-CH2')
  return `Fog: MeteoSwiss (${modelRuns(index, first ? swissDate(first.time) : null)})`
}

const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
