// The panorama's camera (ui/panorama/): where it looks and how wide, turned by dragging and the wheel. Pure.

import { MAX_PITCH } from '../lookat/geo'

/** The view's field of view across when it opens, and how far the wheel narrows or widens it (degrees) */
export const ACROSS = { start: 60, min: 12, max: 100 }
/** Looking down at 60° below level is plenty; up to just under level (the flat map can't look above it) */
export const PITCH = { start: 87, min: 30, max: MAX_PITCH }

/** Degrees an arrow key turns */
export const KEY_TURN = 5

export type View = { bearing: number; pitch: number; across: number }

const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** The vertical field of view that gives `across` degrees across a w × h view */
export const verticalFov = (across: number, w: number, h: number): number =>
  w > 0 && h > 0 ? deg(2 * Math.atan((Math.tan(rad(across / 2)) * h) / w)) : across

/** How far a drag turns and tilts the view: 1 would keep the far peaks right under the pointer, which felt too fast.
 *  Less up and down: the ground close by moves more than the peaks, and there's little to see above or below the skyline */
const TURN = 0.65
const TILT = 0.125

/** Turned by a drag of (dx, dy) pixels in a view `h` pixels high: the scene moves with the finger, more slowly (TURN,
 *  TILT), so the view turns the other way */
export function dragged(v: View, dx: number, dy: number, w: number, h: number): View {
  const k = verticalFov(v.across, w, h) / Math.max(1, h) // degrees a pixel
  return { ...v, bearing: (((v.bearing - dx * k * TURN) % 360) + 360) % 360, pitch: clamp(v.pitch + dy * k * TILT, PITCH.min, PITCH.max) }
}

/** Turned by `db` degrees round and `dp` up */
export const turned = (v: View, db: number, dp = 0): View => ({
  ...v,
  bearing: (((v.bearing + db) % 360) + 360) % 360,
  pitch: clamp(v.pitch + dp, PITCH.min, PITCH.max),
})

/** Zoomed by the wheel: `steps` > 0 nearer (narrower), < 0 wider; each step ~10% */
export const zoomed = (v: View, steps: number): View => ({ ...v, across: clamp(v.across * 0.9 ** steps, ACROSS.min, ACROSS.max) })

/** The peak that stands out most: the highest in the view, a degree more for every 20 km away; with a bearing, of those in
 *  the opening view that way */
export function standsOut<P extends { bearing: number; angle: number; distance: number }>(peaks: P[], facing?: number): P | null {
  const worth = (p: P) => p.angle + p.distance / 2e4
  const off = (p: P) => Math.abs(((p.bearing - facing! + 540) % 360) - 180)
  return peaks.reduce<P | null>((best, p) => ((facing === undefined || off(p) <= ACROSS.start / 2) && (!best || worth(p) > worth(best)) ? p : best), null)
}

/** The wheel's steps for zoomed(): a notch (~100 px, or 3 lines) is under half a step, ~4%, and a fast spin or a
 *  trackpad's flick no more than one at a time */
export const wheelSteps = (deltaY: number, lines: boolean): number => clamp((-deltaY / (lines ? 3 : 100)) * 0.4, -1, 1)

/** Which of the points are shown so that no two are nearer than `size` px: the first ones win (null: not in view) */
export function spread(points: ({ x: number; y: number } | null)[], size: number): boolean[] {
  const kept: { x: number; y: number }[] = []
  return points.map((p) => {
    if (!p || kept.some((k) => Math.hypot(k.x - p.x, k.y - p.y) < size)) return false
    kept.push(p)
    return true
  })
}
