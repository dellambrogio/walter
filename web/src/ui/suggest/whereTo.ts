// Plan's Where: a few hikes to choose from, by what they are, never by the day, which is the next step. One's favourites first, then those
// near the start station with the best views; those likely under snow at this time of the year last. The same for rides and ski trails.

import { WINTER } from '../shared/levels'
import type { Outing } from './outing'
import { isOuting, spread } from './pickHikes'

/** Straight line, km: about an hour by train, near enough for the views to decide */
const NEAR_KM = 50
/** Highest point, m, without much snow on the way, as a rule: November to April, and May and June */
const WINTER_TOP_M = 1200
const SPRING_TOP_M = 2000

/** Likely free of snow in that month (1 to 12); what's for the snow always is right */
export function inSeason({ level, top_m }: Pick<Outing, 'level' | 'top_m'>, month: number): boolean {
  if (WINTER.includes(level) || top_m === null) return true
  return top_m <= (month >= 11 || month <= 4 ? WINTER_TOP_M : month <= 6 ? SPRING_TOP_M : Infinity)
}

/** planned: what's in the plan already, not suggested again */
type Options = { planned: string | null; favourites: ReadonlySet<string>; views: Record<string, number> | null; month: number; count: number }

/** The first `count` to suggest. Without a start station the best views of all the country */
export function whereTo(outings: Outing[], { planned, favourites, views, month, count }: Options): Outing[] {
  const far = (s: Outing) => (s.station_km === null ? 0 : Math.max(s.station_km - NEAR_KM, 0))
  const seen = (s: Outing) => views?.[s.id] ?? 0
  const sorted = outings.filter((s) => s.id !== planned && isOuting(s)).sort((a, b) => far(a) - far(b) || seen(b) - seen(a) || (a.station_km ?? 0) - (b.station_km ?? 0) || a.id.localeCompare(b.id))
  const now = sorted.filter((s) => inSeason(s, month))
  const isFavourite = (s: Outing) => favourites.has(s.id)
  return spread([now.filter(isFavourite), now.filter((s) => !isFavourite(s)), sorted.filter((s) => !inSeason(s, month))], count)
}
