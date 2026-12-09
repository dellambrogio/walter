// The sea of fog in 3D: a surface at the fog top, drawn by deck.gl inside the map's own rendering (as the lift
// cables), so the mountains in front hide it and the summits come out of it. Quads over the foggy grid cells
// (~1 km), smooth in height, see-through, fading out softly at the edge of the fog (fogSea). Over overcast areas
// the same kind of surface, greyer, at the top of their clouds (cloudDeck): the summits above them come out of it.

import { MapboxOverlay } from '@deck.gl/mapbox'
import { SolidPolygonLayer } from '@deck.gl/layers'
import type maplibregl from 'maplibre-gl'
import { FOG_OVERCAST, type FogGrid } from '../data_providers/meteoswiss/api'

export type SeaCell = { polygon: [number, number, number][]; alpha: number }

const COLOR = [246, 248, 252] as const
const ALPHA = 0.88
const DECK_COLOR = [222, 226, 234] as const // a little greyer than the fog: cloud seen from above, no sun on it
const DECK_ALPHA = 0.72 // more see-through than the fog: the deck covers much more of the map
/** A cloud deck higher than this is left out: no hike's summit comes out of it, and it would only hide the map */
export const DECK_MAX_M = 4000

// An edge cell is drawn as sub × sub smaller quads, so its fade is smooth: the finest of SUBS (8: steps of ~125 m)
// that keeps the surface within its budget of quads. Each quad is a polygon of its own: a patchy cloud deck over
// half the country at 8 × 8 is ~300,000 of them, hundreds of MB, which got the page killed on iPhones (WebKit).
const SUBS = [8, 4, 2, 1]
const FOG_BUDGET = 40_000
const DECK_BUDGET = 20_000

/**
 * The surface's cells, heights scaled like the terrain. Each corner of the grid has a height (the mean top of the
 * foggy cells around it) and an opacity (none where only one of its four cells is foggy, full where all are), both
 * blended across each cell: inside the fog one quad per cell, at its edge sub × sub (SUBS, within the budget), so
 * the edge fades out softly instead of in 1 km steps.
 */
export const fogSea = (grid: FogGrid, exaggeration: number): SeaCell[] =>
  surface(grid, exaggeration, (v) => (v > 0 && v !== FOG_OVERCAST ? v * grid.step_m : 0), FOG_BUDGET)

/** The cloud deck's cells, as fogSea's, from an hour's deck grid (the overcast's cloud top), up to DECK_MAX_M */
export const cloudDeck = (deck: FogGrid, exaggeration: number): SeaCell[] =>
  surface(deck, exaggeration, (v) => (v > 0 && v * deck.step_m <= DECK_MAX_M ? v * deck.step_m : 0), DECK_BUDGET)

/** A surface over the cells with a top (metres, 0 none, from a grid value) */
function surface(grid: FogGrid, exaggeration: number, metres: (v: number) => number, budget: number): SeaCell[] {
  const { box, values } = grid
  const { width, height } = box
  const dlon = (box.east - box.west) / width
  const dlat = (box.north - box.south) / height
  const top = (r: number, c: number) => (r < 0 || c < 0 || r >= height || c >= width ? 0 : metres(values[r * width + c]))
  // A corner (between rows r-1 and r, columns c-1 and c): its height and opacity from the four cells around it
  const corner = (r: number, c: number) => {
    let sum = 0, n = 0
    for (const t of [top(r - 1, c - 1), top(r - 1, c), top(r, c - 1), top(r, c)]) {
      if (t > 0) {
        sum += t
        n++
      }
    }
    return { z: (sum / n) * exaggeration, alpha: (n - 1) / 3 }
  }
  // The cells with a top, inside the area (one quad) or at its edge (sub × sub)
  const inside = (r: number, c: number) => [corner(r, c), corner(r, c + 1), corner(r + 1, c), corner(r + 1, c + 1)].every((k) => k.alpha === 1)
  let inner = 0, edge = 0
  for (let r = 0; r < height; r++) for (let c = 0; c < width; c++) if (top(r, c)) inside(r, c) ? inner++ : edge++
  const sub = SUBS.find((s) => inner + edge * s * s <= budget) ?? 1
  const cells: SeaCell[] = []
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (!top(r, c)) continue
      const [nw, ne, sw, se] = [corner(r, c), corner(r, c + 1), corner(r + 1, c), corner(r + 1, c + 1)]
      const at = (fr: number, fc: number) => {
        const mix = (a: number, b: number, d: number, e: number) => (a * (1 - fc) + b * fc) * (1 - fr) + (d * (1 - fc) + e * fc) * fr
        return { lon: box.west + (c + fc) * dlon, lat: box.north - (r + fr) * dlat, z: mix(nw.z, ne.z, sw.z, se.z), alpha: mix(nw.alpha, ne.alpha, sw.alpha, se.alpha) }
      }
      const n = nw.alpha === 1 && ne.alpha === 1 && sw.alpha === 1 && se.alpha === 1 ? 1 : sub
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const q = [at(i / n, j / n), at(i / n, (j + 1) / n), at((i + 1) / n, (j + 1) / n), at((i + 1) / n, j / n)]
          const alpha = q.reduce((sum, p) => sum + p.alpha, 0) / 4
          if (alpha > 0.01) cells.push({ polygon: q.map((p): [number, number, number] => [p.lon, p.lat, p.z]), alpha })
        }
      }
    }
  }
  return cells
}

const layer = (id: string, data: SeaCell[], color: readonly [number, number, number], alpha: number) =>
  new SolidPolygonLayer<SeaCell>({
    id,
    data,
    _full3d: true,
    getPolygon: (d) => d.polygon,
    getFillColor: (d) => [color[0], color[1], color[2], Math.round(255 * alpha * d.alpha)],
    parameters: { depthWriteEnabled: false }, // see-through: what's behind still draws
  })

/** Adds the sea of fog, and the cloud deck when there's one, to the map; returns its undo */
export function showFogSea(map: maplibregl.Map, grid: FogGrid, deck: FogGrid | null, exaggeration: number): () => void {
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
