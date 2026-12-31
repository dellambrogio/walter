import type { DayWeather, ForecastDay, ForecastFile, ForecastPoint, LineWeather, StagePoint, StageWeather, Weather, WeatherPoints } from './types'

import { atHeight } from './height'
import { HIKING } from './hours'
import { SWISS_MIDDLE, sunTimes } from '../../ui/shared/sun'

export type Condition = 'dry' | 'sunny'
export const CONDITIONS: { id: Condition; label: string; title: string }[] = [
  { id: 'dry', label: 'Dry', title: `From ${HIKING.from}:00 to ${HIKING.to}:00, less than 1 mm of rain or snow and a chance of it under 50%` },
  { id: 'sunny', label: 'Sunny', title: `Sunshine at least half the time from ${HIKING.from}:00 to ${HIKING.to}:00, while the sun is up` },
]

const MAX_CHANCE = 50 // %
const wet = (d: DayWeather) => sky(d) === 'rain' || sky(d) === 'snow'

/** Half the daylight in the hiking hours, minutes (in the middle of Switzerland): ~4 h in December, 5 h in June */
function halfDay(date: string): number {
  const sun = sunTimes(date, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
  const [from, to] = [HIKING.from * 60, HIKING.to * 60]
  return (sun ? Math.min(to, sun.set) - Math.max(from, sun.rise) : to - from) / 2
}

// By the hiking hours; without them (the browser's own download of MeteoSwiss's daily files) by the whole day's rain and
// the symbol. A day drawn with rain or snow passes neither: the panel would show the opposite of the filter.
const test: Record<Condition, (d: DayWeather, date: string) => boolean> = {
  dry: (d) => d.precip_mm !== null && d.precip_mm < 1 && (d.chance === null || (d.chance < MAX_CHANCE && !wet(d))),
  sunny: (d, date) => (d.sun_min === null ? sky(d) === 'sun' : d.sun_min >= halfDay(date) && !wet(d)),
}

/** The stage's forecast on `date`, or null if there is none */
export function dayFor(weather: Weather | null, stageId: string, date: string): DayWeather | null {
  const i = weather?.dates.indexOf(date) ?? -1
  return i < 0 ? null : (weather!.stages[stageId]?.days[i] ?? null)
}

export function meets(conditions: Condition[], weather: Weather, stageId: string, date: string): boolean {
  const s = weather.stages[stageId]
  const d = dayFor(weather, stageId, date)
  return !!s && !!d && conditions.every((c) => test[c](d, date))
}

/**
 * Our own weather type (MeteoSwiss's pictograms may not be reused, their numbers and texts may) from MeteoSwiss's
 * daily pictogram number, valid for the daytime (jp2000d0), as their list of weather symbols (XLSX, February 2022)
 * says: 1-2 sunny, 3 partly sunny, 4-5 and 26-28 and 35 cloudy (overcast, high cloud, stratus, fog, overcast and
 * dry), the snow showers and snowfalls snow, the rest rain (showers, sleet, thunderstorms). The night ones (101-142)
 * as the day's. Not the day's total precipitation: it counts the night too.
 */
export type Sky = 'sun' | 'partly' | 'cloud' | 'rain' | 'snow'
export const SKIES: Sky[] = ['sun', 'partly', 'cloud', 'rain', 'snow']
const CLOUDY = new Set([4, 5, 26, 27, 28, 35])
const SNOWY = new Set([8, 11, 16, 19, 22, 30, 34, 37, 39, 42])
export function symbolSky(symbol: number): Sky | null {
  const n = symbol > 100 ? symbol - 100 : symbol
  if (n < 1 || n > 42) return null
  return n <= 2 ? 'sun' : n === 3 ? 'partly' : CLOUDY.has(n) ? 'cloud' : SNOWY.has(n) ? 'snow' : 'rain'
}
export function sky(d: DayWeather): Sky | null {
  return d.symbol === null ? null : symbolSky(d.symbol)
}
// Each with U+FE0F, the emoji in colour: without it some systems draw the rain and the snow as black signs
const EMOJI: Record<Sky, string> = { sun: '☀️', partly: '⛅', cloud: '☁️', rain: '🌧️', snow: '🌨️' }
export function symbolIcon(symbol: number | null): string {
  const s = symbol === null ? null : symbolSky(symbol)
  return s ? EMOJI[s] : '·'
}
export const icon = (d: DayWeather) => symbolIcon(d.symbol)

export const temp = (t: number) => `${Math.round(t)}`.replace('-', '−')

/** "☀️ 0 mm · −1…16 °C"; the symbol `shown`'s when given (the map's, from the model) */
export function summary(d: DayWeather, shown?: Sky): string {
  const parts = [shown ? EMOJI[shown] : icon(d)]
  if (d.precip_mm !== null) parts.push(`${d.precip_mm < 0.1 ? 0 : d.precip_mm.toFixed(1)} mm`)
  if (d.tmin !== null && d.tmax !== null) parts.push(`${temp(d.tmin)}…${temp(d.tmax)} °C`)
  return `${parts[0]} ${parts.slice(1).join(' · ')}`
}

/** The day in a few characters, for a phone's small card: "☀ −1…10°" (the icon alone without temperatures) */
export function brief(d: DayWeather): string {
  return d.tmin !== null && d.tmax !== null ? `${icon(d)} ${temp(d.tmin)}…${temp(d.tmax)}°` : icon(d)
}

/** "Sat 31" */
export const shortDay = (iso: string) =>
  new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })

