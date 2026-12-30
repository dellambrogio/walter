// My Hikes (kept in this browser): magenta dashed lines above the SchweizMobil stages (ui/map/layerOrder.ts);
// click one to open it. While a hike is drawn: its line on top of everything, and the walks from the nearest stops
// to its ends.

import * as maplibregl from 'maplibre-gl'
import { formatHours } from '../ui/shared/format'
import type { LonLat, TrailRoute } from '../data_providers/swisstopo/api'
import type { MyHikeCollection } from '../storage/myHikes'
import { EMPTY, HIDDEN, ROUND, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { MY_HIKES_HIT, OTHERS_FADED, iconAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { setDraftVehicles } from '../animations/vehicleAnimator'

export const MY_HIKES: Overlay = { id: 'my-hikes', label: 'My Hikes', minzoom: 0, opacity: 1 }
export const MY_HIKES_COLOR = '#a8329b' // magenta: apart from the level hues

const SOURCE = 'my-hikes'
const LAYERS = ['my-hikes-casing', 'my-hikes', 'my-hikes-hit']
const HIT = MY_HIKES_HIT
const DRAFT = 'draft'
const PREVIEW = 'draft-preview'
const STOP_WALKS = 'stop-walks'

/** A stop near the drawn hike, with a straight line to where the hike starts or ends */
export type StopWalk = { name: string; stop: LonLat; trail: LonLat }

export function addMyHikes(
  ctx: LayerContext,
  events: { onOpen: (id: number) => void; onAddWaypoint: (point: LonLat) => void; drawing: () => boolean },
) {
  const { map, popup, busy } = ctx
  const { drawing } = events
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, promoteId: 'id' })
  const line = { type: 'line' as const, source: SOURCE, layout: { ...HIDDEN, ...ROUND } }
  const layers: maplibregl.AddLayerObject[] = [
    { ...line, id: 'my-hikes-casing', paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-opacity': 0.9 } },
    { ...line, id: 'my-hikes', paint: { 'line-color': MY_HIKES_COLOR, 'line-width': 3.5, 'line-dasharray': [2, 1] } },
    { ...line, id: HIT, paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 12 } },
  ]
  layers.forEach((layer) => addLayer(map, layer))
  // The hike being drawn and its stop walks: on top of everything
  map.addSource(STOP_WALKS, { type: 'geojson', data: EMPTY })
  addLayer(map, {
    id: STOP_WALKS,
    type: 'line',
    source: STOP_WALKS,
    layout: ROUND,
    paint: { 'line-color': MY_HIKES_COLOR, 'line-width': 2, 'line-dasharray': [1, 2] },
  })
  map.addSource(DRAFT, { type: 'geojson', data: EMPTY })
  addLayer(map, { id: 'draft-casing', type: 'line', source: DRAFT, layout: ROUND, paint: { 'line-color': '#ffffff', 'line-width': 8 } })
  addLayer(map, { id: 'draft', type: 'line', source: DRAFT, layout: ROUND, paint: { 'line-color': MY_HIKES_COLOR, 'line-width': 4.5 } })
  map.addSource(PREVIEW, { type: 'geojson', data: EMPTY })
  addLayer(map, {
    id: PREVIEW, type: 'line', source: PREVIEW, layout: ROUND, filter: ['==', ['geometry-type'], 'LineString'],
    paint: { 'line-color': MY_HIKES_COLOR, 'line-width': 4, 'line-dasharray': [1.5, 1.2] },
  })
  addLayer(map, {
    id: 'draft-snap', type: 'circle', source: PREVIEW, filter: ['==', ['geometry-type'], 'Point'],
    paint: { 'circle-radius': 5, 'circle-color': '#ffffff', 'circle-stroke-color': MY_HIKES_COLOR, 'circle-stroke-width': 2.5 },
  })

  hoverTooltip(ctx, [HIT], (f) => tooltip(f.properties), { cursor: 'pointer', skip: (e) => busy() || iconAt(map, e.point) })
  map.on('click', (e) => {
    // Drawing: a click adds a waypoint
    if (drawing()) return events.onAddWaypoint([e.lngLat.lng, e.lngLat.lat])
    if (busy()) return // the Panorama's pick: the clicks are its own
    if (iconAt(map, e.point)) return // a webcam, place... drawn over the hike: it opens itself
    // Otherwise one of My Hikes opens, also where a stage is under it (stages.ts leaves it be)
    const hike = map.queryRenderedFeatures(e.point, { layers: [HIT] })[0]
    if (!hike) return
    popup.remove()
    events.onOpen(Number(hike.properties.id))
  })
}

/** The saved hikes; the one being edited is left out (it's drawn as the draft) */
export function setMyHikes(map: maplibregl.Map, hikes: MyHikeCollection | null, editingId: number | null) {
  setData(map, SOURCE, hikes ?? EMPTY)
  for (const id of LAYERS) map.setFilter(id, ['!=', ['get', 'id'], editingId ?? -1])
}
export const showMyHikes = (map: maplibregl.Map, visible: boolean) => LAYERS.forEach((id) => show(map, id, visible))

/** With a hike open, the saved ones beside it fade, as the stages do */
export function fadeMyHikes(map: maplibregl.Map, on: boolean) {
  const strength = on ? OTHERS_FADED : 1
  map.setPaintProperty('my-hikes', 'line-opacity', strength)
  map.setPaintProperty('my-hikes-casing', 'line-opacity', 0.9 * strength)
}

/** The line of the hike being drawn, or none */
export function setDraft(map: maplibregl.Map, line: TrailRoute['geometry'] | null) {
  setData(map, DRAFT, line ? { type: 'Feature', geometry: line, properties: {} } : EMPTY)
  setDraftVehicles(map, line)
}

/** While a point is dragged or the line is routed again: the line as it will be (dashed), where the dragged point
 *  snaps onto a trail or street, and the line as it was faded under them; nothing to show: the line as it is */
export function setDraftPreview(map: maplibregl.Map, preview: { line: TrailRoute['geometry'] | null; snap: LonLat | null } | null) {
  const features: GeoJSON.Feature[] = []
  if (preview?.line) features.push({ type: 'Feature', geometry: preview.line, properties: {} })
  if (preview?.snap) features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: preview.snap }, properties: {} })
  setData(map, PREVIEW, { type: 'FeatureCollection', features })
  const faded = preview ? 0.35 : 1
  map.setPaintProperty('draft', 'line-opacity', faded)
  map.setPaintProperty('draft-casing', 'line-opacity', faded)
}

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

function tooltip(p: Record<string, string | number | boolean>): HTMLElement {
  return tip(`${p.done ? '✓ ' : ''}${p.name}`, `My Hikes · ${Number(p.km).toFixed(1)} km · ${formatHours(Number(p.time_h))} · ↑${p.ascent} m ↓${p.descent} m`)
}
