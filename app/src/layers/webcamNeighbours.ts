// The cameras around one, for the webcam carousel: the closest with a picture to the north, east, south and west

import type { LonLat } from '../data_providers/swisstopo/geo'
import { hasPicture, type Webcam, type WebcamMapCollection } from './webcams'

export const DIRECTIONS = ['north', 'east', 'south', 'west'] as const
export type Direction = (typeof DIRECTIONS)[number]
export type Neighbour = { webcam: Webcam; distance_m: number }

const M_PER_DEG = 111_320

const same = (a: Webcam, b: Webcam) => a.source === b.source && a.id === b.id
/** The same picture on two places of the map (a camera listed by two sites) is one camera */
const samePicture = (a: Webcam, b: Webcam) => (a.cam ? a.cam === b.cam : !!a.image && a.image === b.image)

/** Where a camera is on the map */
export function placeOf(webcams: WebcamMapCollection, webcam: Webcam): LonLat | null {
  const f = webcams.features.find((f) => same(f.properties, webcam))
  return f ? [f.geometry.coordinates[0], f.geometry.coordinates[1]] : null
}

/** The camera with a picture closest to a place */
export function closestTo(webcams: WebcamMapCollection, [lon, lat]: LonLat): Webcam | null {
  const k = Math.cos((lat * Math.PI) / 180)
  let best: Webcam | null = null
  let least = Infinity
  for (const f of webcams.features) {
    if (!hasPicture(f.properties)) continue
    const d = Math.hypot((f.geometry.coordinates[0] - lon) * k, f.geometry.coordinates[1] - lat)
    if (d < least) [best, least] = [f.properties, d]
  }
  return best
}

/** The closest other camera with a picture in each direction, a quarter of the horizon each (north: from north-west
 *  to north-east); null where there is none. A camera exactly on the diagonal counts as north or south. */
export function neighbours(webcams: WebcamMapCollection, webcam: Webcam): Record<Direction, Neighbour | null> {
  const found: Record<Direction, Neighbour | null> = { north: null, east: null, south: null, west: null }
  const at = placeOf(webcams, webcam)
  if (!at) return found
  const k = Math.cos((at[1] * Math.PI) / 180)
  for (const f of webcams.features) {
    const w = f.properties
    if (!hasPicture(w) || same(w, webcam) || samePicture(w, webcam)) continue
    const east = (f.geometry.coordinates[0] - at[0]) * k
    const north = f.geometry.coordinates[1] - at[1]
    if (!east && !north) continue // on the same spot: in no direction
    const to: Direction = Math.abs(north) >= Math.abs(east) ? (north > 0 ? 'north' : 'south') : east > 0 ? 'east' : 'west'
    const distance_m = Math.hypot(east, north) * M_PER_DEG
    const best = found[to]
    if (!best || distance_m < best.distance_m) found[to] = { webcam: w, distance_m }
  }
  return found
}
