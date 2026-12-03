// The overlays the visitor can switch on over the base map, in the order of the layers widget, and their
// saved choice. Each overlay is its own file here: map tiles (trails, closures, slopes, wildlife areas, stops) or our own data layers
// (My Hikes, lifts, car sharing, webcams, SAC huts, places, weather). The stages are always on (stages.ts).

import type maplibregl from 'maplibre-gl'
import { BASE_MAPS, RELIEF_TILES, SWISS_BOUNDS } from '../basemap/basemaps'
import type { LayerContext } from './common'
import { CAR_SHARING } from './carSharing'
import { LIFTS } from './lifts'
import { PLACE_OVERLAYS } from './places'
import { MY_HIKES } from './myHikes'
import { SAC_HUTS } from './sacHuts'
import { STOPS } from './stops'
import { TRAIL_OVERLAYS } from './trails'
import { WEATHER } from './weather'
import { WEBCAMS } from './webcams'

// An overlay is either raster map tiles, or (no tiles) one of our own data layers
export type Overlay = {
  id: string
  label: string
  tiles?: string
  minzoom: number
  opacity: number
  attribution?: string // default © swisstopo
}

// Relief is switched in the base map picker, not the overlay list; it's drawn like a tile overlay
const RELIEF: Overlay = { id: 'relief', label: 'Relief', tiles: RELIEF_TILES, minzoom: 0, opacity: 0.5 }

export const OVERLAYS: Overlay[] = [MY_HIKES, RELIEF, ...TRAIL_OVERLAYS, STOPS, LIFTS, CAR_SHARING, WEBCAMS, SAC_HUTS, ...PLACE_OVERLAYS, WEATHER]

/** The tile overlays (relief, the trails group, stops), hidden until chosen, under the base map's labels */
export function addTileOverlays({ map, beforeLabels }: LayerContext) {
  for (const overlay of OVERLAYS) {
    if (!overlay.tiles) continue
    map.addSource(`overlay-${overlay.id}`, {
      type: 'raster',
      tiles: [overlay.tiles],
      tileSize: 256,
      bounds: SWISS_BOUNDS,
      attribution: overlay.attribution ?? '© swisstopo',
    })
    map.addLayer(
      {
        id: `overlay-${overlay.id}`,
        type: 'raster',
        source: `overlay-${overlay.id}`,
        minzoom: overlay.minzoom,
        layout: { visibility: 'none' },
        paint: { 'raster-opacity': overlay.opacity },
      },
      beforeLabels,
    )
  }
}

export function showTileOverlays(map: maplibregl.Map, chosen: string[]) {
  for (const o of OVERLAYS) if (o.tiles) map.setLayoutProperty(`overlay-${o.id}`, 'visibility', chosen.includes(o.id) ? 'visible' : 'none')
}

export type LayerChoice = { base: string; overlays: string[]; terrain: boolean }
export const DEFAULT_LAYERS: LayerChoice = { base: 'light', overlays: ['trails'], terrain: false }

// Remembered per browser (a viewer convenience, so localStorage is enough)
const KEY = 'walter.layers'

/** A layer choice from storage or a link, with unknown base maps and overlays dropped; null if unusable */
export function cleanLayers(raw: Partial<LayerChoice> | null): LayerChoice | null {
  if (!raw || !BASE_MAPS.some((b) => b.id === raw.base) || !Array.isArray(raw.overlays)) return null
  return {
    base: raw.base!,
    overlays: raw.overlays.filter((o) => OVERLAYS.some((x) => x.id === o)),
    terrain: raw.terrain === true,
  }
}

export function loadLayers(): LayerChoice {
  try {
    const saved = cleanLayers(JSON.parse(localStorage.getItem(KEY) ?? 'null') as LayerChoice | null)
    if (saved) return saved
  } catch {
    // storage blocked or corrupt: use the defaults
  }
  return DEFAULT_LAYERS
}

export function saveLayers(choice: LayerChoice): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice))
  } catch {
    // storage blocked: the choice just isn't remembered
  }
}
