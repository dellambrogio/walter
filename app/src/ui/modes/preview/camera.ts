// Preview's chase camera (spec R11): behind and above the marker, looking the way the route goes a little
// further on, turning smoothly (a zigzag path doesn't swing the view). Pure: the hook feeds it each frame.

import type { LonLat } from '../../../data_providers/swisstopo/types'
import { metres, momentAt, type Moment, type Timeline } from './timeline'

/** Compass bearing from a to b, degrees 0–360 */
export function bearingDeg([lon1, lat1]: LonLat, [lon2, lat2]: LonLat): number {
  const rad = Math.PI / 180
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad)
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad)
  return ((Math.atan2(y, x) / rad) % 360 + 360) % 360
}

/** How far ahead the camera looks: a walk's next bend; on a ride the line just ahead, so it turns with the bends
 *  as a chase camera does (a ride in 2D, from high up, its next few kilometres) */
export const AHEAD_M = { foot: 300, ride: 500, rideFlat: 2500 }
const STEP_MS = 50
const MAX_STEPS = 80

/** The point the route reaches `ahead` metres on from a play time (within its part), null if it stays put */
export function aheadPoint(tl: Timeline, playMs: number, ahead: number): LonLat | null {
  const here = momentAt(tl, playMs)
  const part = here.part
  for (let i = 1, t = playMs + STEP_MS; i <= MAX_STEPS && t <= part.playTo; i++, t += STEP_MS) {
    const p = momentAt(tl, t).at
    if (metres(here.at, p) >= ahead) return p
  }
  const end = momentAt(tl, Math.min(part.playTo, tl.duration)).at
  return metres(here.at, end) > 5 ? end : null
}

/** The bearing the camera should face at a play time, null where the route stands still (lunch, a wait) */
export function targetBearing(tl: Timeline, playMs: number, flat = false): number | null {
  const here = momentAt(tl, playMs)
  const ahead = aheadPoint(tl, playMs, onFoot(here) ? AHEAD_M.foot : flat ? AHEAD_M.rideFlat : AHEAD_M.ride)
  return ahead ? bearingDeg(here.at, ahead) : null
}

const onFoot = (m: Moment) => m.part.kind === 'hike' || m.part.kind === 'walk' || m.part.kind === 'lunch' || m.part.kind === 'wait'

/** Turns from `from` toward `to` the short way round, eased: about two thirds of the way in `tauMs` */
export function smoothBearing(from: number, to: number, dtMs: number, tauMs = 700): number {
  const diff = ((to - from + 540) % 360) - 180
  const k = 1 - Math.exp(-Math.max(0, dtMs) / tauMs)
  return (from + diff * k + 360) % 360
}

/** Zoom, pitch and lift for the moment. On foot close and tilted. On a ride a bird's chase camera, as in a driving
 *  game: low behind the train or bus, tilted far over, the vehicle in the lower part of the view (lift: the share
 *  of the view's height it's raised from the middle by) with the line running on ahead. A cut (no line) from high
 *  up. Flat (a phone's 2D preview) looks straight down. */
export function poseFor(m: Moment, flat = false): { zoom: number; pitch: number; lift: number } {
  if (flat) return m.part.kind === 'ride' || m.part.kind === 'cut' ? { zoom: 12, pitch: 0, lift: 0 } : { zoom: 15, pitch: 0, lift: 0 }
  if (m.part.kind === 'cut') return { zoom: 12, pitch: 50, lift: 0 }
  if (m.part.kind === 'ride') return { zoom: 14, pitch: 72, lift: 0.15 }
  return { zoom: 15, pitch: 65, lift: 0 }
}

/** A phone plays the preview in 2D (no terrain, looking straight down) and only the hike, without the trains and buses
 *  there and back (the width the app's CSS calls a phone) */
export const previewFlat = (): boolean => typeof matchMedia === 'function' && matchMedia('(max-width: 720px)').matches
