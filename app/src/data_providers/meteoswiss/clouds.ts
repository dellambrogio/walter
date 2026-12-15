// Rain, snowfall, cloud cover and thunderstorms: MeteoSwiss's ICON-CH1 forecast (ICON-CH2's after its last hour)
// converted at build time (data/weather/clouds.py) into the static bundle: clouds/index.json, one RGB PNG per hour (8,
// 10 … 16, Swiss time; R the rain, G the snow, B the cloud cover plus a storm flag) and ground.png (the model's ground
// height), on the wind's ~2 km grid (rows even in Web Mercator y).

import { DATA, getOptionalJson } from '../bundle'
import { track } from '../../ui/shared/activity'
import { coarser, decodeGrey, modelRuns } from './fog'
import { decodeRgb, windCell } from './wind'
import type { CloudsAt, CloudsDay, CloudsGrid, CloudsHour, CloudsIndex } from './types'
import type { Sky } from './weather'

/** The forecast's index; null when the bundle has none (or it can't be read) */
export const fetchCloudsIndex = () => getOptionalJson<CloudsIndex>('clouds/index.json')

/** A day's hours (YYYY-MM-DD); null when the run doesn't reach it */
export const cloudsDay = (index: CloudsIndex, day: string): CloudsDay | null => index.days.find((d) => d.day === day && d.hours.length) ?? null

/** The hour shown for a day: `hour` (Swiss time) or the nearest the forecast has; null when the day isn't covered */
export function cloudsHour(index: CloudsIndex, day: string, hour: number): CloudsHour | null {
  const hours = cloudsDay(index, day)?.hours ?? []
  return hours.reduce<CloudsHour | null>((best, h) => (!best || Math.abs(h.hour - hour) < Math.abs(best.hour - hour) ? h : best), null)
}

async function file(name: string): Promise<Blob> {
  const r = await fetch(`${DATA}clouds/${name}`)
  if (!r.ok) throw new Error(`clouds/${name}: ${r.status}`)
  return r.blob()
}

const grounds = new Map<string, Promise<Float32Array>>()

/** The ground height (m) per cell, fetched once per run */
function fetchGround(index: CloudsIndex): Promise<Float32Array> {
  let ground = grounds.get(index.run)
  if (!ground) {
    ground = file(index.ground)
      .then((blob) => decodeGrey(blob, index.grid))
      .then((values) => Float32Array.from(values, (v) => v * index.ground_step_m))
    ground.catch(() => grounds.delete(index.run))
    grounds.set(index.run, ground)
  }
  return ground
}

const grids = new Map<string, Promise<CloudsGrid>>()

/** The cloud base per cell, m above the ground (NaN: none) from its bytes */
export function cloudBase(bytes: Uint8Array | null, n: number, step: number, none: number): Float32Array {
  if (!bytes) return new Float32Array(n).fill(NaN)
  return Float32Array.from(bytes, (b) => (b === none ? NaN : b * step))
}

/** An hour's grid, fetched once per page load */
export function fetchCloudsGrid(index: CloudsIndex, hour: CloudsHour): Promise<CloudsGrid> {
  let grid = grids.get(hour.file)
  if (!grid) {
    grid = track(
      'Clouds map',
      Promise.all([
        file(hour.file).then((blob) => decodeRgb(blob, index.grid)),
        hour.layers ? file(hour.layers).then((blob) => decodeRgb(blob, index.grid)) : null,
        hour.base ? file(hour.base).then((blob) => decodeGrey(blob, index.grid)) : null,
        fetchGround(index),
      ]).then(([[rain, snow, cloud], layers, base, ground]) => {
        const n = rain.length
        // a bundle from before the layers: the total cover as low cloud, no base
        const [low, mid, high] = layers ?? [Uint8Array.from(cloud, (b) => (b >= index.storm ? b - index.storm : b)), new Uint8Array(n), new Uint8Array(n)]
        return { box: index.grid, step_mm: index.step_mm, storm: index.storm, rain, snow, cloud, low, mid, high, base: cloudBase(base, n, index.base_step_m ?? 50, index.base_none ?? 255), ground }
      }),
    )
    grid.catch(() => grids.delete(hour.file))
    grids.set(hour.file, grid)
  }
  return grid
}

