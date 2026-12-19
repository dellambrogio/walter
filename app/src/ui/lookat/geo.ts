// The view from a point's geometry on the Earth: distances, directions, the curvature's drop and the camera's tilt. Pure.

export type LngLat = [lon: number, lat: number]

/** The Earth's mean radius, metres */
export const EARTH_RADIUS = 6_371_009
/** Normal atmospheric refraction: light bends down a little, so far things look a little higher */
export const REFRACTION = 0.13

const rad = (deg: number) => (deg * Math.PI) / 180
const deg = (rad: number) => (rad * 180) / Math.PI

/** Great-circle distance in metres */
export function distance(a: LngLat, b: LngLat): number {
  const dLat = rad(b[1] - a[1])
  const dLon = rad(b[0] - a[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** The direction from a to b, degrees clockwise from north, 0–360 */
export function bearing(a: LngLat, b: LngLat): number {
  const φ1 = rad(a[1])
  const φ2 = rad(b[1])
  const dLon = rad(b[0] - a[0])
  const y = Math.sin(dLon) * Math.cos(φ2)
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dLon)
  return (deg(Math.atan2(y, x)) + 360) % 360
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

/** A bearing as one of eight compass points: 135 → "SE" */
export const compass = (bearing: number): string => COMPASS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8]

/**
 * How far a point `d` metres away sits below the eye's level plane, from the Earth's curvature less the
 * refraction: 150 km → ~1.5 km, 20 km → ~27 m
 */
export const curvatureDrop = (d: number): number => (d * d * (1 - REFRACTION)) / (2 * EARTH_RADIUS)

/** The angle above level (degrees, negative below) at which a point `height` metres high and `d` away is seen */
export const elevationAngle = (eyeHeight: number, height: number, d: number): number =>
  deg(Math.atan2(height - curvatureDrop(d) - eyeHeight, d))

/** The flat map can't look above the horizon: its camera's pitch is at most this */
export const MAX_PITCH = 89

/**
 * The camera's pitch (MapLibre: 0 straight down, 90 level) that puts a point at `angle` degrees above level in
 * the middle of the view, as far as the flat map allows
 */
export const pitchFor = (angle: number): number => Math.max(0, Math.min(MAX_PITCH, 90 + angle))
