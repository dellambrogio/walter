// The ski trails' and sledge runs' filters (Cross-country skiing, or a custom activity that lists trails): their values, the test a trail
// passes, the sort and the link. The search text and the hiking day are the hikes' (filters.ts): one search bar.

import type { TrailGrade, TrailKind, TrailRow } from '../../data_providers/openstreetmap/api'
import { matchesName, type Range } from './filters'

export type TrailStyleFilter = 'classic' | 'skating'
export type TrailFilters = {
  kinds: TrailKind[] // ski trails, sledge runs or both
  km: Range
  time: Range
  ascent: Range // ski trails (a line's; a network's isn't known)
  descent: Range // sledge runs
  difficulty: TrailGrade[]
  style: TrailStyleFilter[] // ski trails groomed for it (both: either)
  lit: boolean // only lit ones, for the evening
  station: Range // km from the start station to the trail
  wind: number | null // the day's gusts at most this (km/h); null: any
}

export const TRAIL_KINDS: TrailKind[] = ['ski', 'sledge']
export const TRAIL_GRADES: TrailGrade[] = ['easy', 'medium', 'difficult']
export const TRAIL_STYLES: TrailStyleFilter[] = ['classic', 'skating']
/** The Wind filter's choices: the day's gusts up to (km/h) */
export const WIND_LIMITS = [30, 50, 70] as const

// Slider bounds (data: 0.3-187 km, ascent 0-1,500 m, descent 0-1,300 m). The top of a range means "and more".
export const TRAIL_BOUNDS = {
  km: { min: 0, max: 30, step: 1 },
  time: { min: 0, max: 5, step: 0.25 },
  ascent: { min: 0, max: 600, step: 25 },
  descent: { min: 0, max: 1000, step: 50 },
  station: { min: 0, max: 150, step: 5 },
} as const
export type TrailRangeKey = keyof typeof TRAIL_BOUNDS

export const DEFAULT_TRAIL_FILTERS: TrailFilters = {
  kinds: TRAIL_KINDS,
  km: [TRAIL_BOUNDS.km.min, TRAIL_BOUNDS.km.max],
  time: [TRAIL_BOUNDS.time.min, TRAIL_BOUNDS.time.max],
  ascent: [TRAIL_BOUNDS.ascent.min, TRAIL_BOUNDS.ascent.max],
  descent: [TRAIL_BOUNDS.descent.min, TRAIL_BOUNDS.descent.max],
  difficulty: TRAIL_GRADES,
  style: TRAIL_STYLES,
  lit: false,
  station: [TRAIL_BOUNDS.station.min, TRAIL_BOUNDS.station.max],
  wind: null,
}

export const isOpenTrail = (key: TrailRangeKey, [lo, hi]: Range) => lo <= TRAIL_BOUNDS[key].min && hi >= TRAIL_BOUNDS[key].max

/** At its bounds a range doesn't filter; else a trail without the value (a network's ascent) doesn't match */
function inRange(key: TrailRangeKey, range: Range, value: number | null | undefined): boolean {
  if (isOpenTrail(key, range)) return true
  if (value === null || value === undefined) return false
  const [lo, hi] = range
  const { min, max } = TRAIL_BOUNDS[key]
  return (lo <= min || value >= lo) && (hi >= max || value <= hi)
}

/** Its style passes when the trail is groomed for one picked (both: for either); unknown or backcountry: any only */
function matchesStyle(picked: TrailStyleFilter[], t: TrailRow): boolean {
  if (picked.length === TRAIL_STYLES.length || t.kind !== 'ski') return true
  return t.style === 'both' ? picked.length > 0 : picked.includes(t.style as TrailStyleFilter)
}

/** A trail passes: found by the search, of a kind picked, and within every range and choice in use. gust: its day's
 *  highest (km/h); undefined without a forecast for the day, when the Wind filter doesn't apply; null: no wind known
 *  for it (no sample points), which then doesn't pass. */
