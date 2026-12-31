// Where the map ends, seen zoomed out: in 3D MapLibre's walls round the terrain's tiles, and the white swisstopo's image tiles have outside what they cover

import type * as maplibregl from 'maplibre-gl'
import { BASE_MAPS, SWISS_BOUNDS } from './basemaps'
import { mixHex } from '../layers/sunLight'
import { addLayer } from '../ui/map/layerOrder'
import type { LonLat } from '../data_providers/swisstopo/geo'

/** m: enough to hide the gaps between tiles of different zooms */
const SKIRT = 1500

/** MapLibre hangs a wall under each terrain tile's edges, to hide the gaps between them, a fifth of a tile deep: 60 km at zoom 7. At the map's
 *  border that's a curtain of the edge's colours, in vertical stripes. To call after each setTerrain, which makes the terrain anew */
export function shortSkirts(map: maplibregl.Map): void {
  const terrain = map.terrain as { getSkirtLength?: (zoom: number) => number } | null
  const auto = terrain?.getSkirtLength?.bind(terrain)
  if (terrain && auto) terrain.getSkirtLength = (zoom) => Math.min(auto(zoom), SKIRT)
}

/** Far enough round the map to cover the whole tiles of what is drawn over it */
const AROUND: LonLat[] = [[-20, 30], [40, 30], [40, 62], [-20, 62], [-20, 30]]

const isImage = (base: string) => !!BASE_MAPS.find((b) => b.id === base)?.tiles

/** All round what is shown of the map; null for a vector base map, which goes on, unless the relief is shaded from the sun.
 *  The images, the shading and the shadows have the tiles touching SWISS_BOUNDS: they end further out the more you zoom out,
 *  each at its own line. So all is cut at the bounds */
export function outside(base: string, shaded: boolean): GeoJSON.Polygon | null {
  if (!isImage(base) && !shaded) return null
  const [w, s, e, n] = SWISS_BOUNDS
  return { type: 'Polygon', coordinates: [AROUND, [[w, s], [w, n], [e, n], [e, s], [w, s]]] }
}

const ID = 'base-edge'
const NOTHING: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

/** The vector base maps' own background: past the border they go on as plain paper */
const PAPER = 'rgb(253, 253, 254)'
/** The page's colour, seen where an image base map ends */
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
export function drawSky(map: maplibregl.Map, colors: Sky | null, base: string): () => void {
  const box = map.getContainer() // shows where the map has nothing
  const behind = () => { box.style.background = colors ? atZoom(pageColor(), colors.horizon, map.getZoom()) : '' }
  const draw = () => {
    const page = pageColor()
    if (colors) {
      const horizon = byZoom(page, colors.horizon)
      map.setSky({ 'sky-color': byZoom(page, colors.sky), 'horizon-color': horizon, 'fog-color': horizon, 'sky-horizon-blend': 0.6 })
    }
    map.setPaintProperty(ID, 'fill-color', !isImage(base) ? PAPER : colors ? byZoom(page, colors.horizon) : page)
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

/** Over all there is past the map's border: its colour is drawSky's */
export function addMapEdge(map: maplibregl.Map): void {
  map.addSource(ID, { type: 'geojson', data: NOTHING })
  addLayer(map, { id: ID, type: 'fill', source: ID, paint: { 'fill-color': pageColor(), 'fill-antialias': false } })
}

export function showMapEdge(map: maplibregl.Map, base: string, shaded: boolean): void {
  void map.getSource<maplibregl.GeoJSONSource>(ID)?.setData(outside(base, shaded) ?? NOTHING)
}
