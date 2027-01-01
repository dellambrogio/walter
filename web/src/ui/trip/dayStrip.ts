// The day from left to right, worked out once for the screen (mobile/DayStrip) and the shared picture (sharing/picture)

import type { HourWeather } from '../../data_providers/meteoswiss/api'
import { symbolSky, type Sky } from '../../data_providers/meteoswiss/weather'
import { minutesOf } from '../../data_providers/sbb/clock'
import type { Trip } from '../../data_providers/sbb/api'
import { sunTimes } from '../shared/sun'

export type StripDay = {
  day: string
  rides: (Trip | null)[] // there and back
  hike: { start: number; end: number; lunch: { start: number; minutes: number } }
  hours: HourWeather[]
  place: { lat: number; lon: number }
}

/** Some hours together, as a symbol and a temperature: their wettest hour's symbol, as that's the one to know of, and the
 *  mean temperature halfway up; by the hours of the hike when there are any. away: not hiking then */
type Slot = { start: number; end: number; symbol: number | null; temp: number | null; away: boolean }

function slots(hours: HourWeather[], from: number, to: number, step: number, hike: StripDay['hike']): Slot[] {
  return Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step).flatMap((start) => {
    const end = Math.min(start + step, to)
    const all = hours.filter((h) => h.hour >= start && h.hour < end)
    if (!all.length) return []
    const on = all.filter((h) => (h.hour + 1) * 60 > hike.start && h.hour * 60 < hike.end)
    const of = on.length ? on : all
    const temps = of.flatMap((h) => (h.low === null || h.top === null ? [] : [(h.low + h.top) / 2]))
    return [{ start: start * 60, end: end * 60, symbol: of.reduce((a, b) => ((b.rain ?? 0) > (a.rain ?? 0) ? b : a)).symbol,
      temp: temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null, away: !on.length }]
  })
}

const TWILIGHT = 30 // minutes from light to dark
/** The bar by day, as the weather over it: yellow only for sun. Without a forecast, plain daylight */
export const SKY_COLOR: Record<Sky | 'none', string> = { sun: '#ffe08a', partly: '#f1e6bf', cloud: '#b4bbc6', rain: '#94b4d8', snow: '#c9e0f6', none: '#d3d9e1' }
export const NIGHT = '#3b4a6b'

/** Two colours ("#rrggbb") mixed: 0 the first, 1 the second */
function mix(a: string, b: string, share: number): string {
  const [from, to] = [a, b].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
  return `#${from.map((v, i) => Math.round(v + (to[i] - v) * share).toString(16).padStart(2, '0')).join('')}`
}

/** The bar's colours, every ten minutes from its left (0) to its right (1): the sky's by day, dark by night */
function barColors(from: number, to: number, weather: Slot[], sun: { rise: number; set: number } | null) {
  return Array.from({ length: (to - from) * 6 + 1 }, (_, i) => {
    const m = from * 60 + i * 10
    const slot = weather.find((w) => m >= w.start && m < w.end) ?? weather.find((w) => m === w.end)
    const sky = (slot && slot.symbol !== null && symbolSky(slot.symbol)) || 'none'
    const light = sun ? Math.min(1, Math.max(0, Math.min(m - sun.rise, sun.set - m) / TWILIGHT + 1)) : 1
    return { at: i / ((to - from) * 6), color: mix(NIGHT, SKY_COLOR[sky], light) }
  })
}

export function layStrip({ day, rides, hike, hours, place }: StripDay) {
  const trips = rides.flatMap((t) => (t ? [{ start: minutesOf(t.depart, day), end: minutesOf(t.arrive, day) }] : []))
  const from = Math.floor(Math.min(hike.start, ...trips.map((r) => r.start)) / 60)
  const to = Math.ceil(Math.max(hike.end, ...trips.map((r) => r.end)) / 60)
  const step = Math.ceil((to - from) / 6) // the hours and temperatures written: about six fit side by side
  const weather = slots(hours, from, to, step, hike)
  const sun = sunTimes(day, place.lat, place.lon)
  return {
    trips,
    /** How far a minute of the day is from the left, 0 to 1 (outside: before or after the hours shown) */
    x: (minutes: number) => (minutes - from * 60) / ((to - from) * 60),
    written: Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((h) => (h - from) % step === 0),
    weather,
    sun,
    bar: barColors(from, to, weather, sun),
  }
}
