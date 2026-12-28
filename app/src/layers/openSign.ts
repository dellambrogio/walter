// The sign of the webcam, place or centre open in its panel, drawn again over the others: it stays at every zoom, and the
// signs around it give way to it (declutter.ts).

import type * as maplibregl from 'maplibre-gl'
import { EMPTY, setData, type LayerContext } from './common'
import { addLayer } from '../ui/map/layerOrder'
import { SIGN_SIZE } from './signs'

const ID = 'open-sign'

/** Where it is, and its own layer: the sign shows only while that one does */
export type OpenSign = { lon: number; lat: number; image: string; hut?: boolean }

export function addOpenSign({ map }: LayerContext) {
  map.addSource(ID, { type: 'geojson', data: EMPTY })
  addLayer(map, {
    id: ID,
    type: 'symbol',
    source: ID,
    layout: { 'icon-image': ['get', 'image'], 'icon-size': SIGN_SIZE.place, 'icon-allow-overlap': true },
  })
}

export function setOpenSign(map: maplibregl.Map, sign: OpenSign | null) {
  if (!map.getLayer(ID)) return
  if (sign) map.setLayoutProperty(ID, 'icon-size', sign.hut ? SIGN_SIZE.hut : SIGN_SIZE.place)
  setData(map, ID, {
    type: 'FeatureCollection',
    features: sign ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: [sign.lon, sign.lat] }, properties: { image: sign.image } }] : [],
  })
}
