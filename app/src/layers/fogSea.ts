// The sea of fog in 3D: a surface at the fog top, drawn by deck.gl inside the map's own rendering (as the lift
// cables), so the mountains in front hide it and the summits come out of it. Quads over the foggy grid cells
// (~1 km), smooth in height, see-through, fading out softly at the edge of the fog (fogSea).

import { MapboxOverlay } from '@deck.gl/mapbox'
import { SolidPolygonLayer } from '@deck.gl/layers'
import type maplibregl from 'maplibre-gl'
import { FOG_OVERCAST, type FogGrid } from '../data_providers/meteoswiss/api'

export type SeaCell = { polygon: [number, number, number][]; alpha: number }

const COLOR = [246, 248, 252] as const
const ALPHA = 0.88

const SUB = 4 // an edge cell is drawn as SUB × SUB smaller ones, so its fade is smooth

/**
 * The surface's cells, heights scaled like the terrain. Each corner of the grid has a height (the mean top of the
 * foggy cells around it) and an opacity (none where only one of its four cells is foggy, full where all are), both
 * blended across each cell: inside the fog one quad per cell, at its edge SUB × SUB, so the edge fades out softly
 * instead of in 1 km steps.
 */
export function fogSea(grid: FogGrid, exaggeration: number): SeaCell[] {
  const { box, values, step_m } = grid
  const { width, height } = box
  const dlon = (box.east - box.west) / width
  const dlat = (box.north - box.south) / height
  const top = (r: number, c: number) => {
    if (r < 0 || c < 0 || r >= height || c >= width) return 0
    const v = values[r * width + c]
    return v > 0 && v !== FOG_OVERCAST ? v * step_m : 0
  }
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
  const cells: SeaCell[] = []
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (!top(r, c)) continue
      const [nw, ne, sw, se] = [corner(r, c), corner(r, c + 1), corner(r + 1, c), corner(r + 1, c + 1)]
      const at = (fr: number, fc: number) => {
        const mix = (a: number, b: number, d: number, e: number) => (a * (1 - fc) + b * fc) * (1 - fr) + (d * (1 - fc) + e * fc) * fr
        return { lon: box.west + (c + fc) * dlon, lat: box.north - (r + fr) * dlat, z: mix(nw.z, ne.z, sw.z, se.z), alpha: mix(nw.alpha, ne.alpha, sw.alpha, se.alpha) }
      }
      const n = nw.alpha === 1 && ne.alpha === 1 && sw.alpha === 1 && se.alpha === 1 ? 1 : SUB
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

/** Adds the sea of fog to the map; returns its undo */
export function showFogSea(map: maplibregl.Map, grid: FogGrid, exaggeration: number): () => void {
  const overlay = new MapboxOverlay({
    interleaved: true,
    getCursor: () => map.getCanvas().style.cursor, // keep the map's own (see lifts.ts)
    layers: [
      new SolidPolygonLayer<SeaCell>({
        id: 'fog-sea',
        data: fogSea(grid, exaggeration),
        _full3d: true,
        getPolygon: (d) => d.polygon,
        getFillColor: (d) => [COLOR[0], COLOR[1], COLOR[2], Math.round(255 * ALPHA * d.alpha)],
        parameters: { depthWriteEnabled: false }, // see-through: what's behind still draws
      }),
    ],
  })
  map.addControl(overlay)
  return () => {
    if (map.getStyle()) map.removeControl(overlay)
  }
}
