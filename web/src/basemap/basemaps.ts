// Base maps: the map always underneath everything (swisstopo light, national, winter, national winter, aerial),
// and the 3D terrain they are draped on. Light and winter are vector maps (the map's own
// style, and a second style drawn in the same map: vectorStyle.ts), the others raster tiles.

import AERIAL_PREVIEW from './previews/aerial.webp'
import COLOR_WINTER_PREVIEW from './previews/color-winter.webp'
import COLOR_PREVIEW from './previews/color.webp'
import LIGHT_PREVIEW from './previews/light.webp'
import WINTER_PREVIEW from './previews/winter.webp'

// swisstopo WMTS answers 400 for tiles far outside Switzerland: sources stay within this (WGS84)
export const SWISS_BOUNDS: [number, number, number, number] = [5.14, 45.39, 11.48, 48.23]

export const wmts = (layer: string, format: 'jpeg' | 'png') =>
  `https://wmts.geo.admin.ch/1.0.0/${layer}/default/current/3857/{z}/{x}/{y}.${format}`

/** The light vector map: the map's own style */
export const LIGHT_STYLE = 'https://vectortiles.geo.admin.ch/styles/ch.swisstopo.lightbasemap.vt/style.json'

export type BaseMap = {
  id: string
  label: string
  // Raster base maps are drawn over the (hidden) vector map; without tiles the vector map itself shows: the light
  // one, or the swisstopo vector style given here
  tiles?: string
  style?: string
  maxzoom?: number
  keepLabels?: boolean // show the vector map's place names on top (aerial)
  preview: string // its picture in Layers: for all of them Lungern with its lake (8.1625, 46.789, zoom 11.5; © swisstopo), so that only the look differs
}

// In the Layers drawer's order, the same in every activity, named after swisstopo's
export const BASE_MAPS: BaseMap[] = [
  {
    id: 'aerial',
    label: 'Imagery Base Map',
    tiles: wmts('ch.swisstopo.swissimage', 'jpeg'),
    maxzoom: 20,
    keepLabels: true,
    preview: AERIAL_PREVIEW,
  },
  { id: 'light', label: 'Light Base Map', preview: LIGHT_PREVIEW },
  {
    id: 'winter',
    label: 'Winter Base Map',
    style: 'https://vectortiles.geo.admin.ch/styles/ch.swisstopo.basemap-winter.vt/style.json',
    preview: WINTER_PREVIEW,
  },
  {
    id: 'color',
    label: 'National Map',
    tiles: wmts('ch.swisstopo.pixelkarte-farbe', 'jpeg'),
    maxzoom: 19,
    preview: COLOR_PREVIEW,
  },
  {
    id: 'color-winter',
    label: 'National Map Winter',
    tiles: wmts('ch.swisstopo.pixelkarte-farbe-winter', 'jpeg'),
    maxzoom: 19,
    preview: COLOR_WINTER_PREVIEW,
  },
]

// Base maps removed since: a link or a saved choice naming one opens the nearest
const REMOVED: Record<string, string> = { grey: 'color' }

/** The base map an id from a link or from storage stands for; undefined when unknown */
export function knownBaseMap(id: unknown): string | undefined {
  const now = typeof id === 'string' ? (REMOVED[id] ?? id) : undefined
  return BASE_MAPS.find((b) => b.id === now)?.id
}

// The cantons' borders (swissBOUNDARIES3D, lilac lines): beside the base maps too, in every activity
export const CANTONS = 'cantons'
export const CANTONS_TILES = wmts('ch.swisstopo.swissboundaries3d-kanton-flaeche.fill', 'png')
export const CANTONS_PREVIEW = CANTONS_TILES.replace('{z}/{x}/{y}', '8/133/90')

// 3D terrain: AWS Open Data terrain tiles (Mapzen terrarium encoding, ~30 m in Switzerland)
export const TERRAIN = {
  tiles: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  maxzoom: 12,
  attribution: 'Terrain © Mapzen, AWS Open Data',
  exaggeration: 1.2, // a little more relief reads better at hiking scales
  pitch: 45, // tilt when switching 3D on: Häberling's 45° on average (cartography skill, symbols-3d.md)
}

