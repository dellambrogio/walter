// The panorama's camera (ui/panorama/): where it looks and how wide, turned by dragging and the wheel. Pure.

import { MAX_PITCH } from '../lookat/geo'

/** The view's field of view across when it opens, and how far the wheel narrows or widens it (degrees) */
export const ACROSS = { start: 60, min: 12, max: 100 }
/** Looking down at 60° below level is plenty; up to just under level (the flat map can't look above it) */
export const PITCH = { start: 87, min: 30, max: MAX_PITCH }

export type View = { bearing: number; pitch: number; across: number }

const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** The vertical field of view that gives `across` degrees across a w × h view */
export const verticalFov = (across: number, w: number, h: number): number =>
  w > 0 && h > 0 ? deg(2 * Math.atan((Math.tan(rad(across / 2)) * h) / w)) : across

/** Turned by a drag of (dx, dy) pixels in a view `h` pixels high: the scene moves under the finger, so the view
 *  turns the other way */
export function dragged(v: View, dx: number, dy: number, w: number, h: number): View {
  const k = verticalFov(v.across, w, h) / Math.max(1, h) // degrees a pixel
  return { ...v, bearing: (((v.bearing - dx * k) % 360) + 360) % 360, pitch: clamp(v.pitch + dy * k, PITCH.min, PITCH.max) }
}

/** Turned by `db` degrees round and `dp` up */
export const turned = (v: View, db: number, dp = 0): View => ({
  ...v,
  bearing: (((v.bearing + db) % 360) + 360) % 360,
  pitch: clamp(v.pitch + dp, PITCH.min, PITCH.max),
})

/** Zoomed by the wheel: `steps` > 0 nearer (narrower), < 0 wider; each step ~10% */
export const zoomed = (v: View, steps: number): View => ({ ...v, across: clamp(v.across * 0.9 ** steps, ACROSS.min, ACROSS.max) })
