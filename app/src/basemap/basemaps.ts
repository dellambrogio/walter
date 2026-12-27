// Base maps: the map always underneath everything (swisstopo light, national, winter, national winter, grey, aerial),
// and the 3D terrain they are draped on. Light and winter are vector maps (the map's own
// style, and a second style drawn in the same map: vectorStyle.ts), the others raster tiles.

// swisstopo WMTS answers 400 for tiles far outside Switzerland: sources stay within this (WGS84)
export const SWISS_BOUNDS: [number, number, number, number] = [5.14, 45.39, 11.48, 48.23]

export const wmts = (layer: string, format: 'jpeg' | 'png') =>
  `https://wmts.geo.admin.ch/1.0.0/${layer}/default/current/3857/{z}/{x}/{y}.${format}`

export type BaseMap = {
  id: string
  label: string
  // Raster base maps are drawn over the (hidden) vector map; without tiles the vector map itself shows: the light
  // one, or the swisstopo vector style given here
  tiles?: string
  style?: string
  maxzoom?: number
  keepLabels?: boolean // show the vector map's place names on top (aerial)
  preview: string // one tile (Reichenbach im Kandertal) for the base map's icon in the layers widget
}

const preview = (layer: string, format: 'jpeg' | 'png' = 'jpeg') =>
  wmts(layer, format).replace('{z}/{x}/{y}', '13/4271/2893')

export const BASE_MAPS: BaseMap[] = [
  // The light vector map has no raster tile: its icon is the grey map, lightened in CSS
  { id: 'light', label: 'Light', preview: preview('ch.swisstopo.pixelkarte-grau') },
  {
    id: 'color',
    label: 'National',
    tiles: wmts('ch.swisstopo.pixelkarte-farbe', 'jpeg'),
    maxzoom: 19,
    preview: preview('ch.swisstopo.pixelkarte-farbe'),
  },
  {
    id: 'winter',
    label: 'Winter',
    style: 'https://vectortiles.geo.admin.ch/styles/ch.swisstopo.basemap-winter.vt/style.json',
    // It has no raster tile: its icon is the national winter map, lightened in CSS
    preview: preview('ch.swisstopo.pixelkarte-farbe-winter'),
  },
  {
    id: 'color-winter',
    label: 'National winter',
    tiles: wmts('ch.swisstopo.pixelkarte-farbe-winter', 'jpeg'),
    maxzoom: 19,
    preview: preview('ch.swisstopo.pixelkarte-farbe-winter'),
  },
  {
    id: 'grey',
    label: 'Grey',
    tiles: wmts('ch.swisstopo.pixelkarte-grau', 'jpeg'),
    maxzoom: 19,
    preview: preview('ch.swisstopo.pixelkarte-grau'),
  },
  {
    id: 'aerial',
    label: 'Aerial',
    tiles: wmts('ch.swisstopo.swissimage', 'jpeg'),
    maxzoom: 20,
    keepLabels: true,
    preview: preview('ch.swisstopo.swissimage'),
  },
]

// The base maps in the Layers drawer, by season: three that suit it, the one it starts with first, then the others
// under "More maps"
const SUMMER_MAPS = ['aerial', 'light', 'color', 'winter', 'color-winter', 'grey']
const WINTER_MAPS = ['winter', 'aerial', 'color-winter', 'light', 'color', 'grey']
const MAIN_MAPS = 3

/** The base maps in the drawer's order for an activity starting with `start` (its baseMap): the main ones, and those under
 *  "More maps" */
export function orderedBaseMaps(start: string | undefined): { main: BaseMap[]; more: BaseMap[] } {
  const ids = start === 'winter' || start === 'color-winter' ? WINTER_MAPS : SUMMER_MAPS
  const maps = ids.map((id) => BASE_MAPS.find((b) => b.id === id)!)
  return { main: maps.slice(0, MAIN_MAPS), more: maps.slice(MAIN_MAPS) }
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

