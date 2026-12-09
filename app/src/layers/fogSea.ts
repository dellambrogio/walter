// The sea of fog in 3D: a surface at the fog top, drawn by deck.gl inside the map's own rendering (as the lift
// cables), so the mountains in front hide it and the summits come out of it. One mesh over the foggy grid cells
// (~1 km), smooth in height, see-through, fading out softly at the edge of the fog (fogSea). Over overcast areas
// the same kind of surface, greyer, at the top of their clouds (cloudDeck): the summits above them come out of it.

import { COORDINATE_SYSTEM } from '@deck.gl/core'
import { MapboxOverlay } from '@deck.gl/mapbox'
import type * as maplibregl from 'maplibre-gl'
import { FOG_OVERCAST, type FogGrid } from '../data_providers/meteoswiss/api'
import { giveDeckTheTransform } from './deckShared'
import { FogSurfaceLayer } from './fogSurfaceLayer'

/**
 * A surface: its vertices (lon and lat from origin, the grid's centre, and height in m × exaggeration), each one's
 * opacity (0–1), its triangles. 32-bit offsets from the centre are within ~1 m: half the memory of 64-bit positions.
 */
export type SeaMesh = { origin: [number, number]; positions: Float32Array; alphas: Float32Array; indices: Uint32Array }

const COLOR = [246, 248, 252] as const
const ALPHA = 0.88
const DECK_COLOR = [222, 226, 234] as const // a little greyer than the fog: cloud seen from above, no sun on it
const DECK_ALPHA = 0.72 // more see-through than the fog: the deck covers much more of the map
/** A cloud deck higher than this is left out: no hike's summit comes out of it, and it would only hide the map */
export const DECK_MAX_M = 4000
/**
 * The deck fades out from this height up to DECK_MAX_M, so where it rises past it there's no edge: the forecast's
 * tops are smoothed into flat blocks of a few km, and cutting them off at DECK_MAX_M left square holes
 */
export const DECK_FADE_M = 3300

/**
 * The surface, heights scaled like the terrain: a vertex at each corner of the grid's cells with a top, its height
 * the mean top of those cells around it. Its opacity rises from none at the surface's edge (a corner with a cell
 * without a top) to full `fadeCells` cells in, by the distance to the nearest edge; the GPU blends it across each
 * triangle (two per cell). The forecast's fog and overcast are yes or no per ~1 km cell, so an edge faded over one
 * cell showed every hole and notch as a square: over a few cells the edges are soft and round, and stray cells
 * vanish. Small holes are filled first (HOLE_NEIGHBOURS).
 */
export const fogSea = (grid: FogGrid, exaggeration: number): SeaMesh =>
  surface(grid, exaggeration, (v) => (v > 0 && v !== FOG_OVERCAST ? v * grid.step_m : 0), 2)

/** The cloud deck, as fogSea, from an hour's deck grid (the overcast's cloud top), up to DECK_MAX_M */
export const cloudDeck = (deck: FogGrid, exaggeration: number): SeaMesh =>
  surface(deck, exaggeration, (v) => (v > 0 && v * deck.step_m <= DECK_MAX_M ? v * deck.step_m : 0), 3, (m) => 1 - smoothstep(DECK_FADE_M, DECK_MAX_M, m))

/** A cell without a top gets the mean of its 8 neighbours' if at least this many have one (twice: holes ~3 cells) */
const HOLE_NEIGHBOURS = 5
const HOLE_PASSES = 2

const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

/** Each cell's top (metres, 0 none), with the holes mostly surrounded by tops filled with their mean */
function fillHoles(tops: Float64Array, width: number, height: number): Float64Array {
  let from = tops
  for (let pass = 0; pass < HOLE_PASSES; pass++) {
    const to = from.slice()
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        if (from[r * width + c] > 0) continue
        let sum = 0, n = 0
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const [rr, cc] = [r + dr, c + dc]
            if (rr < 0 || cc < 0 || rr >= height || cc >= width) continue
            const t = from[rr * width + cc]
            if (t > 0) {
              sum += t
              n++
            }
          }
        }
        if (n >= HOLE_NEIGHBOURS) to[r * width + c] = sum / n
      }
    }
    from = to
  }
  return from
}

/**
 * The distance (in cells) from each corner to the nearest one at the surface's edge (with a cell without a top
 * around it), up to `max`: two chamfer passes, 1 along the grid and √2 across.
 */
function edgeDistance(inside: Uint8Array, width: number, height: number, max: number): Float32Array {
  const [w, h] = [width + 1, height + 1]
  const d = new Float32Array(w * h)
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) d[r * w + c] = inside[r * w + c] ? max : 0
  const relax = (k: number, rr: number, cc: number, step: number) => {
    if (rr >= 0 && cc >= 0 && rr < h && cc < w) d[k] = Math.min(d[k], d[rr * w + cc] + step)
  }
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const k = r * w + c
      relax(k, r, c - 1, 1)
      relax(k, r - 1, c, 1)
      relax(k, r - 1, c - 1, Math.SQRT2)
      relax(k, r - 1, c + 1, Math.SQRT2)
    }
  }
  for (let r = h - 1; r >= 0; r--) {
    for (let c = w - 1; c >= 0; c--) {
      const k = r * w + c
      relax(k, r, c + 1, 1)
      relax(k, r + 1, c, 1)
      relax(k, r + 1, c + 1, Math.SQRT2)
      relax(k, r + 1, c - 1, Math.SQRT2)
    }
  }
  return d
}

