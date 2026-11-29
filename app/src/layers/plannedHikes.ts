// My planned hikes (kept in this browser): magenta dashed lines; click one to open it. While a hike is
// drawn: its line on top of everything, and the walks from the nearest stops to its ends.

import maplibregl from 'maplibre-gl'
import { formatHours } from '../ui/format'
import type { LonLat, TrailRoute } from '../data_providers/swisstopo/api'
import type { PlannedCollection } from '../storage/plannedHikes'
import { EMPTY, HIDDEN, ROUND, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { STAGES_BOTTOM, stageAt } from './stages'

export const PLANNED_HIKES: Overlay = { id: 'planned', label: 'Planned hikes', minzoom: 0, opacity: 1 }
export const PLANNED_COLOR = '#a8329b' // magenta: apart from the level hues

const SOURCE = 'planned-hikes'
const LAYERS = ['planned-hikes-casing', 'planned-hikes', 'planned-hikes-hit']
const HIT = 'planned-hikes-hit'
const DRAFT = 'draft'
const STOP_WALKS = 'stop-walks'

/** A stop near the drawn hike, with a straight line to where the hike starts or ends */
export type StopWalk = { name: string; stop: LonLat; trail: LonLat }

export function addPlannedHikes(ctx: LayerContext, events: { onOpen: (id: number) => void; onAddWaypoint: (point: LonLat) => void }) {
  const { map, popup, planning } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, promoteId: 'id' })
  const line = { type: 'line' as const, source: SOURCE, layout: { ...HIDDEN, ...ROUND } }
  const layers: maplibregl.AddLayerObject[] = [
    { ...line, id: 'planned-hikes-casing', paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-opacity': 0.9 } },
    { ...line, id: 'planned-hikes', paint: { 'line-color': PLANNED_COLOR, 'line-width': 3.5, 'line-dasharray': [2, 1] } },
    { ...line, id: HIT, paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 12 } },
  ]
  layers.forEach((layer) => map.addLayer(layer, STAGES_BOTTOM))
  // The hike being drawn and its stop walks: on top of everything
  map.addSource(STOP_WALKS, { type: 'geojson', data: EMPTY })
  map.addLayer({
    id: STOP_WALKS,
    type: 'line',
    source: STOP_WALKS,
    layout: ROUND,
    paint: { 'line-color': PLANNED_COLOR, 'line-width': 2, 'line-dasharray': [1, 2] },
  })
  map.addSource(DRAFT, { type: 'geojson', data: EMPTY })
  map.addLayer({ id: 'draft-casing', type: 'line', source: DRAFT, layout: ROUND, paint: { 'line-color': '#ffffff', 'line-width': 8 } })
  map.addLayer({ id: 'draft', type: 'line', source: DRAFT, layout: ROUND, paint: { 'line-color': PLANNED_COLOR, 'line-width': 4.5 } })

  hoverTooltip(ctx, [HIT], (f) => tooltip(f.properties), { cursor: 'pointer', skip: (e) => planning() || !!stageAt(map, e.point) })
  map.on('click', (e) => {
    // Drawing: a click adds a waypoint
    if (planning()) return events.onAddWaypoint([e.lngLat.lng, e.lngLat.lat])
    // Otherwise a planned hike opens, unless a stage is there too (stages.ts selects it)
    const hike = map.queryRenderedFeatures(e.point, { layers: [HIT] })[0]
    if (!hike || stageAt(map, e.point)) return
    popup.remove()
    events.onOpen(Number(hike.properties.id))
  })
}

/** The saved hikes; the one being edited is left out (it's drawn as the draft) */
export function setPlannedHikes(map: maplibregl.Map, planned: PlannedCollection | null, editingId: number | null) {
  setData(map, SOURCE, planned ?? EMPTY)
  for (const id of LAYERS) map.setFilter(id, ['!=', ['get', 'id'], editingId ?? -1])
}
export const showPlannedHikes = (map: maplibregl.Map, visible: boolean) => LAYERS.forEach((id) => show(map, id, visible))

/** The line of the hike being drawn, or none */
export const setDraft = (map: maplibregl.Map, line: TrailRoute['geometry'] | null) =>
  setData(map, DRAFT, line ? { type: 'Feature', geometry: line, properties: {} } : EMPTY)

/** The walks from the stops to the drawn hike, with a pin per stop; returns the undo */
export function setStopWalks(map: maplibregl.Map, walks: StopWalk[]) {
  setData(map, STOP_WALKS, {
    type: 'FeatureCollection',
    features: walks.map((w) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: [w.stop, w.trail] }, properties: {} })),
  })
  const markers = walks.map((w) => {
    const el = document.createElement('div')
    el.className = 'stop-pin'
    el.title = w.name
    return new maplibregl.Marker({ element: el }).setLngLat(w.stop).addTo(map)
  })
  return () => markers.forEach((m) => m.remove())
}

function tooltip(p: Record<string, string | number>): HTMLElement {
  return tip(String(p.name), `Planned · ${Number(p.km).toFixed(1)} km · ${formatHours(Number(p.time_h))} · ↑${p.ascent} m ↓${p.descent} m`)
}