// --- The forecast (source.ts), worked out per stage or line ---

function dayWeather(values: ForecastDay | null, pointM: number, topM: number, lowM: number): DayWeather | null {
  if (!values) return null
  const [symbol, precip_mm, tmin, tmax, rain, chance, sun_min] = values
  return { symbol, precip_mm: rain ?? precip_mm, chance: chance ?? null, sun_min: sun_min ?? null, tmin: atHeight(tmin, pointM, topM), tmax: atHeight(tmax, pointM, lowM) }
}

function forPoint(p: ForecastPoint, topM: number, lowM: number): StageWeather {
  return {
    point_key: key(p.kind, p.id),
    point: p.name,
    point_m: p.height_m,
    top_m: Math.round(topM),
    low_m: Math.round(lowM),
    days: p.days.map((d) => dayWeather(d, p.height_m, topM, lowM)),
  }
}

const key = (kind: number, id: number) => `${kind}/${id}`

function nearestTo(points: ForecastPoint[], [x, y]: [number, number]): ForecastPoint | null {
  let best: ForecastPoint | null = null
  let bestD = Infinity
  for (const p of points) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2
    if (d < bestD) {
      bestD = d
      best = p
    }
  }
  return best
}

/** Forecast for every stage; temperatures shifted to the stage's top (min) and low point (max). */
export function stageWeather(file: ForecastFile, stages: StagePoint[]): Weather {
  const byKey = new Map(file.points.map((p) => [key(p.kind, p.id), p]))
  const result: Record<string, StageWeather> = {}
  for (const s of stages) {
    // The point list can change between data exports: then the one nearest the stage start
    const p = byKey.get(key(s.wx.kind, s.wx.point)) ?? nearestTo(file.points, s.ends[0])
    if (p) result[s.id] = forPoint(p, s.wx.top_m, s.wx.low_m)
  }
  return { run: file.run, dates: file.dates, stages: result }
}

/** The forecast points the stages use, for the weather symbols on the map (temperatures at the point). */
export function stagePoints(file: ForecastFile, stages: StagePoint[], toWgs84: (xy: [number, number]) => [number, number]): WeatherPoints {
  const used = new Set(stages.map((s) => key(s.wx.kind, s.wx.point)))
  const points = file.points
    .filter((p) => used.has(key(p.kind, p.id)))
    .map((p) => {
      const [lon, lat] = toWgs84([p.x, p.y])
      return { name: p.name, height_m: p.height_m, lon, lat, days: p.days.map((d) => dayWeather(d, p.height_m, p.height_m, p.height_m)) }
    })
  return { run: file.run, dates: file.dates, points }
}

/** Places all over Switzerland, north and south of the Alps and in them, far enough apart, and from the border, for an icon each on a small map */
const COUNTRY: { name: string; at: [lon: number, lat: number] }[] = [
  { name: 'Lausanne', at: [6.633, 46.52] },
  { name: 'Basel', at: [7.589, 47.56] },
  { name: 'Bern', at: [7.447, 46.948] },
  { name: 'Zurich', at: [8.541, 47.374] },
  { name: 'Sion', at: [7.359, 46.233] },
  { name: 'Bellinzona', at: [9.023, 46.193] },
  { name: 'Davos', at: [9.836, 46.803] },
]

/** The forecast in those places, each from the point nearest to it */
export function countryWeather(file: ForecastFile, toLv95: (at: [number, number]) => [number, number]): WeatherPoints {
  const points = COUNTRY.flatMap(({ name, at }) => {
    const p = nearestTo(file.points, toLv95(at))
    return p ? [{ name, height_m: p.height_m, lon: at[0], lat: at[1], days: p.days.map((d) => dayWeather(d, p.height_m, p.height_m, p.height_m)) }] : []
  })
  return { run: file.run, dates: file.dates, points }
}

/** Forecast for any line (LV95 metres with heights), from the point nearest to it. */
export function lineWeather(file: ForecastFile, line: [number, number, number][]): LineWeather | null {
  if (!line.length || !file.points.length) return null
  const xs = line.map((c) => c[0])
  const ys = line.map((c) => c[1])
  const [west, east, south, north] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const toBox = (p: ForecastPoint) => Math.hypot(Math.max(west - p.x, 0, p.x - east), Math.max(south - p.y, 0, p.y - north))
  // From the point nearest the line's box on, only those whose box distance could still beat the best
  const boxD = file.points.map(toBox)
  const first = boxD.reduce((least, d, i) => (d < boxD[least] ? i : least), 0)
  let best = file.points[first]
  let bestD = Infinity
  for (let n = -1; n < file.points.length; n++) {
    const p = file.points[n < 0 ? first : n]
    if (n >= 0 && (n === first || boxD[n] > bestD)) continue
    for (let i = 0; i < line.length; i++) {
      const [ax, ay] = line[i]
      const [bx, by] = line[Math.min(i + 1, line.length - 1)]
      const len2 = (bx - ax) ** 2 + (by - ay) ** 2
      const t = len2 ? Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / len2)) : 0
      const d = Math.hypot(p.x - (ax + t * (bx - ax)), p.y - (ay + t * (by - ay)))
      if (d < bestD) {
        bestD = d
        best = p
      }
    }
  }
  const heights = line.map((c) => c[2])
  return { run: file.run, dates: file.dates, weather: forPoint(best, Math.max(...heights), Math.min(...heights)) }
}
