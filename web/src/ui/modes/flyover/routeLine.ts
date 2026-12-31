// The line the Flyover follows for each kind of route, with heights where known (spec R8): a SchweizMobil stage (its
// simplified LV95 line, the heights from its profile), a winter trail (a line or loop, its profile), one of My
// Hikes (routed, heights in every point), a cycling, mountain bike or skating route or a stage of it (its profile). A trail that's a network of paths has no single line: no flyover.

import { stageKey, type StageDetail } from '../../../data_providers/swissmobility/api'
import type { Ride, RideKind, RideStage, TrailDetail } from '../../../data_providers/openstreetmap/api'
import { toWgs84 } from '../../../data_providers/swisstopo/geo'
import type { LonLat, TrailRoute } from '../../../data_providers/swisstopo/api'
import { PACE, rideHours } from '../../rides/rideText'
import { metres, type HikeLine, type Pace } from './timeline'

/** What the Flyover needs of a route: its key (to tell when it's gone), its line, its time, and how fast it's gone along when that's not on foot */
export type FlyoverRoute = { key: string; line: HikeLine; hikeHours: number; pace?: Pace }

/** Heights along a line from a profile sampled every step_m along it */
export function withProfile(line: LonLat[], profile: { step_m: number; elevations: number[] } | null | undefined): HikeLine {
  const z = profile?.elevations
  const step = profile?.step_m
  if (!z?.length || !step) return line
  let along = 0
  return line.map((p, i) => {
    if (i > 0) along += metres(line[i - 1], p)
    const f = along / step
    const k = Math.min(z.length - 1, Math.floor(f))
    const h = k + 1 < z.length ? z[k] + (z[k + 1] - z[k]) * (f - k) : z[k]
    return [p[0], p[1], h]
  })
}

const route = (key: string, line: HikeLine, hikeHours: number): FlyoverRoute | null => (line.length >= 2 ? { key, line, hikeHours } : null)

export function stageRoute(stage: StageDetail): FlyoverRoute | null {
  return route(stageKey(stage), withProfile(stage.line.map(toWgs84), stage.profile), stage.time_h)
}

export function trailRoute(trail: TrailDetail): FlyoverRoute | null {
  if (trail.geometry.type !== 'LineString') return null
  return route(`trail:${trail.id}`, withProfile(trail.geometry.coordinates, trail.profile), trail.time_h)
}

/** One of My Hikes (its id), or a shared one opened from a link (id null) */
export function hikeRoute(id: number | null, hike: TrailRoute): FlyoverRoute | null {
  return route(`hike:${id ?? 'shared'}`, hike.geometry.coordinates, hike.time_h)
}

/** A cycling, mountain bike or skating route (its id), or its stage open. A whole route in stages has no flyover: days long, hundreds of km */
export function rideRoute(id: string, kind: RideKind, ride: Ride, stage: RideStage | null, back = false): FlyoverRoute | null {
  if (ride.stages && !stage) return null
  const part = stage ?? ride
  const flown = route(`ride:${id}${back ? ':back' : ''}`, withProfile(part.line, part.profile), rideHours(kind, part))
  return flown && { ...flown, pace: PACE[kind] }
}
