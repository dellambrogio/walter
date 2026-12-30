// The cameras around one, for the webcam carousel: the closest with a picture to the north, east, south and west

import type { LonLat } from '../data_providers/swisstopo/geo'
import { aroundPlace, closestOf, type Direction } from './neighbours'
import { hasPicture, type Webcam, type WebcamMapCollection } from './webcams'

export type Neighbour = { webcam: Webcam; distance_m: number }

const same = (a: Webcam, b: Webcam) => a.source === b.source && a.id === b.id
/** The same picture on two places of the map (a camera listed by two sites) is one camera */
const samePicture = (a: Webcam, b: Webcam) => (a.cam ? a.cam === b.cam : !!a.image && a.image === b.image)

/** Where a camera is on the map */
export function placeOf(webcams: WebcamMapCollection, webcam: Webcam): LonLat | null {
  const f = webcams.features.find((f) => same(f.properties, webcam))
  return f ? [f.geometry.coordinates[0], f.geometry.coordinates[1]] : null
}

/** The camera with a picture closest to a place */
export const closestTo = (webcams: WebcamMapCollection, at: LonLat): Webcam | null =>
  closestOf(webcams.features.filter((f) => hasPicture(f.properties)), at)?.properties ?? null

/** The closest other camera with a picture in each direction (neighbours.ts) */
export function neighbours(webcams: WebcamMapCollection, webcam: Webcam): Record<Direction, Neighbour | null> {
  const at = placeOf(webcams, webcam)
  if (!at) return { north: null, east: null, south: null, west: null }
  const others = webcams.features.filter(({ properties: w }) => hasPicture(w) && !same(w, webcam) && !samePicture(w, webcam))
  const around = aroundPlace(others, at)
  const of = (d: Direction): Neighbour | null => around[d] && { webcam: around[d].item.properties, distance_m: around[d].distance_m }
  return { north: of('north'), east: of('east'), south: of('south'), west: of('west') }
}
