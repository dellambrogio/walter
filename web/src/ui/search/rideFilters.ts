// The cycling, mountain bike and skating routes' filters (Cycling, or a custom activity that lists routes): their values, the test a
// ride passes and the link. The search text and the hiking day are the hikes' (filters.ts): one search bar.

import type { RideKind, RideLevel } from '../../data_providers/openstreetmap/api'
import type { Range } from './filters'
import type { ListedRide } from './rideList'

export type RideSurface = 'paved' | 'unpaved' | 'single'
export type RideFilters = {
  kinds: RideKind[]
  km: Range
  time: Range
  ascent: Range
  fitness: RideLevel[]
  technique: RideLevel[]
  surface: RideSurface | null // null: any
  busy: number | null // at most this many km on busy roads; null: any
  station: Range // km from the start station to its nearer end
  open: boolean // no closure on the way
  favourites: boolean
  hideDone: boolean
}

export const RIDE_KINDS: RideKind[] = ['cycling', 'mtb', 'skating']
export const RIDE_LEVELS: RideLevel[] = ['easy', 'medium', 'difficult']
/** What each surface asks for, of what's ridden */
export const RIDE_SURFACES: { id: RideSurface; label: string; about: string }[] = [
  { id: 'paved', label: 'Paved', about: 'At least 90 % paved' },
  { id: 'unpaved', label: 'Unpaved', about: 'At least half not paved' },
  { id: 'single', label: 'Single trail', about: 'At least 20 % single trail' },
]
export const BUSY_LIMITS = [0, 1, 3] as const

// Slider bounds (data: a day's ride is mostly 13-59 km, 120-1,700 m up). The top of a range means "and more".
export const RIDE_BOUNDS = {
  km: { min: 0, max: 80, step: 5 },
  time: { min: 0, max: 8, step: 0.5 },
  ascent: { min: 0, max: 2000, step: 100 },
  station: { min: 0, max: 150, step: 5 },
} as const
export type RideRangeKey = keyof typeof RIDE_BOUNDS

export const DEFAULT_RIDE_FILTERS: RideFilters = {
  kinds: RIDE_KINDS,
  km: [RIDE_BOUNDS.km.min, RIDE_BOUNDS.km.max],
  time: [RIDE_BOUNDS.time.min, RIDE_BOUNDS.time.max],
  ascent: [RIDE_BOUNDS.ascent.min, RIDE_BOUNDS.ascent.max],
  fitness: RIDE_LEVELS,
  technique: RIDE_LEVELS,
  surface: null,
  busy: null,
  station: [RIDE_BOUNDS.station.min, RIDE_BOUNDS.station.max],
  open: false,
  favourites: false,
  hideDone: false,
}

export const isOpenRide = (key: RideRangeKey, [lo, hi]: Range) => lo <= RIDE_BOUNDS[key].min && hi >= RIDE_BOUNDS[key].max

/** At its bounds a range doesn't filter; else a ride without the value doesn't match */
function inRange(key: RideRangeKey, range: Range, value: number | null): boolean {
  if (isOpenRide(key, range)) return true
  const [lo, hi] = range
  return value !== null && (lo <= RIDE_BOUNDS[key].min || value >= lo) && (hi >= RIDE_BOUNDS[key].max || value <= hi)
}

const inGrades = (picked: RideLevel[], grade: RideLevel | undefined) => picked.length === RIDE_LEVELS.length || (!!grade && picked.includes(grade))

function onSurface(surface: RideSurface | null, { paved, single }: ListedRide): boolean {
  if (surface === null) return true
  if (paved === undefined || single === undefined) return false
  return surface === 'paved' ? paved >= 0.9 : surface === 'unpaved' ? paved <= 0.5 : single >= 0.2
}

/** The filters about a day's ride: a long route whole passes none of them, its stages do */
const forDays = (f: RideFilters) => !isOpenRide('km', f.km) || !isOpenRide('time', f.time) || !isOpenRide('ascent', f.ascent) || f.surface !== null || f.busy !== null

export function matchesRide(f: RideFilters, r: ListedRide, favourites: ReadonlySet<string>, done: ReadonlySet<string>): boolean {
  if (r.whole && forDays(f)) return false
  return (
    f.kinds.includes(r.sport) &&
    inRange('km', f.km, r.km) &&
    inRange('time', f.time, r.time_h) &&
    inRange('ascent', f.ascent, r.ascent) &&
    inGrades(f.fitness, r.grade) &&
    inGrades(f.technique, r.tech) &&
    onSurface(f.surface, r) &&
    (f.busy === null || (r.busy !== undefined && r.busy <= f.busy)) &&
    inRange('station', f.station, r.station_km) &&
    !(f.open && r.closed) &&
    !(f.favourites && !favourites.has(r.id)) &&
    !(f.hideDone && done.has(r.id))
  )
}

// URL hash params, only what differs from the defaults: rk=mtb&rkm=20-40&rsurf=paved&rbusy=1. The hikes' keys, the trails' and
// the link's others are taken, hence the r.
const PARAM = {
  kinds: 'rk', km: 'rkm', time: 'rh', ascent: 'rup', fitness: 'rfit', technique: 'rtec', surface: 'rsurf', busy: 'rbusy', station: 'rst', open: 'ropen', favourites: 'rfav', hideDone: 'rnew',
} as const

export function writeRideParams(f: RideFilters, params: URLSearchParams): void {
  for (const key of Object.keys(PARAM) as (keyof RideFilters)[]) {
    const value = f[key]
    if (JSON.stringify(value) === JSON.stringify(DEFAULT_RIDE_FILTERS[key])) continue
    params.set(PARAM[key], typeof value === 'boolean' ? '1' : Array.isArray(value) ? value.join(key in RIDE_BOUNDS ? '-' : ',') : String(value))
  }
}

export function readRideParams(params: URLSearchParams): RideFilters {
  const f = structuredClone(DEFAULT_RIDE_FILTERS)
  for (const k of Object.keys(RIDE_BOUNDS) as RideRangeKey[]) {
    const [lo, hi] = (params.get(PARAM[k]) ?? '').split('-').map(Number)
    if (Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi) f[k] = [lo, hi]
  }
  const list = <T extends string>(name: string, allowed: T[]): T[] => {
    const picked = (params.get(name) ?? '').split(',')
    const known = allowed.filter((v) => picked.includes(v))
    return known.length ? known : allowed
  }
  f.kinds = list(PARAM.kinds, RIDE_KINDS)
  f.fitness = list(PARAM.fitness, RIDE_LEVELS)
  f.technique = list(PARAM.technique, RIDE_LEVELS)
  f.surface = RIDE_SURFACES.find((s) => s.id === params.get(PARAM.surface))?.id ?? null
  f.busy = BUSY_LIMITS.find((limit) => String(limit) === params.get(PARAM.busy)) ?? null
  for (const k of ['open', 'favourites', 'hideDone'] as const) f[k] = params.get(PARAM[k]) === '1'
  return f
}
