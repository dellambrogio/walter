// The light of an hour of the hiking day (picked in Conditions): the relief shaded from where the sun
// is, and the map tinted warm at sunrise and sunset, blue at dusk, dark at night. The tint is a wash over the map's
// canvas (MapView.tsx, .sun-tint); the shading a hillshade layer from its own copy of the terrain.

import type * as maplibregl from 'maplibre-gl'
import { SWISS_BOUNDS, TERRAIN } from '../basemap/basemaps'
import { addLayer } from '../ui/map/layerOrder'
import type { LayerContext } from './common'

const ID = 'sun-shade'

/** The 3D sky by day: a light grey-blue, close to the horizon's haze */
export const DAY_SKY = '#d8e1ea'
export const DAY_HORIZON = '#e6eef4'

/** Where the sun is: azimuth clockwise from north, altitude above the horizon, both in degrees */
export type Sun = { azimuth: number; altitude: number }

export function addSunLight({ map }: LayerContext) {
  // A source of its own: MapLibre draws a hillshade from the 3D terrain's source poorly
  map.addSource(ID, { type: 'raster-dem', tiles: [TERRAIN.tiles], tileSize: 256, encoding: 'terrarium', maxzoom: TERRAIN.maxzoom, bounds: SWISS_BOUNDS })
  addLayer(map, { id: ID, type: 'hillshade', source: ID, layout: { visibility: 'none' }, paint: { 'hillshade-illumination-anchor': 'map' } })
}

// The sun's altitude → the wash's colour (multiplied over the map) and strength, and the 3D sky; in between, mixed
const KEYS: { at: number; tint: string; strength: number; sky: string; horizon: string }[] = [
  { at: -90, tint: '#14203c', strength: 0.62, sky: '#050a18', horizon: '#141c34' },
  { at: -12, tint: '#14203c', strength: 0.62, sky: '#050a18', horizon: '#141c34' }, // night
  { at: -6, tint: '#3c3f78', strength: 0.45, sky: '#1b2350', horizon: '#5a4a78' }, // dusk
  { at: -1, tint: '#c8643c', strength: 0.32, sky: '#4a5a9a', horizon: '#f08a50' }, // the sun on the horizon
  { at: 3, tint: '#f0a050', strength: 0.22, sky: '#7aa0d8', horizon: '#f6c08a' },
  { at: 12, tint: '#ffd9a0', strength: 0.08, sky: '#bccfe2', horizon: '#eee6d8' }, // on the way to the day's neutral sky
  // day, as without a time: a neutral sky, close to the haze, that doesn't draw the eye (Häberling, symbols-3d.md)
  { at: 25, tint: '#ffffff', strength: 0, sky: DAY_SKY, horizon: DAY_HORIZON },
  { at: 90, tint: '#ffffff', strength: 0, sky: DAY_SKY, horizon: DAY_HORIZON },
]

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mixHex = (a: string, b: string, t: number) =>
  `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`

/** The light at a sun altitude: the wash over the map and the 3D sky */
export function lightAt(altitude: number) {
  const i = Math.max(1, KEYS.findIndex((k) => k.at >= altitude))
  const a = KEYS[i - 1]
  const b = KEYS[i]
  const t = Math.min(1, Math.max(0, (altitude - a.at) / (b.at - a.at)))
  return {
    tint: mixHex(a.tint, b.tint, t),
    strength: a.strength + (b.strength - a.strength) * t,
    sky: mixHex(a.sky, b.sky, t),
    horizon: mixHex(a.horizon, b.horizon, t),
  }
}

/** Shades the relief from the sun (none: hidden); fades out as the sun sets, strongest when it's low */
export function setSunShade(map: maplibregl.Map, sun: Sun | null) {
  const up = sun ? Math.min(1, Math.max(0, (sun.altitude + 1) / 4)) : 0 // 0 below the horizon, 1 a few degrees above
  map.setLayoutProperty(ID, 'visibility', sun && up > 0 ? 'visible' : 'none')
  if (!sun || up === 0) return
  map.setPaintProperty(ID, 'hillshade-illumination-direction', sun.azimuth)
  map.setPaintProperty(ID, 'hillshade-illumination-altitude', Math.max(sun.altitude, 3))
  map.setPaintProperty(ID, 'hillshade-exaggeration', up * (sun.altitude < 20 ? 0.7 : 0.45))
  map.setPaintProperty(ID, 'hillshade-shadow-color', sun.altitude < 12 ? '#2a1e3c' : '#1d2a40')
  map.setPaintProperty(ID, 'hillshade-highlight-color', sun.altitude < 12 ? 'rgba(255,200,130,0.5)' : 'rgba(255,250,235,0.35)')
  map.setPaintProperty(ID, 'hillshade-accent-color', 'rgba(0,0,0,0)')
}
