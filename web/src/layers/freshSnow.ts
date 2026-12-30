// Fresh snow: what fell in the 24 hours to 07:00 at MeteoSwiss's stations (data_providers/meteoswiss/freshSnow.ts). A
// badge per station with the cm on it ("+27"), in the snow depth's colours (the same colour, the same cm); square where
// the snow depth's dots are round, so the two are told apart. Stations without fresh snow small and grey. With the snow
// depth on too, the badges stand above its dots, as they share their stations.

import type * as maplibregl from 'maplibre-gl'
import { snowWhen, type SnowCollection, type SnowProperties } from '../data_providers/meteoswiss/api'
import { EMPTY, HIDDEN, INK, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { SNOW_CLASSES } from './snow'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const FRESH_SNOW: Overlay = { id: 'freshsnow', label: 'Fresh snow', minzoom: 0, opacity: 1 }

const ID = 'fresh-snow'
const ATTRIBUTION = 'Fresh snow: MeteoSwiss, SLF'
const ABOVE_DOT_PX = 21 // clear of a snow depth dot

const depth: maplibregl.ExpressionSpecification = ['get', 'depth_cm']
const image = (i: number) => `fresh-snow-${i}`

export function addFreshSnow(ctx: LayerContext) {
  const { map } = ctx
  SNOW_CLASSES.forEach(([, color], i) => provideImage(map, image(i), () => (i === 0 ? badgeImage(color, 7, 7) : badgeImage(color, 27, 18)), { pixelRatio: 2 }))
  map.addSource(ID, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  addLayer(map, {
    id: ID,
    type: 'symbol',
    source: ID,
    layout: {
      ...HIDDEN,
      'icon-image': ['step', depth, image(0), ...SNOW_CLASSES.slice(1).flatMap(([from], i) => [from, image(i + 1)])] as maplibregl.ExpressionSpecification,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 0.9, 11, 1.1],
      'text-field': ['case', ['>', depth, 0], ['concat', '+', ['to-string', depth]], ''],
      'text-font': ['Frutiger Neue Condensed Bold'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 7, 13, 11, 14], // as the snow depth's
      // every badge is drawn, the most snow on top; the weather symbols and the labels give way
      'icon-allow-overlap': true,
      'text-allow-overlap': true,
      'symbol-sort-key': depth,
    },
    paint: { 'text-color': ['step', depth, INK, 30, '#ffffff'], 'icon-translate-anchor': 'viewport', 'text-translate-anchor': 'viewport' },
  })
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(ctx, [ID], (f) => tooltip(f.properties as SnowProperties), { skip })
}

export function setFreshSnow(map: maplibregl.Map, snow: SnowCollection) {
  setData(map, ID, snow)
}

/** aboveDots: the snow depth's dots are on, at the same stations */
export function showFreshSnow(map: maplibregl.Map, visible: boolean, aboveDots: boolean) {
  const by: [number, number] = [0, aboveDots ? -ABOVE_DOT_PX : 0]
  map.setPaintProperty(ID, 'icon-translate', by)
  map.setPaintProperty(ID, 'text-translate', by)
  show(map, ID, visible)
}

/** A rounded badge of a colour with a white edge, w × h px (drawn at twice the size) */
function badgeImage(color: string, w: number, h: number): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = (w + 4) * 2
  canvas.height = (h + 4) * 2
  const c = canvas.getContext('2d')!
  const box = (margin: number, radius: number, fill: string) => {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(margin, margin, canvas.width - 2 * margin, canvas.height - 2 * margin, radius)
    c.fill()
  }
  box(1, 8, '#ffffff')
  box(4, 5, color)
  return c.getImageData(0, 0, canvas.width, canvas.height)
}

function tooltip(p: SnowProperties): HTMLElement {
  const height = p.height_m != null ? ` · ${p.height_m.toLocaleString('de-CH')} m` : ''
  return tip(`${p.name}${height}`, p.depth_cm > 0 ? `${p.depth_cm} cm of fresh snow in 24 hours` : 'No fresh snow in 24 hours', snowWhen(p))
}
