// Cross-country centres (data_providers/myswitzerland: SchweizMobil's cross-country routes' starts and OpenStreetMap's
// Langlaufzentren): an indigo dot with a white pine per centre. On hover its name and what's there; a click opens
// its panel (ui/centres/CentrePanel.tsx).

import type * as maplibregl from 'maplibre-gl'
import type { XcCentre } from '../data_providers/myswitzerland/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const CENTRES: Overlay = { id: 'centres', label: 'Cross-country centres', minzoom: 0, opacity: 1 }

export const CENTRE_COLOR = '#4f5bd5' // indigo, as the ski rental's (places.ts)
const SOURCE = 'centres'
const LAYER = 'centres'
const IMAGE = 'centre'
const ATTRIBUTION = 'Centres: MySwitzerland (CC BY-SA), © OpenStreetMap contributors'

type Props = { id: string; name: string; trails: number; routes: number }

export function addCentres(ctx: LayerContext, { onSelect }: { onSelect: (id: string) => void }) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  provideImage(map, IMAGE, centreImage, { pixelRatio: 2 })
  addLayer(map, {
    id: LAYER,
    type: 'symbol',
    source: SOURCE,
    layout: {
      ...HIDDEN,
      'icon-image': IMAGE,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 1, 12, 1.6], // bigger than a stop's
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(ctx, [LAYER], (f) => tooltip(f.properties as Props), { cursor: 'pointer', skip })
  map.on('click', LAYER, (e) => {
    const id = (e.features?.[0]?.properties as Props | undefined)?.id
    if (!id || ctx.busy() || skip(e)) return
    ctx.popup.remove() // a tap shows the tooltip too: only the panel
    onSelect(id)
  })
}

/** The centres as map points */
export function centrePoints(centres: XcCentre[]): GeoJSON.FeatureCollection<GeoJSON.Point, Props> {
  return {
    type: 'FeatureCollection',
    features: centres.map((c) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: c.point },
      properties: { id: c.id, name: c.name, trails: c.trails?.length ?? 0, routes: c.routes?.length ?? 0 },
    })),
  }
}

export function setCentres(map: maplibregl.Map, centres: XcCentre[]) {
  setData(map, SOURCE, centrePoints(centres))
}

export function showCentres(map: maplibregl.Map, visible: boolean) {
  show(map, LAYER, visible)
}

function tooltip({ name, trails, routes }: Partial<Props>): HTMLElement {
  const count = trails ? `${trails} ski trail${trails === 1 ? '' : 's'}` : routes ? `${routes} route${routes === 1 ? '' : 's'}` : ''
  return tip(name ?? 'Cross-country centre', ...[count, 'click for what’s there'].filter(Boolean))
}

/** A white pine on an indigo dot, 28 px for a 14 px icon */
export function centreImage(): ImageData {
  const size = 28
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(14, 14, 13.5, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = CENTRE_COLOR
  c.beginPath()
  c.arc(14, 14, 12, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.moveTo(14, 5.5)
  c.lineTo(19, 12)
  c.lineTo(16.8, 12)
  c.lineTo(20.5, 17.5)
  c.lineTo(15.2, 17.5)
  c.lineTo(15.2, 21.5)
  c.lineTo(12.8, 21.5)
  c.lineTo(12.8, 17.5)
  c.lineTo(7.5, 17.5)
  c.lineTo(11.2, 12)
  c.lineTo(9, 12)
  c.closePath()
  c.fill()
  return c.getImageData(0, 0, size, size)
}
