// The other sports, each the overlay of its own mode (ui/modes): SchweizMobil's cycling, mountain bike and skating
// routes as federal map tiles (geo.admin.ch, like the hiking trails), and the cross-country ski trails and sledge
// runs from OpenStreetMap as lines of our own (SchweizMobil's aren't open data), with their name and grading on hover.

import type maplibregl from 'maplibre-gl'
import { wmts } from '../basemap/basemaps'
import type { SportCollection, SportKind } from '../data_providers/openstreetmap/api'
import { EMPTY, HIDDEN, ROUND, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'

const ASTRA = '© FEDRO / SchweizMobil'

export const CYCLING: Overlay = { id: 'cycling', label: 'Cycling routes', tiles: wmts('ch.astra.veloland', 'png'), minzoom: 7, opacity: 0.9, attribution: ASTRA }
export const MTB: Overlay = { id: 'mtb', label: 'Mountain bike routes', tiles: wmts('ch.astra.mountainbikeland', 'png'), minzoom: 7, opacity: 0.9, attribution: ASTRA }
export const SKATING: Overlay = { id: 'skating', label: 'Skating routes', tiles: wmts('ch.astra.skatingland', 'png'), minzoom: 7, opacity: 0.9, attribution: ASTRA }

export type SportLine = { id: SportKind; label: string; color: string; dashed?: boolean; minzoom: number }

// Their own colours, apart from the stages' levels: ski trails blue, sledge runs brown (as on piste maps)
export const SPORT_LINES: SportLine[] = [
  { id: 'xcski', label: 'Cross-country ski trails', color: '#1565c0', minzoom: 8 },
  { id: 'sledging', label: 'Sledge runs', color: '#8d4a1c', dashed: true, minzoom: 8 },
]
const LINE_OVERLAYS: Overlay[] = SPORT_LINES.map((s) => ({ id: s.id, label: s.label, minzoom: s.minzoom, opacity: 1 }))

/** The sports' overlays, in the dock's order */
export const SPORT_OVERLAYS: Overlay[] = [CYCLING, MTB, SKATING, ...LINE_OVERLAYS]

const ATTRIBUTION = '© OpenStreetMap contributors'
const layerId = (kind: SportKind) => `sport-${kind}`

export function addSports(ctx: LayerContext) {
  const { map } = ctx
  for (const sport of SPORT_LINES) {
    const id = layerId(sport.id)
    map.addSource(id, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
    addLayer(map, {
      id: `${id}-casing`,
      type: 'line',
      source: id,
      minzoom: sport.minzoom,
      layout: { ...HIDDEN, ...ROUND },
      paint: { 'line-color': '#ffffff', 'line-opacity': 0.85, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 14, 6] },
    })
    addLayer(map, {
      id,
      type: 'line',
      source: id,
      minzoom: sport.minzoom,
      layout: { ...HIDDEN, ...(sport.dashed ? {} : ROUND) },
      paint: {
        'line-color': sport.color,
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.2, 14, 3.5],
        ...(sport.dashed ? { 'line-dasharray': [2, 1] } : {}),
      },
    })
    const skip = (e: maplibregl.MapLayerMouseEvent) => ctx.busy() || !!stageAt(map, e.point)
    hoverTooltip(ctx, [id], (f) => tooltip(sport, f.properties as { name?: string; detail?: string }), { skip })
  }
}

export function setSports(map: maplibregl.Map, kind: SportKind, ways: SportCollection) {
  setData(map, layerId(kind), ways)
}

export function showSports(map: maplibregl.Map, kind: SportKind, visible: boolean) {
  show(map, `${layerId(kind)}-casing`, visible)
  show(map, layerId(kind), visible)
}

/** Its name (a ski trail's is often the road's it runs on), what it is and its grading */
function tooltip(sport: SportLine, { name, detail }: { name?: string; detail?: string }): HTMLElement {
  const what = sport.label.replace(/s$/, '') // "Sledge run"
  const lines = [name ? what : null, detail ?? null].filter((l): l is string => !!l)
  return tip(name ?? what, ...lines)
}
