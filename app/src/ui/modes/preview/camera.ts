// Preview's camera (spec R11): straight above the marker, turned the way the route goes a little further on, smoothly
// (a zigzag path doesn't swing the view). Pure: the hook feeds it each frame.

import type { LonLat } from '../../../data_providers/swisstopo/types'
import { metres, momentAt, type Timeline } from './timeline'

/** Compass bearing from a to b, degrees 0–360 */
export function bearingDeg([lon1, lat1]: LonLat, [lon2, lat2]: LonLat): number {
  const rad = Math.PI / 180
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad)
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad)
  return ((Math.atan2(y, x) / rad) % 360 + 360) % 360
}

export const ZOOM = 15
/** How far ahead the camera looks, metres: the next bend */
const AHEAD_M = 300
const STEP_MS = 50
const MAX_STEPS = 80

/** The point the route reaches `ahead` metres on from a play time (within its part), null if it stays put */
function aheadPoint(tl: Timeline, playMs: number, ahead: number): LonLat | null {
  const here = momentAt(tl, playMs)
  const part = here.part
  for (let i = 1, t = playMs + STEP_MS; i <= MAX_STEPS && t <= part.playTo; i++, t += STEP_MS) {
    const p = momentAt(tl, t).at
    if (metres(here.at, p) >= ahead) return p
  }
  const end = momentAt(tl, Math.min(part.playTo, tl.duration)).at
  return metres(here.at, end) > 5 ? end : null
}

/** The bearing the camera should face at a play time, null where the route stands still (lunch) */
export function targetBearing(tl: Timeline, playMs: number): number | null {
  const ahead = aheadPoint(tl, playMs, AHEAD_M)
  return ahead ? bearingDeg(momentAt(tl, playMs).at, ahead) : null
}

/** Turns from `from` toward `to` the short way round, eased: about two thirds of the way in `tauMs` */
export function smoothBearing(from: number, to: number, dtMs: number, tauMs = 700): number {
  const diff = ((to - from + 540) % 360) - 180
  const k = 1 - Math.exp(-Math.max(0, dtMs) / tauMs)
  return (from + diff * k + 360) % 360
}

/** A phone plays the preview on the map, in 2D; anything wider has the Flyover (the width the app's CSS calls a phone) */
export const previewFlat = (): boolean => typeof matchMedia === 'function' && matchMedia('(max-width: 720px)').matches
