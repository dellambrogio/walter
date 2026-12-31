// Where the map ends, seen zoomed out: in 3D MapLibre's walls round the terrain's tiles, and the white swisstopo's image tiles have outside what they cover

import type * as maplibregl from 'maplibre-gl'
import { mixHex } from '../layers/sunLight'
import { addLayer } from '../ui/map/layerOrder'
import { toWgs84, type LonLat } from '../data_providers/swisstopo/geo'

/** m: enough to hide the gaps between tiles of different zooms */
const SKIRT = 1500

/** MapLibre hangs a wall under each terrain tile's edges, to hide the gaps between them, a fifth of a tile deep: 60 km at zoom 7. At the map's
 *  border that's a curtain of the edge's colours, in vertical stripes. To call after each setTerrain, which makes the terrain anew */
export function shortSkirts(map: maplibregl.Map): void {
  const terrain = map.terrain as { getSkirtLength?: (zoom: number) => number } | null
  const auto = terrain?.getSkirtLength?.bind(terrain)
  if (terrain && auto) terrain.getSkirtLength = (zoom) => Math.min(auto(zoom), SKIRT)
}

/** What the image base maps cover, measured on their tiles: a rectangle in LV95 (km: west, south, east, north). South of it there are no tiles */
const COVERED: Record<string, [west: number, south: number, east: number, north: number]> = {
  aerial: [2383, 850, 2989, 1416],
  color: [2317, 850, 3056, 1413],
  'color-winter': [2317, 850, 3056, 1413],
}
const INSET = 3 // km: over the edge's blended pixels too
const AROUND: LonLat[] = [[0, 42], [18, 42], [18, 52], [0, 52], [0, 42]]

/** All round what a base map covers; null for one that has no such edge (the vector ones) */
export function outside(base: string): GeoJSON.Polygon | null {
  const covered = COVERED[base]
  if (!covered) return null
  const [w, s, e, n] = [covered[0] + INSET, covered[1] + INSET, covered[2] - INSET, covered[3] - INSET]
  const corners = [[w, s], [w, n], [e, n], [e, s], [w, s]]
  // Straight in LV95, curved on the map: a point every 1/20 of a side
  const hole = corners.slice(1).flatMap(([x, y], i) => {
    const [x0, y0] = corners[i]
    return Array.from({ length: 20 }, (_, k) => toWgs84([(x0 + ((x - x0) * k) / 20) * 1000, (y0 + ((y - y0) * k) / 20) * 1000]))
  })
  return { type: 'Polygon', coordinates: [AROUND, [...hole, hole[0]]] }
}

const ID = 'base-edge'
const NOTHING: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

/** The page's colour, seen where the map ends */
const pageColor = () => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#f9f9f7'

/** The zooms between which the sky comes in */
const SKY_FROM = 7.5
const SKY_FULL = 9
type Sky = { sky: string; horizon: string }

/** A colour of the sky by zoom. Zoomed out the ground ends well before the horizon, and the sky would be a band of its own at the top: there it's the page's */
export const byZoom = (page: string, color: string): maplibregl.ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], SKY_FROM, page, SKY_FULL, color]
/** The same at one zoom */
export const atZoom = (page: string, color: string, zoom: number) => mixHex(page, color, Math.min(1, Math.max(0, (zoom - SKY_FROM) / (SKY_FULL - SKY_FROM))))

/** The 3D sky (null: flat, none), and all there is past the map's border in the colour of its horizon, so that it comes down to the ground without a gap.
 *  It follows the theme (shared/theme.ts); returns what takes it back */
export function drawSky(map: maplibregl.Map, colors: Sky | null): () => void {
  const box = map.getContainer() // shows where the map has nothing
  const behind = () => { box.style.background = colors ? atZoom(pageColor(), colors.horizon, map.getZoom()) : '' }
  const draw = () => {
    const page = pageColor()
    if (colors) {
      const horizon = byZoom(page, colors.horizon)
      map.setSky({ 'sky-color': byZoom(page, colors.sky), 'horizon-color': horizon, 'fog-color': horizon, 'sky-horizon-blend': 0.6 })
    }
    map.setPaintProperty(ID, 'fill-color', colors ? byZoom(page, colors.horizon) : page)
    behind()
  }
  draw()
  if (colors) map.on('zoom', behind)
  const theme = new MutationObserver(draw)
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  return () => {
    map.off('zoom', behind)
    theme.disconnect()
  }
}

/** Over the white round an image base map: its colour is drawSky's */
export function addMapEdge(map: maplibregl.Map): void {
  map.addSource(ID, { type: 'geojson', data: NOTHING })
  addLayer(map, { id: ID, type: 'fill', source: ID, paint: { 'fill-color': pageColor(), 'fill-antialias': false } })
}

export function showMapEdge(map: maplibregl.Map, base: string): void {
  void map.getSource<maplibregl.GeoJSONSource>(ID)?.setData(outside(base) ?? NOTHING)
}
