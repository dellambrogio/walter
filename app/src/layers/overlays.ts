// Overlays drawn on the base map: swisstopo trails, stops (Federal Office of Transport), and our own data
// layers (planned and my hikes, lifts, weather); plus the visitor's choice of base map and overlays

import { BASE_MAPS, RELIEF_TILES, wmts } from '../basemap/basemaps'

// An overlay is either swisstopo raster tiles, or (no tiles) one of our own data layers, e.g. my hikes
export type Overlay = {
  id: string
  label: string
  tiles?: string
  minzoom: number
  opacity: number
  attribution?: string // default © swisstopo
}

export const OVERLAYS: Overlay[] = [
  // Our own hikes first, side by side at the top of the layers widget
  { id: 'planned', label: 'Planned hikes', minzoom: 0, opacity: 1 },
  { id: 'hikes', label: 'My hikes', minzoom: 0, opacity: 1 },
  // Relief is switched in the base map picker, not the overlay list
  {
    id: 'relief',
    label: 'Relief',
    tiles: RELIEF_TILES,
    minzoom: 0,
    opacity: 0.5,
  },
  {
    id: 'trails',
    label: 'Hiking trails',
    tiles: wmts('ch.swisstopo.swisstlm3d-wanderwege', 'png'),
    minzoom: 11,
    opacity: 0.7,
  },
  {
    id: 'stops',
    label: 'ÖV stops',
    tiles: wmts('ch.bav.haltestellen-oev', 'png'),
    minzoom: 11,
    opacity: 1,
    attribution: '© FOT (BAV)',
  },
  { id: 'lifts', label: 'Lifts', minzoom: 0, opacity: 1 },
  { id: 'weather', label: 'Weather', minzoom: 0, opacity: 1, attribution: 'Weather: MeteoSwiss' },
]

export type LayerChoice = { base: string; overlays: string[]; terrain: boolean }
export const DEFAULT_LAYERS: LayerChoice = { base: 'light', overlays: ['trails'], terrain: false }

// Remembered per browser (a viewer convenience, so localStorage is enough)
const KEY = 'walter.layers'

export function loadLayers(): LayerChoice {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as LayerChoice | null
    if (saved && BASE_MAPS.some((b) => b.id === saved.base) && Array.isArray(saved.overlays)) {
      return {
        base: saved.base,
        overlays: saved.overlays.filter((o) => OVERLAYS.some((x) => x.id === o)),
        terrain: saved.terrain === true,
      }
    }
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
