import type { DayWeather, LineWeather, StageWeather, Weather, WeatherPoints } from '../api'

export type Condition = 'dry' | 'sunny' | 'thaw'
export const CONDITIONS: { id: Condition; label: string; title: string }[] = [
  { id: 'dry', label: 'Dry', title: 'Less than 1 mm of rain or snow' },
  { id: 'sunny', label: 'Sunny', title: 'At least 5 hours of sunshine' },
  { id: 'thaw', label: 'No frost on top', title: 'Freezing level above the highest point all day' },
]

const test: Record<Condition, (d: DayWeather, s: StageWeather) => boolean> = {
  dry: (d) => d.precip_mm !== null && d.precip_mm < 1,
  sunny: (d) => d.sun_h !== null && d.sun_h >= 5,
  thaw: (d, s) => d.zero_m !== null && d.zero_m > s.top_m,
}

/** The stage's forecast on `date`, or null if there is none */
export function dayFor(weather: Weather | null, stageId: string, date: string): DayWeather | null {
  const i = weather?.dates.indexOf(date) ?? -1
  return i < 0 ? null : (weather!.stages[stageId]?.days[i] ?? null)
}

export function meets(conditions: Condition[], weather: Weather, stageId: string, date: string): boolean {
  const s = weather.stages[stageId]
  const d = dayFor(weather, stageId, date)
  return !!s && !!d && conditions.every((c) => test[c](d, s))
}

/** Our own weather type from rain and sunshine (MeteoSwiss's pictograms are proprietary) */
export type Sky = 'sun' | 'partly' | 'cloud' | 'rain' | 'snow'
export const SKIES: Sky[] = ['sun', 'partly', 'cloud', 'rain', 'snow']
export function sky(d: DayWeather): Sky | null {
  if (d.precip_mm !== null && d.precip_mm >= 1) return d.tmax !== null && d.tmax < 2 ? 'snow' : 'rain'
  if (d.sun_h === null) return null
  return d.sun_h >= 5 ? 'sun' : d.sun_h >= 2 ? 'partly' : 'cloud'
}
const EMOJI: Record<Sky, string> = { sun: '☀️', partly: '⛅', cloud: '☁️', rain: '🌧', snow: '🌨' }
export function icon(d: DayWeather): string {
  const s = sky(d)
  return s ? EMOJI[s] : '·'
}

export const temp = (t: number) => `${Math.round(t)}`.replace('-', '−')

/** "☀️ 6.5 h sun · 0 mm · −1…16 °C" */
export function summary(d: DayWeather): string {
  const parts = [icon(d)]
  if (d.sun_h !== null) parts.push(`${d.sun_h} h sun`)
  if (d.precip_mm !== null) parts.push(`${d.precip_mm < 0.1 ? 0 : d.precip_mm.toFixed(1)} mm`)
  if (d.tmin !== null && d.tmax !== null) parts.push(`${temp(d.tmin)}…${temp(d.tmax)} °C`)
  return `${parts[0]} ${parts.slice(1).join(' · ')}`
}

/** "Sat 31" */
export const shortDay = (iso: string) =>
  new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })

// --- The forecast from weather.json (data/weather/digest.py), worked out per stage or line here ---

/** weather.json: every MeteoSwiss forecast point, days as [sun_h, precip_mm, tmin, tmax, zero_m] at its height */
export type ForecastPoint = { kind: number; id: number; name: string; height_m: number; x: number; y: number; days: (Array<number | null> | null)[] }
export type ForecastFile = { run: string; dates: string[]; fields: string[]; points: ForecastPoint[] }
/** Which forecast point a stage uses (nearest to its line) and its highest and lowest point, from stages.json */
export type StagePoint = { id: string; wx: { kind: number; point: number; top_m: number; low_m: number }; ends: [number, number][] }

const LAPSE_C_PER_M = 0.0065 // standard atmosphere: 0.65 °C colder per 100 m up
const round1 = (v: number) => Math.round(v * 10) / 10
const atHeight = (t: number | null, pointM: number, heightM: number) => (t === null ? null : round1(t - LAPSE_C_PER_M * (heightM - pointM)))

function dayWeather(values: Array<number | null> | null, pointM: number, topM: number, lowM: number): DayWeather | null {
  if (!values) return null
  const [sun_h, precip_mm, tmin, tmax, zero_m] = values
  return { sun_h, precip_mm, tmin: atHeight(tmin, pointM, topM), tmax: atHeight(tmax, pointM, lowM), zero_m }
}

function forPoint(p: ForecastPoint, topM: number, lowM: number): StageWeather {
  return {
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

/** Forecast for any line (LV95 metres with heights), from the point nearest to it. */
export function lineWeather(file: ForecastFile, line: [number, number, number][]): LineWeather | null {
  if (!line.length || !file.points.length) return null
  const xs = line.map((c) => c[0])
  const ys = line.map((c) => c[1])
  const [west, east, south, north] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const toBox = (p: ForecastPoint) => Math.hypot(Math.max(west - p.x, 0, p.x - east), Math.max(south - p.y, 0, p.y - north))
  // Nearest first by distance to the line's box: stop once the box is further than the best point
  const candidates = [...file.points].sort((a, b) => toBox(a) - toBox(b))
  let best = candidates[0]
  let bestD = Infinity
  for (const p of candidates) {
    if (toBox(p) > bestD) break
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
