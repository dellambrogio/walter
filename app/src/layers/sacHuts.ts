// SAC huts (OpenStreetMap): a brown dot with a white hut per hut or bivouac, under the stages. On hover its
// name, height, beds and section; a click opens its website (or its booking page) in a new tab.

import type * as maplibregl from 'maplibre-gl'
import type { HutCollection, HutProperties } from '../data_providers/openstreetmap/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const SAC_HUTS: Overlay = { id: 'huts', label: 'SAC huts', minzoom: 0, opacity: 1 }

export const HUT_COLOR = '#9a4e22' // the brown of the dock icon
const SOURCE = 'huts'
const LAYER = 'huts'
const IMAGE = 'hut'
const ATTRIBUTION = '© OpenStreetMap contributors'

export function addSacHuts(ctx: LayerContext) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  provideImage(map, IMAGE, hutImage, { pixelRatio: 2 })
  addLayer(map, {
    id: LAYER,
    type: 'symbol',
    source: SOURCE,
    layout: {
      ...HIDDEN,
      'icon-image': IMAGE,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 0.9, 12, 1.3],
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

/** A white hut (steep roof, door) on a brown dot, 28 px for a 14 px icon */
export function hutImage(): ImageData {
  const size = 28
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(14, 14, 13.5, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = HUT_COLOR
  c.beginPath()
  c.arc(14, 14, 12, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.moveTo(14, 6.5)
  c.lineTo(21.5, 13.5)
  c.lineTo(19.5, 13.5)
  c.lineTo(19.5, 20.5)
  c.lineTo(8.5, 20.5)
  c.lineTo(8.5, 13.5)
  c.lineTo(6.5, 13.5)
  c.closePath()
  c.fill()
  c.fillStyle = HUT_COLOR
  c.fillRect(12.5, 15.5, 3, 5)
  return c.getImageData(0, 0, size, size)
}
