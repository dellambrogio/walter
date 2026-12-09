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
 * the mean top of those cells around it and its opacity none where only one of its four cells has a top, full where
 * all do. The GPU blends both across each triangle (two per cell), so the edge fades out over one cell.
 */
export const fogSea = (grid: FogGrid, exaggeration: number): SeaMesh =>
  surface(grid, exaggeration, (v) => (v > 0 && v !== FOG_OVERCAST ? v * grid.step_m : 0))

/** The cloud deck, as fogSea, from an hour's deck grid (the overcast's cloud top), up to DECK_MAX_M */
export const cloudDeck = (deck: FogGrid, exaggeration: number): SeaMesh =>
  surface(deck, exaggeration, (v) => (v > 0 && v * deck.step_m <= DECK_MAX_M ? v * deck.step_m : 0), (m) => 1 - smoothstep(DECK_FADE_M, DECK_MAX_M, m))

const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

/** A surface over the cells with a top (metres, 0 none, from a grid value), its opacity × fade (of the height) */
function surface(grid: FogGrid, exaggeration: number, metres: (v: number) => number, fade: (m: number) => number = () => 1): SeaMesh {
  const { box, values } = grid
  const { width, height } = box
  const dlon = (box.east - box.west) / width
  const dlat = (box.north - box.south) / height
  const top = (r: number, c: number) => (r < 0 || c < 0 || r >= height || c >= width ? 0 : metres(values[r * width + c]))
  const origin: [number, number] = [(box.west + box.east) / 2, (box.south + box.north) / 2]
  // written straight into typed arrays as big as the whole grid could need (a few MB), then cut to size
  const positions = new Float32Array((width + 1) * (height + 1) * 3)
  const alphas = new Float32Array((width + 1) * (height + 1))
  const indices = new Uint32Array(width * height * 6)
  let vertices = 0, corners = 0
  const ids = new Int32Array((width + 1) * (height + 1)).fill(-1)
  // The vertex at a corner (between rows r-1 and r, columns c-1 and c), from the four cells around it
  const vertex = (r: number, c: number) => {
    const k = r * (width + 1) + c
    if (ids[k] < 0) {
      let sum = 0, n = 0
      for (const t of [top(r - 1, c - 1), top(r - 1, c), top(r, c - 1), top(r, c)]) {
        if (t > 0) {
          sum += t
          n++
        }
      }
      ids[k] = vertices
      positions.set([box.west + c * dlon - origin[0], box.north - r * dlat - origin[1], (sum / n) * exaggeration], vertices * 3)
      alphas[vertices++] = ((n - 1) / 3) * fade(sum / n)
    }
    return ids[k]
  }
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (!top(r, c)) continue
      const [nw, ne, sw, se] = [vertex(r, c), vertex(r, c + 1), vertex(r + 1, c), vertex(r + 1, c + 1)]
      const [a, b, d, e] = [alphas[nw], alphas[ne], alphas[sw], alphas[se]]
      if (a + b + d + e === 0) continue // a lone cell: nothing to see
      // split along the more opaque diagonal, so the fade has no notches
      indices.set(a + e >= b + d ? [nw, ne, se, nw, se, sw] : [nw, ne, sw, ne, se, sw], corners)
      corners += 6
    }
  }
  return { origin, positions: positions.slice(0, vertices * 3), alphas: alphas.slice(0, vertices), indices: indices.slice(0, corners) }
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
