// The cycling, mountain bike and skating routes the search finds: each day's ride (a route of one stage, or a stage of a long
// one) and each long route whole.

import type { RideKind, RideLevel } from '../../data_providers/openstreetmap/api'
import { closuresHold, type RidesFile, type RideWayRow } from '../../data_providers/ways'
import { rideOf } from '../rides/rideText'
import { rideOuting, type Outing } from '../suggest/outing'
import { matchesText } from './filters'

/** whole: how many stages the long route has; its length isn't told, as its stages' together count a branch too. closed: a closure on the way.
 *  paved, single: the share of what's ridden, 0-1; busy: km on busy roads; grade, tech: SchweizMobil's; undefined: not known */
export type ListedRide = Outing & { sport: RideKind; whole?: number; closed: boolean; grade?: RideLevel; tech?: RideLevel; paved?: number; single?: number; busy?: number }

/** What's ridden on a surface, 0-1; undefined when it isn't known */
function share(surface: RideWayRow['surface'], kind: 'paved' | 'singletrail'): number | undefined {
  if (!surface) return undefined
  const ridden = Object.entries(surface).reduce((sum, [way, km]) => sum + (way === 'transport' ? 0 : km), 0)
  return ridden ? (surface[kind] ?? 0) / ridden : undefined
}

export type RideSort = 'route' | 'km' | 'time_h' | 'ascent' | 'station_km'
export const RIDE_SORTS: { id: RideSort; label: string }[] = [
  { id: 'route', label: 'Route number' },
  { id: 'km', label: 'Length' },
  { id: 'time_h', label: 'Time' },
  { id: 'ascent', label: 'Ascent' },
  { id: 'station_km', label: 'Distance from station' },
]

const KINDS: RideKind[] = ['cycling', 'mtb', 'skating']

/** By sport, then the route's number, a long one whole before its stages */
const byRoute = (a: ListedRide, b: ListedRide) =>
  KINDS.indexOf(a.sport) - KINDS.indexOf(b.sport) || a.route_nr.localeCompare(b.route_nr, 'en', { numeric: true }) || (a.whole ? 0 : a.nr) - (b.whole ? 0 : b.nr)

export function listRides({ rides, retrieved }: RidesFile, kinds: RideKind[], origin: { lon: number; lat: number } | null, now: number): ListedRide[] {
  const known = closuresHold({ retrieved, stages: {} }, now)
  const days = Object.entries(rides).flatMap(([id, row]): ListedRide[] => {
    const ride = rideOf(id)
    const outing = ride && kinds.includes(ride.kind) ? rideOuting(id, row, origin) : null
    return ride && outing ? [{ ...outing, sport: ride.kind, route_nr: ride.number, closed: known && !!row.closed?.some((c) => c.kind === 'closure'),
      grade: row.fitness, tech: row.technique, paved: share(row.surface, 'paved'), single: share(row.surface, 'singletrail'), busy: row.busy }] : []
  })
  const long = new Map<string, ListedRide[]>()
  for (const day of days.sort(byRoute)) {
    const { route, stage } = rideOf(day.id)!
    if (stage !== null) long.set(route, [...(long.get(route) ?? []), day])
  }
  const whole = [...long].map(([id, stages]): ListedRide => ({
    ...stages[0], id, whole: stages.length, to_name: stages[stages.length - 1].to_name, closed: stages.some((s) => s.closed),
    ends: stages.flatMap((s) => s.ends), station_km: stages[0].station_km === null ? null : Math.min(...stages.map((s) => s.station_km ?? Infinity)),
    bbox: [Math.min(...stages.map((s) => s.bbox[0])), Math.min(...stages.map((s) => s.bbox[1])), Math.max(...stages.map((s) => s.bbox[2])), Math.max(...stages.map((s) => s.bbox[3]))],
  }))
  return [...days, ...whole].sort(byRoute)
}

export const findRides = (rides: ListedRide[], text: string) => rides.filter((r) => matchesText(text, r))

/** By its length, time or ascent a whole route comes last: none is told of it here */
export function sortRides(rides: ListedRide[], sort: RideSort): ListedRide[] {
  if (sort === 'route') return rides
  const value = (r: ListedRide) => (r.whole && sort !== 'station_km' ? Infinity : (r[sort] ?? Infinity))
  return [...rides].sort((a, b) => (value(a) === value(b) ? 0 : value(a) - value(b)) || byRoute(a, b))
}
