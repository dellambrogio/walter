// The public transport trip there and back for the open hike: the picked connections' legs along the rails and
// roads (data_providers/opentransportdata), red with a white casing: trains (and trams, boats, lifts) solid,
// buses dashed, the walks between platforms dotted, and a red circle where to change. Under the stage lines,
// so the hike stays on top; hover a leg or a circle for its line or station.

import type maplibregl from 'maplibre-gl'
import type { TrackProps, TripTrack } from '../data_providers/opentransportdata/api'
import { EMPTY, ROUND, hoverTooltip, setData, tip, type LayerContext } from './common'
import { STAGES_BOTTOM } from './stages'

type Props = Partial<TrackProps>

const SOURCE = 'trip-track'
const TRIP_COLOR = '#c8102e'
const ROAD = ['bus', 'coach', 'trolleyBus'] // OJP's modes on the road; the rest runs on rails, cables or water
const PT: maplibregl.FilterSpecification = ['==', ['get', 'kind'], 'pt']
const RAIL: maplibregl.FilterSpecification = ['all', PT, ['!', ['in', ['get', 'mode'], ['literal', ROAD]]]]
const BUS: maplibregl.FilterSpecification = ['all', PT, ['in', ['get', 'mode'], ['literal', ROAD]]]
const WALK: maplibregl.FilterSpecification = ['==', ['get', 'kind'], 'walk']
const CHANGE: maplibregl.FilterSpecification = ['==', ['get', 'kind'], 'change']

// OJP's modes, as the connections list names them
const MODES: Record<string, string> = {
  rail: 'Train',
  bus: 'Bus',
  coach: 'Bus',
  tram: 'Tram',
  metro: 'Metro',
  water: 'Boat',
  telecabin: 'Cable car',
  funicular: 'Funicular',
}

export function addTrip(ctx: LayerContext) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY })
  const layers: maplibregl.AddLayerObject[] = [
    { id: 'trip-casing', type: 'line', source: SOURCE, filter: PT, layout: ROUND, paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-opacity': 0.9 } },
    { id: 'trip', type: 'line', source: SOURCE, filter: RAIL, layout: ROUND, paint: { 'line-color': TRIP_COLOR, 'line-width': 3.5 } },
    { id: 'trip-bus', type: 'line', source: SOURCE, filter: BUS, layout: { 'line-join': 'round' }, paint: { 'line-color': TRIP_COLOR, 'line-width': 3.5, 'line-dasharray': [2, 1.5] } },
    { id: 'trip-walk', type: 'line', source: SOURCE, filter: WALK, layout: ROUND, paint: { 'line-color': TRIP_COLOR, 'line-width': 2, 'line-dasharray': [0.5, 2] } },
    {
      id: 'trip-change',
      type: 'circle',
      source: SOURCE,
      filter: CHANGE,
      paint: { 'circle-radius': 6, 'circle-color': '#ffffff', 'circle-stroke-color': TRIP_COLOR, 'circle-stroke-width': 3, 'circle-pitch-alignment': 'map' },
    },
  ]
  layers.forEach((layer) => map.addLayer(layer, STAGES_BOTTOM))
  const way = (p: Props) => (p.way === 'back' ? 'The way back' : 'The way there')
  hoverTooltip(ctx, ['trip', 'trip-bus'], (f) => {
    const p = f.properties as Props
    const kind = (p.mode && MODES[p.mode]) ?? 'Public transport'
    return tip(p.line ? `${kind} ${p.line}` : kind, way(p))
  }, { skip: () => ctx.planning() })
  hoverTooltip(ctx, ['trip-change'], (f) => {
    const p = f.properties as Props
    return tip(p.to ? `Change at ${p.to}` : 'Change', way(p))
  }, { skip: () => ctx.planning() })
}

/** The picked connections' line, or none */
export const setTrip = (map: maplibregl.Map, track: TripTrack | null) => setData(map, SOURCE, track ?? EMPTY)