export function matchesTrail(f: TrailFilters, text: string, t: TrailRow, stationKm: number | null, gust?: number | null): boolean {
  return (
    f.kinds.includes(t.kind) &&
    matchesName(text, t.name) &&
    inRange('km', f.km, t.km) &&
    inRange('time', f.time, t.time_h) &&
    (t.kind !== 'ski' || inRange('ascent', f.ascent, t.ascent)) &&
    (t.kind !== 'sledge' || inRange('descent', f.descent, t.descent ?? (t.top_m !== undefined && t.low_m !== undefined ? t.top_m - t.low_m : null))) &&
    (f.difficulty.length === TRAIL_GRADES.length || (!!t.difficulty && f.difficulty.includes(t.difficulty))) &&
    matchesStyle(f.style, t) &&
    (!f.lit || t.lit) &&
    inRange('station', f.station, stationKm) &&
    (f.wind === null || gust === undefined || (gust !== null && gust <= f.wind))
  )
}

export type TrailSort = 'name' | 'km' | 'time_h' | 'station_km'
export const TRAIL_SORTS: { id: TrailSort; label: string }[] = [
  { id: 'name', label: 'Name' },
  { id: 'km', label: 'Length' },
  { id: 'time_h', label: 'Time' },
  { id: 'station_km', label: 'Distance from station' },
]

/** The trails in the list's order; one without the value last, then by name */
export function sortTrails<T extends TrailRow & { station_km: number | null }>(rows: T[], sort: TrailSort): T[] {
  const value = (t: T) => (sort === 'name' ? 0 : (t[sort] ?? Infinity))
  return [...rows].sort((a, b) => value(a) - value(b) || a.name.localeCompare(b.name, 'de'))
}

/** Straight line from the start station to where a day at the trail starts, km */
export function stationKm(origin: { lon: number; lat: number } | null, [lon, lat]: [number, number]): number | null {
  if (!origin) return null
  const r = 6371
  const toRad = Math.PI / 180
  const dLat = (lat - origin.lat) * toRad
  const dLon = (lon - origin.lon) * toRad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(origin.lat * toRad) * Math.cos(lat * toRad) * Math.sin(dLon / 2) ** 2
  return 2 * r * Math.asin(Math.sqrt(a))
}

// URL hash params, only what differs from the defaults: tk=ski&tkm=5-15&tdif=easy&tsty=skating&tlit=1&twind=50. The hikes'
// keys (filters.ts) and the link's others (deeplink.ts) are taken, hence the t.
const PARAM = { kinds: 'tk', km: 'tkm', time: 'th', ascent: 'tup', descent: 'tdn', difficulty: 'tdif', style: 'tsty', lit: 'tlit', station: 'tst', wind: 'twind' } as const

export function writeTrailParams(f: TrailFilters, params: URLSearchParams): void {
  for (const key of Object.keys(PARAM) as (keyof TrailFilters)[]) {
    const value = f[key]
    if (JSON.stringify(value) === JSON.stringify(DEFAULT_TRAIL_FILTERS[key])) continue
    params.set(PARAM[key], typeof value === 'boolean' ? '1' : typeof value === 'number' ? String(value) : key in TRAIL_BOUNDS ? (value as Range).join('-') : (value as string[]).join(','))
  }
}

export function readTrailParams(params: URLSearchParams): TrailFilters {
  const f = structuredClone(DEFAULT_TRAIL_FILTERS)
  f.lit = params.get(PARAM.lit) === '1'
  const wind = Number(params.get(PARAM.wind))
  f.wind = (WIND_LIMITS as readonly number[]).includes(wind) ? wind : null
  for (const k of Object.keys(TRAIL_BOUNDS) as TrailRangeKey[]) {
    const [lo, hi] = (params.get(PARAM[k]) ?? '').split('-').map(Number)
    if (Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi) f[k] = [lo, hi]
  }
  const list = <T extends string>(name: string, allowed: readonly T[]): T[] | null => {
    const raw = params.get(name)
    if (raw === null) return null
    const picked = raw.split(',').filter((v) => (allowed as readonly string[]).includes(v)) as T[]
    return picked.length ? picked : null
  }
  f.kinds = list(PARAM.kinds, TRAIL_KINDS) ?? f.kinds
  f.difficulty = list(PARAM.difficulty, TRAIL_GRADES) ?? f.difficulty
  f.style = list(PARAM.style, TRAIL_STYLES) ?? f.style
  return f
}
