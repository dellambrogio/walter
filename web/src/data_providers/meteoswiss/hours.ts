// The local forecast hour by hour, for the panels: from the static bundle (forecast/hours/N.json, made by the deploy with
// data/weather/forecast.py; MeteoSwiss's own hourly files are ~32 MB each). A file has the points whose id % SHARDS is N.

import { getOptionalJson } from '../bundle'
import { recent } from './source'
import type { DaySummary, HoursFile, HourWeather, StageWeather } from './types'
import { atHeight } from './height'

const SHARDS = 127 // forecast.py's
/** The hiking hours, 8:00 to 18:00 (forecast.py's HIKING): what the weather filters and a day's sums go by */
export const HIKING = { from: 8, to: 18 }

/** The hours of a point ("kind/id"); null when the bundle has none, or old ones */
export async function fetchHours(point: string): Promise<HoursFile | null> {
  const file = await getOptionalJson<HoursFile>(`forecast/hours/${Number(point.split('/')[1]) % SHARDS}.json`)
  return file && file.points[point] && recent(file.run) ? file : null
}

/** A day's hours at a hike, its temperatures shifted to the hike's heights; without those over by `now` ("YYYY-MM-DD" and
 *  the hour, Swiss time) and those without a forecast */
export function dayHours(file: HoursFile, at: Pick<StageWeather, 'point_key' | 'point_m' | 'low_m' | 'top_m'>, date: string, now: { date: string; hour: number }): HourWeather[] {
  const day = file.dates.indexOf(date)
  const values = file.points[at.point_key]
  if (day < 0 || !values || date < now.date) return []
  return file.hours.flatMap((hour, i) => {
    if (date === now.date && hour < now.hour) return []
    const get = (field: string) => values[file.fields.indexOf(field)]?.[day * file.hours.length + i] ?? null
    const temp = get('temp')
    if (temp === null && get('symbol') === null) return []
    return [{
      hour,
      symbol: get('symbol'),
      low: atHeight(temp, at.point_m, at.low_m),
      top: atHeight(temp, at.point_m, at.top_m),
      rain: get('rain'),
      rain_max: get('rain_max'),
      chance: get('chance'),
      sun: get('sun'),
      gust: get('gust'),
      zero: get('zero'),
    }]
  })
}

/** The day in one line, from its hiking hours (`all` its hours, also those over): null for what none of them has */
export function daySummary(all: HourWeather[]): DaySummary {
  const hours = all.filter((h) => h.hour >= HIKING.from && h.hour < HIKING.to)
  const of = (field: keyof HourWeather, combine: (values: number[]) => number) => {
    const values = hours.flatMap((h) => h[field] ?? [])
    return values.length ? combine(values) : null
  }
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
  const mean = (values: number[]) => sum(values) / values.length
  const max = (values: number[]) => Math.max(...values)
  return { low: of('low', mean), top: of('top', mean), rain: of('rain', sum), chance: of('chance', max), sun: of('sun', sum), gust: of('gust', max) }
}

/** The freezing level over the hours, to 100 m: "1,800 m", "1,800–2,400 m"; null without values */
export function freezing(hours: HourWeather[]): string | null {
  const levels = hours.flatMap((h) => (h.zero === null ? [] : [Math.round(h.zero / 100) * 100]))
  if (!levels.length) return null
  const [min, max] = [Math.min(...levels), Math.max(...levels)]
  return `${min === max ? '' : `${min.toLocaleString('en')}–`}${max.toLocaleString('en')} m`
}
