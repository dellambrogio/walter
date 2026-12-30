// What the fog and the clouds make of the Flyover's sky at a time and a place: how deep the camera is in the fog, how much of
// the sun gets through, whether the camera is above the clouds. From MeteoSwiss's fog forecast. Pure.

import { mercator } from '../../lookat/terrain'
import { RAIN_FULL_MM, SNOW_FULL_MM } from '../../../layers/clouds'
import { deckAt, fogAt } from '../../../data_providers/meteoswiss/api'
import type { CloudsGrid, FogGrid, FogGridBox } from '../../../data_providers/meteoswiss/types'

/** The hours at hand, in order; one at least */
export type FogDay = { hour: number; fog: FogGrid; deck: FogGrid | null }[]
export type Place = { lon: number; lat: number; height: number }
/** Which of the two are shown */
export type Shown = { fog: boolean; clouds: boolean }
export type Sky = {
  haze: number // the camera in the fog, 0–1
  grey: number // no sun for the walker: under the fog or the clouds, 0–1
  aboveClouds: number // the camera above the overcast's top, 0–1
}

const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

/** The two hours around a minute of the day (the same one past the first or the last), and how far it is between them */
export function between(day: { hour: number }[], minute: number): { i: number; j: number; f: number } {
  const h = minute / 60
  const next = day.findIndex((d) => d.hour > h)
  if (next === 0) return { i: 0, j: 0, f: 0 }
  if (next === -1) return { i: day.length - 1, j: day.length - 1, f: 0 }
  return { i: next - 1, j: next, f: (h - day[next - 1].hour) / (day[next].hour - day[next - 1].hour) }
}

function skyOf({ fog, deck }: FogDay[number], eye: Place, walker: Place, shown: Shown): Sky {
  const atEye = fogAt(fog, eye.lon, eye.lat)
  const atWalker = fogAt(fog, walker.lon, walker.lat)
  const top = deck ? deckAt(deck, walker.lon, walker.lat) : 0
  const under = !shown.clouds ? 0 : atWalker.overcast * (top > 0 ? 1 - smoothstep(top, top + 150, walker.height) : 1)
  return {
    haze: !shown.fog ? 0 : atEye.fog * (1 - smoothstep(atEye.top_m - 120, atEye.top_m + 20, eye.height)),
    grey: Math.min(1, under + (shown.fog ? atWalker.fog * (1 - smoothstep(atWalker.top_m - 60, atWalker.top_m + 60, walker.height)) : 0)),
    aboveClouds: shown.clouds && top > 0 ? smoothstep(top + 20, top + 300, eye.height) : 0,
  }
}

export function skyAt(day: FogDay, minute: number, eye: Place, walker: Place, shown: Shown = { fog: true, clouds: true }): Sky {
  const { i, j, f } = between(day, minute)
  const a = skyOf(day[i], eye, walker, shown)
  if (i === j) return a
  const b = skyOf(day[j], eye, walker, shown)
  const mix = (k: keyof Sky) => a[k] + (b[k] - a[k]) * f
  return { haze: mix('haze'), grey: mix('grey'), aboveClouds: mix('aboveClouds') }
}

/** The part of a grid in a box, by whole cells */
export function cropGrid(grid: FogGrid, to: Pick<FogGridBox, 'west' | 'south' | 'east' | 'north'>): FogGrid {
  const { box, values } = grid
  const [w, h] = [(box.east - box.west) / box.width, (box.north - box.south) / box.height]
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))
  const c0 = clamp(Math.floor((to.west - box.west) / w), box.width - 1)
  const c1 = clamp(Math.ceil((to.east - box.west) / w), box.width)
  const r0 = clamp(Math.floor((box.north - to.north) / h), box.height - 1)
  const r1 = clamp(Math.ceil((box.north - to.south) / h), box.height)
  const [width, height] = [Math.max(1, c1 - c0), Math.max(1, r1 - r0)]
  const cut = new Uint8Array(width * height)
  for (let r = 0; r < height; r++) cut.set(values.subarray((r0 + r) * box.width + c0, (r0 + r) * box.width + c0 + width), r * width)
  return { ...grid, values: cut, box: { ...box, west: box.west + c0 * w, east: box.west + (c0 + width) * w, north: box.north - r0 * h, south: box.north - (r0 + height) * h, width, height } }
}