/** A surface over the cells with a top (metres, 0 none, from a grid value), faded in over fadeCells, × fade (of the height) */
function surface(grid: FogGrid, exaggeration: number, metres: (v: number) => number, fadeCells: number, fade: (m: number) => number = () => 1): SeaMesh {
  const { box, values } = grid
  const { width, height } = box
  const dlon = (box.east - box.west) / width
  const dlat = (box.north - box.south) / height
  const tops = new Float64Array(width * height)
  for (let i = 0; i < tops.length; i++) tops[i] = metres(values[i])
  const filled = fillHoles(tops, width, height)
  const top = (r: number, c: number) => (r < 0 || c < 0 || r >= height || c >= width ? 0 : filled[r * width + c])
  // each corner: the sum and count of the tops around it; inside the surface where all four cells have one
  const corners = (width + 1) * (height + 1)
  const sums = new Float64Array(corners)
  const counts = new Uint8Array(corners)
  const inside = new Uint8Array(corners)
  for (let r = 0; r <= height; r++) {
    for (let c = 0; c <= width; c++) {
      const k = r * (width + 1) + c
      for (const t of [top(r - 1, c - 1), top(r - 1, c), top(r, c - 1), top(r, c)]) {
        if (t > 0) {
          sums[k] += t
          counts[k]++
        }
      }
      inside[k] = counts[k] === 4 ? 1 : 0
    }
  }
  const distance = edgeDistance(inside, width, height, fadeCells)
  const origin: [number, number] = [(box.west + box.east) / 2, (box.south + box.north) / 2]
  // written straight into typed arrays as big as the whole grid could need (a few MB), then cut to size
  const positions = new Float32Array(corners * 3)
  const alphas = new Float32Array(corners)
  const indices = new Uint32Array(width * height * 6)
  let vertices = 0, written = 0
  const ids = new Int32Array(corners).fill(-1)
  const vertex = (r: number, c: number) => {
    const k = r * (width + 1) + c
    if (ids[k] < 0) {
      const mean = sums[k] / counts[k]
      ids[k] = vertices
      positions.set([box.west + c * dlon - origin[0], box.north - r * dlat - origin[1], mean * exaggeration], vertices * 3)
      alphas[vertices++] = smoothstep(0, fadeCells, distance[k]) * fade(mean)
    }
    return ids[k]
  }
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (!top(r, c)) continue
      const [nw, ne, sw, se] = [vertex(r, c), vertex(r, c + 1), vertex(r + 1, c), vertex(r + 1, c + 1)]
      const [a, b, d, e] = [alphas[nw], alphas[ne], alphas[sw], alphas[se]]
      if (a + b + d + e === 0) continue // all at the edge: nothing to see
      // split along the more opaque diagonal, so the fade has no notches
      indices.set(a + e >= b + d ? [nw, ne, se, nw, se, sw] : [nw, ne, sw, ne, se, sw], written)
      written += 6
    }
  }
  return { origin, positions: positions.slice(0, vertices * 3), alphas: alphas.slice(0, vertices), indices: indices.slice(0, written) }
}

const layer = (id: string, mesh: SeaMesh, color: readonly [number, number, number], alpha: number) =>
  new FogSurfaceLayer({
    id,
    mesh,
    coordinateSystem: COORDINATE_SYSTEM.LNGLAT_OFFSETS,
    coordinateOrigin: [mesh.origin[0], mesh.origin[1], 0],
    color: [color[0], color[1], color[2], Math.round(255 * alpha)],
    parameters: { depthWriteEnabled: false, cullMode: 'none' }, // see-through: what's behind still draws
  })

/** Adds the sea of fog, and the cloud deck when there's one, to the map; returns its undo */
export function showFogSea(map: maplibregl.Map, grid: FogGrid, deck: FogGrid | null, exaggeration: number): () => void {
  giveDeckTheTransform(map)
  const overlay = new MapboxOverlay({
    interleaved: true,
    getCursor: () => map.getCanvas().style.cursor, // keep the map's own (see lifts.ts)
    layers: [
      layer('fog-sea', fogSea(grid, exaggeration), COLOR, ALPHA),
      ...(deck ? [layer('fog-deck', cloudDeck(deck, exaggeration), DECK_COLOR, DECK_ALPHA)] : []),
    ],
  })
  map.addControl(overlay)
  return () => {
    if (map.getStyle()) map.removeControl(overlay)
  }
}
