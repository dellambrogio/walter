// The places around one, for the carousels (ui/panels/Carousel.tsx): the closest to the north, east, south and west

import type { LonLat } from '../data_providers/swisstopo/geo'

export const DIRECTIONS = ['north', 'east', 'south', 'west'] as const
export type Direction = (typeof DIRECTIONS)[number]
export type Around<T> = Record<Direction, { item: T; distance_m: number } | null>

type Point = { geometry: { coordinates: readonly number[] } }

const M_PER_DEG = 111_320

/** The one closest to a place */
export function closestOf<T extends Point>(items: readonly T[], [lon, lat]: LonLat): T | null {
  const k = Math.cos((lat * Math.PI) / 180)
  let best: T | null = null
  let least = Infinity
  for (const f of items) {
    const d = Math.hypot((f.geometry.coordinates[0] - lon) * k, f.geometry.coordinates[1] - lat)
    if (d < least) [best, least] = [f, d]
  }
  return best
}

/** The closest in each direction, a quarter of the horizon each (north: from north-west to north-east), none nearer
 *  than `from_m`; null where there is none. One exactly on the diagonal counts as north or south. */
export function aroundPlace<T extends Point>(items: readonly T[], at: LonLat, from_m = 0): Around<T> {
  const found: Around<T> = { north: null, east: null, south: null, west: null }
  const k = Math.cos((at[1] * Math.PI) / 180)
  for (const f of items) {
    const east = (f.geometry.coordinates[0] - at[0]) * k
    const north = f.geometry.coordinates[1] - at[1]
    if (!east && !north) continue // on the same spot: in no direction
    const distance_m = Math.hypot(east, north) * M_PER_DEG
    if (distance_m < from_m) continue
    const to: Direction = Math.abs(north) >= Math.abs(east) ? (north > 0 ? 'north' : 'south') : east > 0 ? 'east' : 'west'
    const best = found[to]
    if (!best || distance_m < best.distance_m) found[to] = { item: f, distance_m }
  }
  return found
}
