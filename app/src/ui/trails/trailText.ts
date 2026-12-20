// How a ski trail or sledge run is told: its colour, what it is and its figures, in the list and its panel.

import type { TrailDetail, TrailKind, TrailRow } from '../../data_providers/openstreetmap/api'
import type { TrailWind } from '../../data_providers/meteoswiss/api'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { formatHours } from '../shared/format'

/** A trail as listed: its row, how far its start is from the start station, and its wind over the hiking day (null:
 *  no forecast) */
export type ListedTrail = TrailRow & { station_km: number | null; wind?: TrailWind | null }

/** The trails' colours on the map (layers/sports.ts): ski trails green, sledge runs brown */
export const TRAIL_COLOR: Record<TrailKind, string> = { ski: '#0a9d95', sledge: '#8d4a1c' }
export const KIND_LABEL: Record<TrailKind, string> = { ski: 'Ski trail', sledge: 'Sledge run' }
export const STYLE_LABEL = { classic: 'classic', skating: 'skating', both: 'classic and skating', backcountry: 'backcountry' }

/** "Ski trail · 12 km · 1 h 30 · ↑120 m": what it is and its figures */
export function trailFacts(t: TrailRow): string {
  const climb = t.kind === 'sledge' ? (t.descent !== undefined ? ` · ↓${t.descent.toLocaleString('de-CH')} m` : '') : t.ascent !== undefined ? ` · ↑${t.ascent.toLocaleString('de-CH')} m` : ''
  return `${KIND_LABEL[t.kind]} · ${t.km} km · ${formatHours(t.time_h)}${climb}`
}

/** "easy · classic and skating · lit · network": how it is */
export function trailTraits(t: TrailRow): string {
  return [t.difficulty, t.style && STYLE_LABEL[t.style], t.lit && 'lit', t.oneway && 'one-way', t.shape === 'network' && 'network', t.shape === 'loop' && 'loop']
    .filter(Boolean)
    .join(' · ')
}

/** Where a day at the trail starts and ends: a ski line end to end; a sledge run at its foot (walked up, ridden
 *  down); a loop where it closes; a network at its point nearest the station */
export function dayEnds(trail: TrailDetail): [LonLat, LonLat] {
  const g = trail.geometry
  if (g.type === 'LineString') {
    const first = g.coordinates[0]
    const last = g.coordinates[g.coordinates.length - 1]
    if (trail.shape === 'loop') return [first, first]
    return trail.kind === 'sledge' ? [last, last] : [first, last]
  }
  return [trail.point, trail.point]
}
