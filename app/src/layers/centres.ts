// Cross-country centres (data_providers/myswitzerland: SchweizMobil's cross-country routes' starts and OpenStreetMap's
// Langlaufzentren): a dot with a white skier per centre. On hover its name and what's there; a click opens
// its panel (ui/centres/CentrePanel.tsx).

import type * as maplibregl from 'maplibre-gl'
import type { XcCentre } from '../data_providers/myswitzerland/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'
import { FAMILIES, ICON_RATIO, SIGN_SIZE, signImage, type Glyph } from './signs'

export const CENTRES: Overlay = { id: 'centres', label: 'Cross-country centres', minzoom: 0, opacity: 1 }

export const CENTRE_COLOR = FAMILIES.service
const SOURCE = 'centres'
const LAYER = 'centres'
const IMAGE = 'centre'
const ATTRIBUTION = 'Centres: MySwitzerland (CC BY-SA), © OpenStreetMap contributors'

type Props = { id: string; name: string; trails: number; routes: number }

export function addCentres(ctx: LayerContext, { onSelect }: { onSelect: (id: string) => void }) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  provideImage(map, IMAGE, centreImage, { pixelRatio: ICON_RATIO })
  addLayer(map, {
    id: LAYER,
    type: 'symbol',
    source: SOURCE,
    layout: {
      ...HIDDEN,
      'icon-image': IMAGE,
      'icon-size': SIGN_SIZE.place,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  hoverTooltip(ctx, [LAYER], (f) => tooltip(f.properties as Props), { cursor: 'pointer' })
  map.on('click', LAYER, (e) => {
    const id = (e.features?.[0]?.properties as Props | undefined)?.id
    if (!id || ctx.busy()) return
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

/** A skier striding, with a pole, on the snow */
export const SKIER: Glyph = {
  fill: ['M15 2.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z'],
  line: [
    { d: 'M13.5 8.5 10.5 14l4 2.5-1 4M10.5 14 8.5 17.5 5 20M13.5 9l3.5 3.5', width: 2.2 },
    { d: 'M17 11.5l3 9M2.5 22h18', width: 1.3 },
  ],
}

export const centreImage = (): ImageData => signImage(CENTRE_COLOR, SKIER)
