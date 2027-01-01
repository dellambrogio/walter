// The selected hike, ride or ski trail (Plan's), on the map in every tab, outlined as an open one is; not while it's open itself, which
// draws it. A tap on it opens its card, also when its own layer isn't on or the filters leave it out.

import type * as maplibregl from 'maplibre-gl'
import { toWgs84 } from '../data_providers/swisstopo/geo'
import type { PlannedWay } from '../selection/plannedWay'
import { addLayer } from '../ui/map/layerOrder'
import { EMPTY, hoverTooltip, INK, ROUND, setData, tip, type LayerContext } from './common'
import { iconAt, myHikeAt, OTHERS_FADED, ownFeatureAt, PLANNED_CASING, plannedAt, sportTrailAt, stageAt } from './stages'

const SOURCE = 'planned'
const HIT = 'planned-hit'
const width = (low: number, high: number): maplibregl.ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 7, low, 13, high]

export type PlannedLine = Pick<PlannedWay, 'name' | 'pieces' | 'color'>

export function addPlanned(ctx: LayerContext, events: { onOpen: () => void }) {
  const { map, popup, busy } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY })
  const line = { type: 'line' as const, source: SOURCE, layout: ROUND }
  addLayer(map, { ...line, id: PLANNED_CASING, paint: { 'line-color': INK, 'line-width': width(6, 9) } })
  addLayer(map, { ...line, id: 'planned', paint: { 'line-color': ['get', 'color'], 'line-width': width(3.5, 6) } })
  addLayer(map, { ...line, id: HIT, paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 14 } })
  // What's over it wins. Of the lines under it, it wins over the stages where it's drawn, not in the wider space beside it; a lift, ride or ski trail opens itself
  const other = (at: maplibregl.PointLike) =>
    iconAt(map, at) || myHikeAt(map, at) || (stageAt(map, at) ? !plannedAt(map, at) : ownFeatureAt(map, at) || sportTrailAt(map, at))
  hoverTooltip(ctx, [HIT], (f) => tip(String(f.properties.name), 'In your plan'), { cursor: 'pointer', skip: (e) => busy() || other(e.point) })
  map.on('click', HIT, (e) => {
    if (busy() || other(e.point)) return
    popup.remove()
    events.onOpen()
  })
}

/** faded: another one is open, and the rest steps back */
export function setPlanned(map: maplibregl.Map, planned: PlannedLine | null, faded: boolean) {
  setData(map, SOURCE, planned ? {
    type: 'Feature', properties: { name: planned.name, color: planned.color },
    geometry: { type: 'MultiLineString', coordinates: planned.pieces.map((piece) => piece.map((p) => toWgs84(p))) },
  } : EMPTY)
  for (const id of [PLANNED_CASING, 'planned']) map.setPaintProperty(id, 'line-opacity', faded ? OTHERS_FADED : 1)
}
