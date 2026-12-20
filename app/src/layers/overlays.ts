// The overlays the visitor can switch on over the base map, in the order of the layers widget, and their
// saved choice. Each overlay is its own file here: map tiles (trails, closures, slopes, wildlife areas, guardian dogs, parks,
// forest, tree types, vegetation height; cycling, mountain bike and skating routes) or our own data layers (My Hikes, stops, lifts, car sharing, webcams, SAC
// huts, places, weather, rain & snow, fog, snow depth, wind, avalanches; ski trails and sledge runs). The stages are always on (stages.ts).

import type * as maplibregl from 'maplibre-gl'
import { BASE_MAPS, CANTONS, CANTONS_TILES, RELIEF_TILES, SWISS_BOUNDS } from '../basemap/basemaps'
import type { LayerContext } from './common'
import { AVALANCHES } from './avalanches'
import { CAR_SHARING } from './carSharing'
import { FOG } from './fog'
import { LIFTS } from './lifts'
import { PLACE_OVERLAYS } from './places'
import { MY_HIKES } from './myHikes'
import { SAC_HUTS } from './sacHuts'
import { SNOW } from './snow'
import { SPORT_OVERLAYS } from './sports'
import { STOPS } from './stops'
import { TRAIL_OVERLAYS } from './trails'
import { WEATHER } from './weather'
import { WEBCAMS } from './webcams'
import { WIND } from './wind'
import { CLOUDS } from './clouds'
import { CENTRES } from './centres'
import { BUILDINGS } from './buildings'
import { addLayer } from '../ui/map/layerOrder'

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
// The canton borders too, in the base map's section of every preset (not a capability: no preset turns them off)
export const CANTON_BORDERS: Overlay = { id: CANTONS, label: 'Canton borders', tiles: CANTONS_TILES, minzoom: 0, opacity: 0.8 }

export const OVERLAYS: Overlay[] = [MY_HIKES, RELIEF, CANTON_BORDERS, BUILDINGS, ...TRAIL_OVERLAYS, ...SPORT_OVERLAYS, STOPS, LIFTS, CAR_SHARING, WEBCAMS, SAC_HUTS, ...PLACE_OVERLAYS, WEATHER, CLOUDS, FOG, SNOW, WIND, AVALANCHES, CENTRES]

/** The tile overlays (relief, the trails group, the other sports), hidden until chosen, under the base map's labels */
export function addTileOverlays({ map }: LayerContext) {
  for (const overlay of OVERLAYS) {
    if (!overlay.tiles) continue
    map.addSource(`overlay-${overlay.id}`, {
      type: 'raster',
      tiles: [overlay.tiles],
      tileSize: 256,
      bounds: SWISS_BOUNDS,
      attribution: overlay.attribution ?? '© swisstopo',
    })
    addLayer(map, {
      id: `overlay-${overlay.id}`,
      type: 'raster',
      source: `overlay-${overlay.id}`,
      minzoom: overlay.minzoom,
      layout: { visibility: 'none' },
      paint: { 'raster-opacity': overlay.opacity },
    })
  }
}

export function showTileOverlays(map: maplibregl.Map, chosen: string[]) {
  for (const o of OVERLAYS) if (o.tiles) map.setLayoutProperty(`overlay-${o.id}`, 'visibility', chosen.includes(o.id) ? 'visible' : 'none')
}

export type LayerChoice = { base: string; overlays: string[]; terrain: boolean }
export const DEFAULT_LAYERS: LayerChoice = { base: 'light', overlays: ['trails'], terrain: false }

// Remembered per browser (a viewer convenience, so localStorage is enough), one choice per preset (ui/presets): summer's
// under the key used before there were presets
const key = (preset: string) => (preset === 'summer' ? 'walter.layers' : `walter.layers.${preset}`)

/** A layer choice from storage or a link, with unknown base maps and overlays dropped; null if unusable */
export function cleanLayers(raw: Partial<LayerChoice> | null): LayerChoice | null {
  if (!raw || !BASE_MAPS.some((b) => b.id === raw.base) || !Array.isArray(raw.overlays)) return null
  return {
    base: raw.base!,
    overlays: raw.overlays.filter((o) => OVERLAYS.some((x) => x.id === o)),
    terrain: raw.terrain === true,
  }
}

/** The preset's saved choice; null when there is none */
export function loadLayers(preset: string): LayerChoice | null {
  try {
    return cleanLayers(JSON.parse(localStorage.getItem(key(preset)) ?? 'null') as LayerChoice | null)
  } catch {
    return null // storage blocked or corrupt
  }
}

export function saveLayers(preset: string, choice: LayerChoice): void {
  try {
    localStorage.setItem(key(preset), JSON.stringify(choice))
  } catch {
    // storage blocked: the choice just isn't remembered
  }
}

/** Every preset's saved choice forgotten (Reset layers in Settings): each starts again from its defaults */
export function clearLayers(): void {
  try {
    for (const k of Object.keys(localStorage)) if (k === 'walter.layers' || k.startsWith('walter.layers.')) localStorage.removeItem(k)
  } catch {
    // storage blocked: nothing was kept
  }
}

/** The preset's saved choice forgotten (a custom preset deleted) */
export function removeLayers(preset: string): void {
  try {
    localStorage.removeItem(key(preset))
  } catch {
    // storage blocked: nothing was kept
  }
}
