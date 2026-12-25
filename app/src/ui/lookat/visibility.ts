// Which peaks can be seen from a point (spec R10): a peak is seen when no ground between rises above the line
// of sight to its summit, counting the Earth's curvature and normal refraction (geo.curvatureDrop). Pure, given
// the terrain's heights; visibility.worker.ts runs it off the main thread.
//
// The line is sampled more finely near the eye, where a ridge hides most, from tiles of a finer zoom; far away
// the ground is coarser (a far ridge's top a little low), which errs on the side of a peak being seen.

import type { Peak } from '../../data_providers/openstreetmap/api'
import { bearing, curvatureDrop, distance, elevationAngle, type LngLat } from './geo'
import { mercator, pixelSize, TILE_SIZE, tilePosition, type MercatorHeightAt, type TileKey } from './terrain'

/** Peaks up to this far away are labelled */
export const MAX_DISTANCE = 150_000
/** Nearer than this a peak is where you stand, not something you look at */
export const MIN_DISTANCE = 300

/** Distance bands along the line: up to `until` metres, a sample every `step` metres, from tiles of `zoom` */
export const BANDS = [
  { until: 25_000, step: 50, zoom: 11 },
  { until: 80_000, step: 150, zoom: 9 },
  { until: Infinity, step: 300, zoom: 8 },
]
/** Near the summit its own ground (smoothed by the tiles) isn't counted */
const SUMMIT_SKIP = 400
/** Metres the ground may rise above the line of sight before it hides the peak (the tiles are ~30 m and smoothed) */
const SLACK = 5

/** The eye's height above the highest ground near it (R5), and how near */
export const EYE_ABOVE = 2
export const EYE_RADIUS = 30

/** Places on the ground (other viewpoints) up to this far away are looked for: farther, a dot too small to pick */
export const SPOTS_WITHIN = 15_000
/** A place on the ground is looked for at this height above it: someone standing there, and the tiles' roughness */
const SPOT_ABOVE = 5

/** Where we stand: a point and the eye's height above the sea, metres */
export type Eye = { lon: number; lat: number; height: number }

/** A peak that can be seen: its index in the list given, distance (m), bearing and angle above level (degrees) */
export type Seen = { index: number; distance: number; bearing: number; angle: number }

/**
 * Walks the line from the eye towards a point `d` metres away, calling visit(x, y, zoom, s) at each sample s
 * metres from the eye (x, y in Mercator's unit square), nearest first, up to SUMMIT_SKIP short of it; stops when
 * visit returns false. Straight in Mercator: over 150 km within a few metres of the great circle, which is
 * plenty for the ground. `stepOf` gives the step in each band: the samples' by default.
 */
export function walk(
  eye: [x: number, y: number],
  to: [x: number, y: number],
  d: number,
  visit: (x: number, y: number, z: number, s: number) => boolean | void,
  stepOf: (b: (typeof BANDS)[number]) => number = (b) => b.step,
) {
  const end = d - SUMMIT_SKIP
  const dx = to[0] - eye[0]
  const dy = to[1] - eye[1]
  let b = 0
  for (let s = BANDS[0].step; s < end; ) {
    while (s > BANDS[b].until) b++
    const f = s / d
    if (visit(eye[0] + dx * f, eye[1] + dy * f, BANDS[b].zoom, s) === false) return
    s += stepOf(BANDS[b])
  }
}

/** The peaks between MIN_DISTANCE and MAX_DISTANCE of the eye, with their distance and Mercator position */
function inRange(eye: LngLat, peaks: Peak[]): { index: number; d: number; at: [number, number] }[] {
  // a quick box first: most of the list is far away
  const dLat = MAX_DISTANCE / 110_570
  const dLon = MAX_DISTANCE / (111_320 * Math.cos((eye[1] * Math.PI) / 180))
  const found: { index: number; d: number; at: [number, number] }[] = []
  peaks.forEach((p, index) => {
    if (Math.abs(p[1] - eye[1]) > dLat || Math.abs(p[0] - eye[0]) > dLon) return
    const d = distance(eye, [p[0], p[1]])
    if (d >= MIN_DISTANCE && d <= MAX_DISTANCE) found.push({ index, d, at: mercator(p[0], p[1]) })
  })
  return found
}

/** The terrain tiles the visibility of these peaks needs (to load them first): a walk of a few steps per tile */
export function tilesNeeded(eye: Eye, peaks: Peak[]): Set<TileKey> {
  const from = mercator(eye.lon, eye.lat)
  const quarterTile = (b: (typeof BANDS)[number]) => (pixelSize(b.zoom, eye.lat) * TILE_SIZE) / 4
  const keys = new Set<TileKey>()
  for (const { d, at } of inRange([eye.lon, eye.lat], peaks)) {
    walk(from, at, d, (x, y, z) => void keys.add(`${z}/${Math.floor(x * 2 ** z)}/${Math.floor(y * 2 ** z)}`), quarterTile)
  }
  return keys
}

/** The peaks that can be seen from the eye, nearest first; ground whose tile is missing doesn't hide anything */
export function visiblePeaks(eye: Eye, peaks: Peak[], heightAt: MercatorHeightAt): Seen[] {
  const here: LngLat = [eye.lon, eye.lat]
  const from = mercator(eye.lon, eye.lat)
  // the curvature's drop at s is s² × DROP
  const DROP = curvatureDrop(1)
  const seen: Seen[] = []
  for (const { index, d, at } of inRange(here, peaks)) {
    const p = peaks[index]
    // the peak's angle as a slope (rise per metre), and each sample's ground against it
    const slope = (p[2] - DROP * d * d - eye.height) / d
    let hidden = false
    walk(from, at, d, (x, y, z, s) => {
      const ground = heightAt(x, y, z)
      if (ground !== undefined && ground - DROP * s * s - SLACK > eye.height + slope * s) hidden = true
      return !hidden
    })
    if (!hidden) seen.push({ index, distance: d, bearing: bearing(here, [p[0], p[1]]), angle: elevationAngle(eye.height, p[2], d) })
  }
  return seen.sort((a, b) => a.distance - b.distance)
}

/** The terrain tiles under places on the ground, for spotPeaks */
export const spotTiles = (spots: LngLat[]): TileKey[] => [...new Set(spots.map(([lon, lat]) => tilePosition(lon, lat, BANDS[0].zoom).key))]

/** Places on the ground as peaks as high as it, for tilesNeeded and visiblePeaks (kept in order, so the index
 *  holds); one whose ground is unknown is at sea level, so hidden */
export const spotPeaks = (spots: LngLat[], heightAt: MercatorHeightAt): Peak[] =>
  spots.map(([lon, lat]) => [lon, lat, (heightAt(...mercator(lon, lat), BANDS[0].zoom) ?? -SPOT_ABOVE) + SPOT_ABOVE, ''])