/** A cell's weather */
export function cloudsCell(grid: CloudsGrid, i: number): CloudsAt {
  const b = grid.cloud[i]
  const storm = b >= grid.storm
  return { rain: grid.rain[i] * grid.step_mm, snow: grid.snow[i] * grid.step_mm, cloud: Math.min(100, storm ? b - grid.storm : b), storm }
}

/** The weather at a point (its ~2 km cell); null outside the grid */
export function cloudsAt(grid: CloudsGrid, lon: number, lat: number): CloudsAt | null {
  const i = windCell(grid.box, lon, lat)
  return i < 0 ? null : cloudsCell(grid, i)
}

/** Rain or snow from this much (mm/h, the mean): the Clouds layer's rain clouds start at its 0.1 mm/h step too */
export const WET_MM = 0.1

/**
 * The weather symbol for a place from the model's values there: one hour's, or the mean of the day's hours (its
 * daytime, 6-16 h). Rain or snow (whichever falls more) from WET_MM on average; else from the mean cloud cover:
 * sunny under 20 %, partly sunny under 60 %, cloudy. Null without values.
 */
export function cloudsSky(at: CloudsAt[]): Sky | null {
  if (!at.length) return null
  const mean = (f: (a: CloudsAt) => number) => at.reduce((s, a) => s + f(a), 0) / at.length
  const rain = mean((a) => a.rain)
  const snow = mean((a) => a.snow)
  if (rain + snow >= WET_MM) return snow > rain ? 'snow' : 'rain'
  const cloud = mean((a) => a.cloud)
  return cloud < 20 ? 'sun' : cloud < 60 ? 'partly' : 'cloud'
}

/** In words: "Light rain 0.6 mm/h", "Snow 1.2 mm/h", "Thunderstorm", "Cloudy 80 %", "Clear" */
export function cloudsWords({ rain, snow, cloud, storm }: CloudsAt): string[] {
  const out: string[] = []
  const strength = (mm: number) => (mm < 0.5 ? 'Light ' : mm >= 4 ? 'Heavy ' : '')
  const mm = (v: number) => `${v.toFixed(1)} mm/h`
  if (storm) out.push('Thunderstorm likely')
  if (snow >= 0.1) out.push(`${strength(snow)}snow`.replace(/^./, (c) => c.toUpperCase()) + ` ${mm(snow)} (water)`)
  if (rain >= 0.1) out.push(`${strength(rain)}rain`.replace(/^./, (c) => c.toUpperCase()) + ` ${mm(rain)}`)
  out.push(cloud < 10 ? 'Clear sky' : `Cloud cover ${Math.round(cloud)} %`)
  return out
}

const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** The layer's row in the map's legend: the day and hour shown, or a message when there's nothing to show */
export type CloudsLegend = { when: string | null; message: string | null }

export function cloudsLegend(index: CloudsIndex | null, day: string, hour: CloudsHour | null): CloudsLegend {
  if (!index) return { when: null, message: 'forecast not available' }
  if (!hour) {
    const last = index.days.filter((d) => d.hours.length).at(-1)?.day
    return { when: null, message: last ? `no forecast for ${dayName(day)} (until ${dayName(last)})` : 'no forecast' }
  }
  return { when: `${dayName(day)} ${String(hour.hour).padStart(2, '0')}:00${coarser(hour.model)}`, message: null }
}

/** The source, for the legend's details */
export const cloudsSource = (index: CloudsIndex) =>
  `Clouds: MeteoSwiss (${modelRuns(index, index.days.find((d) => d.hours.some((h) => h.model === 'ICON-CH2'))?.day ?? null)}). A model forecast on a ~2 km grid, not radar: the rain and snow over the 2 hours before the hour shown, the cloud cover and the lightning potential at it.`
