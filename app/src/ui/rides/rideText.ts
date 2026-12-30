// How one of SchweizMobil's cycling, mountain bike or skating routes is told: what it is, its page and about how long it takes.

import type { Ride, RideFacts, RideKind, RideTraffic, RideWay } from '../../data_providers/openstreetmap/api'
import { ROUTE_LINES, WAYS } from '../../layers/sports'

const line = (kind: RideKind) => ROUTE_LINES.find((s) => s.id === kind)!
export const rideColor = (kind: RideKind) => line(kind).color
/** "Cycling route" */
export const rideLabel = (kind: RideKind) => line(kind).label.replace(/s$/, '')

/** The route's sport and number from its id ("cycling.1"); null for anything else (a link's) */
export function rideOf(id: string | null): { kind: RideKind; number: string } | null {
  const [, kind, number] = id?.match(/^(cycling|mtb|skating)\.(\w+)$/) ?? []
  return kind ? { kind: kind as RideKind, number } : null
}

const PAGES: Record<RideKind, string> = { cycling: 'cycling', mtb: 'mountainbiking', skating: 'skating' }
export const ridePage = (kind: RideKind, number: string) => `https://schweizmobil.ch/en/${PAGES[kind]}-in-switzerland/route-${number}`

/** An easy touring pace, without an electric bike: on the flat, and the climbing on top. Ours: SchweizMobil's data has no times */
export const PACE: Record<RideKind, { kmh: number; climb: number }> = {
  cycling: { kmh: 16, climb: 500 },
  mtb: { kmh: 12, climb: 450 },
  skating: { kmh: 14, climb: 300 },
}

/** About how many hours it takes without breaks, no finer than an estimate is: to 5 minutes, from 3 h to 15, from 10 h whole hours */
export function rideHours(kind: RideKind, { km, ascent }: Pick<RideFacts, 'km' | 'ascent'>): number {
  const hours = km / PACE[kind].kmh + ascent / PACE[kind].climb
  const steps = hours < 3 ? 12 : hours < 10 ? 4 : 1 // an hour's
  return Math.max(1, Math.round(hours * steps)) / steps
}

export const WAY_LABEL: Record<RideWay, string> = {
  paved: 'Paved',
  unpaved: WAYS.unpaved.label,
  singletrail: WAYS.singletrail.label,
  transport: WAYS.transport.label,
  unknown: 'Not known',
}
const WAY_ORDER: RideWay[] = ['paved', 'unpaved', 'singletrail', 'unknown', 'transport']

export const TRAFFIC_LABEL: Record<RideTraffic, string> = {
  small: 'Small roads and paths',
  quiet: 'Quiet: under 1’000 a day',
  moderate: 'Moderate: to 5’000',
  busy: 'Busy: over 5’000',
  beside: 'Beside a road, or on it',
  transport: WAYS.transport.label,
}
/** What each means, for its tooltip */
export const TRAFFIC_ABOUT: Record<RideTraffic, string> = {
  small: 'Too small for the traffic model: usually hardly any cars',
  quiet: 'Under 1’000 vehicles a day',
  moderate: '1’000 to 5’000 vehicles a day',
  busy: 'Over 5’000 vehicles a day',
  beside: 'A road runs next to the route here: it may be on a path of its own',
  transport: WAYS.transport.label,
}
const TRAFFIC_ORDER: RideTraffic[] = ['small', 'quiet', 'moderate', 'busy', 'beside', 'transport']

export type Part<K> = { kind: K; km: number; share: string | null }

/** The km of each kind and its share of what's ridden (a bus, train or lift isn't: no share), in this order */
function parts<K extends string>(of: Partial<Record<K, number>>, order: K[]): Part<K>[] {
  const ridden = order.reduce((sum, k) => sum + (k === 'transport' ? 0 : (of[k] ?? 0)), 0)
  return order.flatMap((kind) => {
    const km = of[kind]
    if (!km) return []
    const percent = Math.round((km / ridden) * 100)
    return [{ kind, km, share: kind === 'transport' ? null : percent < 1 ? '<1 %' : percent === 100 && km < ridden ? '>99 %' : `${percent} %` }]
  })
}

/** What the route runs on */
export const rideSurfaces = ({ surface }: Pick<Ride, 'surface'>): Part<RideWay>[] => parts(surface, WAY_ORDER)
/** How busy its roads are */
export const rideTraffic = ({ km }: NonNullable<Ride['traffic']>): Part<RideTraffic>[] => parts(km, TRAFFIC_ORDER)

/** "about 12’400 vehicles a day, 610 of them lorries": rounded, as the model's are no counts */
export function busiestText([vehicles, lorries]: [number, number]): string {
  const round = (n: number) => {
    const to = n < 100 ? 10 : n < 10000 ? 100 : 1000
    return (Math.round(n / to) * to).toLocaleString('de-CH')
  }
  return `about ${round(vehicles)} vehicles a day${lorries >= 50 ? `, ${round(lorries)} of them lorries` : ''}`
}

/** The stretches by bus, train or lift along the profile, in metres: it's dashed there */
export function rideLegs({ ways, profile }: Pick<Ride, 'ways' | 'profile'>): { from_m: number; to_m: number }[] {
  let at = 0
  return ways.flatMap(([way, steps]) => {
    const from_m = at * profile.step_m
    at += steps
    return way === 'transport' ? [{ from_m, to_m: at * profile.step_m }] : []
  })
}
