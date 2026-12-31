// The day from left to right, worked out once for the screen (mobile/DayStrip) and the shared picture (sharing/dayPicture)

import type { HourWeather } from '../../data_providers/meteoswiss/api'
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

export const TWILIGHT = 30 // minutes from light to dark

export function layStrip({ day, rides, hike, hours, place }: StripDay) {
  const trips = rides.flatMap((t) => (t ? [{ start: minutesOf(t.depart, day), end: minutesOf(t.arrive, day) }] : []))
  const from = Math.floor(Math.min(hike.start, ...trips.map((r) => r.start)) / 60)
  const to = Math.ceil(Math.max(hike.end, ...trips.map((r) => r.end)) / 60)
  const step = Math.ceil((to - from) / 6) // the hours and temperatures written: about six fit side by side
  return {
    trips,
    /** How far a minute of the day is from the left, 0 to 1 (outside: before or after the hours shown) */
    x: (minutes: number) => (minutes - from * 60) / ((to - from) * 60),
    written: Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((h) => (h - from) % step === 0),
    weather: slots(hours, from, to, step, hike),
    sun: sunTimes(day, place.lat, place.lon),
  }
}
