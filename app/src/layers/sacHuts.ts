// SAC huts (OpenStreetMap): a brown dot with a white hut per hut or bivouac, under the stages. On hover its
// name, height, beds and section; a click opens its website (or its booking page) in a new tab.

import type * as maplibregl from 'maplibre-gl'
import type { HutCollection, HutProperties } from '../data_providers/openstreetmap/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'
import { ICON_RATIO } from './places'

export const SAC_HUTS: Overlay = { id: 'huts', label: 'SAC huts', minzoom: 0, opacity: 1 }

export const HUT_COLOR = '#9a4e22' // the brown of the dock icon
const SOURCE = 'huts'
const LAYER = 'huts'
const IMAGE = 'hut'
const ATTRIBUTION = '© OpenStreetMap contributors'

export function addSacHuts(ctx: LayerContext) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  provideImage(map, IMAGE, hutImage, { pixelRatio: ICON_RATIO })
  addLayer(map, {
    id: LAYER,
    type: 'symbol',
    source: SOURCE,
    layout: {
      ...HIDDEN,
      'icon-image': IMAGE,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 0.9, 12, 1.3, 16, 1.8],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(ctx, [LAYER], (f) => tooltip(f.properties as HutProperties), { cursor: 'pointer', skip })
  map.on('click', LAYER, (e) => {
    const hut = e.features?.[0]?.properties as HutProperties | undefined
    const link = hut && (hut.url || hut.booking)
    if (link && !ctx.busy() && !skip(e)) window.open(link, '_blank', 'noopener')
  })
}

export function setSacHuts(map: maplibregl.Map, huts: HutCollection) {
  setData(map, SOURCE, huts)
}

export function showSacHuts(map: maplibregl.Map, visible: boolean) {
  show(map, LAYER, visible)
}

/** MapLibre hands the properties back with nulls dropped, so they are read loosely */
function tooltip({ name, kind, height_m, beds, section, url, booking }: Partial<HutProperties>): HTMLElement {
  const facts = [kind === 'bivouac' ? 'SAC bivouac' : 'SAC hut', height_m != null && `${height_m} m`, beds != null && `${beds} beds`]
  const lines = [facts.filter(Boolean).join(', ')]
  if (section) lines.push(section)
  if (url || booking) lines.push(url ? 'click for its website' : 'click to book')
  return tip(name ?? 'SAC hut', ...lines)
}

/** A white hut (steep roof, door) in front of a white peak, on a brown dot: the SAC's huts are up in the mountains
 *  (the plain house is the other mountain huts', layers/places.ts). 56 px for a 14 px icon */
export function hutImage(): ImageData {
  const size = 14 * ICON_RATIO
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.scale(ICON_RATIO / 2, ICON_RATIO / 2) // drawn in a 28 px square
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(14, 14, 13.5, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = HUT_COLOR
  c.beginPath()
  c.arc(14, 14, 12, 0, Math.PI * 2)
  c.fill()
  // the peak, behind
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.moveTo(4.5, 19)
  c.lineTo(12, 5.5)
  c.lineTo(15.5, 11)
  c.lineTo(17.5, 8.5)
  c.lineTo(23.5, 19)
  c.closePath()
  c.fill()
  // the hut, in front, set off from the peak by a brown outline
  const hut = new Path2D('M15 12.5 20.5 17.5H19V22H11V17.5H9.5z')
  c.strokeStyle = HUT_COLOR
  c.lineWidth = 2
  c.lineJoin = 'round'
  c.stroke(hut)
  c.fill(hut)
  c.fillStyle = HUT_COLOR
  c.fillRect(14, 18.5, 2, 3.5)
  return c.getImageData(0, 0, size, size)
}
