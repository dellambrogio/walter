// The base maps' layers in a map: which are the vector maps' (the light map's own style, the winter one's), so
// another map drawing the same style (the panorama) can tell the base map from the layers on top, and which of them
// show for a base map. MapView registers its map's list once the vector styles are in.

import type * as maplibregl from 'maplibre-gl'
import { BASE_MAPS } from './basemaps'

/** The base map that is the map's own style */
export const LIGHT = 'light'

/** A vector base map's layer: its id, whether it's a label (symbol), its type and which base map it's part of */
export type BaseLayer = { id: string; label: boolean; type: string; base: string }

const registry = new WeakMap<maplibregl.Map, () => BaseLayer[]>()

export const registerBaseLayers = (map: maplibregl.Map, layers: () => BaseLayer[]) => void registry.set(map, layers)

/** The vector base maps' layers of a map, as its MapView registered them (none before) */
export const baseLayersOf = (map: maplibregl.Map): BaseLayer[] => registry.get(map)?.() ?? []

/** The raster base maps' layers' ids */
export const rasterBaseLayer = (id: string) => `base-${id}`

/** Whether a layer is one of the base maps' (vector or raster) */
export function isBaseLayer(id: string, vector: BaseLayer[]): boolean {
  return BASE_MAPS.some((b) => b.tiles && rasterBaseLayer(b.id) === id) || vector.some((l) => l.id === id)
}

/**
 * Which base maps' layers show for a base map: its own vector map's, or the light map's under a raster one (hidden
 * but for its labels when the raster keeps them, as aerial), and the raster's layer. A vector style that didn't
 * load shows the light map.
 */
export function baseVisibility(baseId: string, vector: BaseLayer[]): Map<string, boolean> {
  const base = BASE_MAPS.find((b) => b.id === baseId) ?? BASE_MAPS.find((b) => b.id === LIGHT)!
  const shown = base.tiles ? null : vector.some((l) => l.base === base.id) ? base.id : LIGHT
  const out = new Map<string, boolean>()
  for (const l of vector) out.set(l.id, l.base === shown || (l.base === LIGHT && l.label && !!base.keepLabels))
  for (const b of BASE_MAPS) if (b.tiles) out.set(rasterBaseLayer(b.id), b.id === base.id)
  return out
}
