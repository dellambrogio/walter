// The filters set, in words ("Time ≤ 3 h", "Technique: easy"): what a preset does, and how many are on.

import { CONDITIONS } from '../../data_providers/meteoswiss/weather'
import { formatHours } from '../shared/format'
import { BOUNDS, GRADES, rangeText, type Filters } from './filters'
import { rideLabel } from '../rides/rideText'
import { RIDE_BOUNDS, RIDE_KINDS, RIDE_LEVELS, RIDE_SURFACES, type RideFilters } from './rideFilters'
import { TRAIL_BOUNDS, TRAIL_GRADES, TRAIL_KINDS, TRAIL_STYLES, type TrailFilters } from './trailFilters'

export const km = (v: number) => `${v} km`
export const metres = (v: number) => `${v.toLocaleString('de-CH')} m`
export const cm = (v: number) => `${v} cm`

const named = (name: string, text: string | null) => text && `${name} ${text}`
const picked = <T extends string>(name: string, list: T[], all: T[]) =>
  list.length === all.length ? null : `${name}: ${all.filter((g) => list.includes(g)).join(', ') || 'none'}`
const set = (parts: (string | null | false)[]) => parts.filter((p): p is string => !!p)

/** Which layers' filters show: their layer on. A hidden one isn't counted, as it doesn't filter */
export type HikeLayers = { weather: boolean; fog: boolean; snow: boolean }

export const hikeParts = (f: Filters, on: HikeLayers = { weather: true, fog: true, snow: true }): string[] =>
  set([
    rangeText(BOUNDS.km, f.km, km),
    named('Time', rangeText(BOUNDS.time, f.time, formatHours)),
    named('↑', rangeText(BOUNDS.ascent, f.ascent, metres)),
    picked('Fitness', f.fitness, GRADES),
    picked('Technique', f.technique, GRADES),
    named('From the station', rangeText(BOUNDS.station, f.station, km)),
    on.snow && named('Snow', rangeText(BOUNDS.snow, f.snow, cm)),
    on.weather && CONDITIONS.filter((c) => f.weather.includes(c.id)).map((c) => c.label).join(', '),
    on.fog && f.fog && 'Above fog',
    f.favourites && 'Favourites',
    f.hideDone && 'Hide hiked',
  ])

/** wind: the activity has the Wind filter; kinds: it has both ski trails and sledge runs to choose from */
export const trailParts = (f: TrailFilters, on: { wind: boolean; kinds: boolean } = { wind: true, kinds: true }): string[] =>
  set([
    on.kinds && f.kinds.length !== TRAIL_KINDS.length && f.kinds.map((k) => (k === 'ski' ? 'Ski trails' : 'Sledge runs')).join(', '),
    rangeText(TRAIL_BOUNDS.km, f.km, km),
    named('Time', rangeText(TRAIL_BOUNDS.time, f.time, formatHours)),
    named('↑', rangeText(TRAIL_BOUNDS.ascent, f.ascent, metres)),
    named('↓', rangeText(TRAIL_BOUNDS.descent, f.descent, metres)),
    picked('Difficulty', f.difficulty, TRAIL_GRADES),
    picked('Style', f.style, TRAIL_STYLES),
    named('From the station', rangeText(TRAIL_BOUNDS.station, f.station, km)),
    f.lit && 'Lit',
    on.wind && f.wind !== null && `Gusts ≤ ${f.wind} km/h`,
  ])

/** The most on busy roads: "None", "1 km" */
export const busyText = (limit: number | null) => (limit === null ? 'Any' : limit === 0 ? 'None' : km(limit))

export const rideParts = (f: RideFilters): string[] =>
  set([
    f.kinds.length !== RIDE_KINDS.length && f.kinds.map((k) => `${rideLabel(k)}s`).join(', '),
    rangeText(RIDE_BOUNDS.km, f.km, km),
    named('Time', rangeText(RIDE_BOUNDS.time, f.time, formatHours)),
    named('↑', rangeText(RIDE_BOUNDS.ascent, f.ascent, metres)),
    f.surface && RIDE_SURFACES.find((s) => s.id === f.surface)!.label,
    f.busy !== null && (f.busy === 0 ? 'No busy roads' : `Busy roads ≤ ${km(f.busy)}`),
    picked('Fitness', f.fitness, RIDE_LEVELS),
    picked('Technique', f.technique, RIDE_LEVELS),
    named('From the station', rangeText(RIDE_BOUNDS.station, f.station, km)),
    f.open && 'No closures',
    f.favourites && 'Favourites',
    f.hideDone && 'Hide ridden',
  ])

/** How many match, at the foot of the Filters drawer: "413 hikes", "12 hikes in the map area" */
export function foundText(what: 'hike' | 'trail' | 'route', list: unknown[] | null, failed: boolean, inView: boolean): string {
  if (failed) return 'Could not load'
  if (!list) return '…'
  return `${list.length.toLocaleString('de-CH')} ${what}${list.length === 1 ? '' : 's'}${inView ? ' in the map area' : ''}`
}