/** The clouds' hours at hand, in order; one at least */
export type CloudDay = { hour: number; grid: CloudsGrid }[]
/** The sky's cover by the low and middle clouds, the rain and the snow falling, each 0–1 (1: as heavy as is drawn), and how far the
 *  place is in an area where a thunderstorm is likely (0–1: the forecast has it or not, blended between its cells and hours) */
export type Air = { cover: number; rain: number; snow: number; storm: number }
export const CLEAR_AIR: Air = { cover: 0, rain: 0, snow: 0, storm: 0 }

const LEAST_MM = 0.1

function airOf({ grid }: CloudDay[number], { lon, lat }: Place): Air {
  const { box, step_mm } = grid
  const [, top] = mercator(box.west, box.north)
  const [, bottom] = mercator(box.west, box.south)
  const x = ((lon - box.west) / (box.east - box.west)) * box.width - 0.5
  const y = ((mercator(lon, lat)[1] - top) / (bottom - top)) * box.height - 0.5
  if (x < -0.5 || y < -0.5 || x > box.width - 0.5 || y > box.height - 0.5) return CLEAR_AIR
  const [x0, y0] = [Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y))]
  const [x1, y1] = [Math.min(box.width - 1, x0 + 1), Math.min(box.height - 1, y0 + 1)]
  const [ax, ay] = [Math.max(0, x - x0), Math.max(0, y - y0)]
  const at = (v: (i: number) => number) =>
    (v(y0 * box.width + x0) * (1 - ax) + v(y0 * box.width + x1) * ax) * (1 - ay) + (v(y1 * box.width + x0) * (1 - ax) + v(y1 * box.width + x1) * ax) * ay
  const fall = (mm: number, full: number) => (mm < LEAST_MM ? 0 : Math.min(1, Math.sqrt(mm / full)))
  return {
    cover: at((i) => Math.min(100, Math.max(grid.low[i], grid.mid[i])) / 100),
    rain: fall(at((i) => grid.rain[i] * step_mm), RAIN_FULL_MM),
    snow: fall(at((i) => grid.snow[i] * step_mm), SNOW_FULL_MM),
    storm: at((i) => (grid.cloud[i] >= grid.storm ? 1 : 0)),
  }
}

export function airAt(day: CloudDay, minute: number, place: Place): Air {
  const { i, j, f } = between(day, minute)
  const a = airOf(day[i], place)
  if (i === j) return a
  const b = airOf(day[j], place)
  const mix = (k: keyof Air) => a[k] + (b[k] - a[k]) * f
  return { cover: mix('cover'), rain: mix('rain'), snow: mix('snow'), storm: mix('storm') }
}

/** Whether the place counts as in the area where a thunderstorm is likely */
export const stormy = (air: Air) => air.storm >= 0.5

/** The sky with the clouds' and the rain's part added: most of the sky covered, no sun; heavy rain or snow, no far view */
export function withAir(sky: Sky, air: Air, shown: { clouds: boolean; falling: boolean }): Sky {
  const below = 1 - sky.aboveClouds
  return {
    ...sky,
    grey: Math.max(sky.grey, shown.clouds ? smoothstep(0.5, 0.95, air.cover) * below : 0),
    haze: Math.max(sky.haze, shown.falling ? 0.45 * Math.max(air.rain, air.snow) * below : 0),
  }
}

const GLOW_EVERY_S = 7 // seconds between two glows: far from the three a second that can trigger seizures
const GLOW_S = 1.6

/** The glow in the storms' clouds at a time: which one it is, and how bright (0–1), rising and fading softly */
export function glowAt(seconds: number): { beat: number; strength: number } {
  const beat = Math.floor(seconds / GLOW_EVERY_S)
  const t = (seconds - beat * GLOW_EVERY_S) / GLOW_S
  return { beat, strength: t < 1 ? Math.sin(Math.PI * t) ** 2 : 0 }
}
