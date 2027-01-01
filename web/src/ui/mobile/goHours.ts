import type { HourWeather } from '../../data_providers/meteoswiss/api'

/** The hours with some of the hike in them (its start and end in minutes since midnight) */
export const whileOut = (hours: HourWeather[], hike: { start: number; end: number }) =>
  hours.filter((h) => (h.hour + 1) * 60 > hike.start && h.hour * 60 < hike.end)

/** "1'200 m", or "1'200–1'800 m" when it moves, to the nearest 100 m; null when it isn't known */
export function zeroLevel(hours: HourWeather[]): string | null {
  const levels = hours.flatMap((h) => (h.zero === null ? [] : [Math.round(h.zero / 100) * 100]))
  if (!levels.length) return null
  const [low, high] = [Math.min(...levels), Math.max(...levels)].map((m) => m.toLocaleString('de-CH'))
  return low === high ? `${low} m` : `${low}–${high} m`
}

/** The sunshine in all, "40 min" or "3 h 05"; null when it isn't known */
export function sunshine(hours: HourWeather[]): string | null {
  const known = hours.flatMap((h) => h.sun ?? [])
  if (!known.length) return null
  const all = Math.round(known.reduce((a, b) => a + b, 0))
  return all < 60 ? `${all} min` : `${Math.floor(all / 60)} h ${String(all % 60).padStart(2, '0')}`
}
