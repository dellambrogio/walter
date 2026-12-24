// The public transport trip there and back for the open hike: the picked connections' legs along the rails and
// roads (data_providers/opentransportdata), dark teal (TRIP_COLOR) with a white casing: trains (and trams, boats, funiculars)
// solid, buses dashed, lifts dash and dot with cabins along them (white dots edged teal; also the ones outside the
// timetable to the trail), the walks between platforms dotted, and a white circle ringed in teal where to change. Under the stage lines,
// so the hike stays on top; hover a leg or a circle for its line or station.
// Animated vehicles along the trip are driven by animations/vehicleAnimator.ts.

import type * as maplibregl from 'maplibre-gl'
import { addVehicleAnimator, setTripVehicles } from '../animations/vehicleAnimator'
import type { TrackProps, TripTrack } from '../data_providers/opentransportdata/api'
import { addLayer } from '../ui/map/layerOrder'
import { EMPTY, ROUND, hoverTooltip, setData, tip, type LayerContext } from './common'
import { provideImage } from './lazyImages'

type Props = Partial<TrackProps>

const SOURCE = 'trip-track'
/** The trip's own colour, a dark teal: no other line or point on the map has it (the red it had was the train
 *  stops', car sharing's and the mountain trails') */
export const TRIP_COLOR = '#0f5257'
const CABIN_IMAGE = 'trip-cabin'
const ROAD = ['bus', 'coach', 'trolleyBus'] // OJP's modes on the road
const CABLE = ['telecabin', 'gondola', 'chairlift', 'lift'] // on a cable; the rest runs on rails or water
const PT: maplibregl.FilterSpecification = ['==', ['get', 'kind'], 'pt']
const RAIL: maplibregl.FilterSpecification = ['all', PT, ['!', ['in', ['get', 'mode'], ['literal', [...ROAD, ...CABLE]]]]]
const BUS: maplibregl.FilterSpecification = ['all', PT, ['in', ['get', 'mode'], ['literal', ROAD]]]
const LIFT: maplibregl.FilterSpecification = ['all', PT, ['in', ['get', 'mode'], ['literal', CABLE]]]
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
  gondola: 'Gondola',
  funicular: 'Funicular',
  chairlift: 'Chairlift',
  lift: 'Lift',
}

export function addTrip(ctx: LayerContext) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY })
  provideImage(map, CABIN_IMAGE, cabinImage, { pixelRatio: 2 })
  // Every leg as wide as the others (a width would read as more or less): the kinds by their pattern, rail solid,
  // road dashed, a cable long dash and dot (its cabins hidden while the vehicles move), on foot dotted
  const layers: maplibregl.AddLayerObject[] = [
    { id: 'trip-casing', type: 'line', source: SOURCE, filter: PT, layout: ROUND, paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-opacity': 0.9 } },
    { id: 'trip', type: 'line', source: SOURCE, filter: RAIL, layout: ROUND, paint: { 'line-color': TRIP_COLOR, 'line-width': 3.5 } },
    { id: 'trip-bus', type: 'line', source: SOURCE, filter: BUS, layout: { 'line-join': 'round' }, paint: { 'line-color': TRIP_COLOR, 'line-width': 3.5, 'line-dasharray': [2, 1.5] } },
    { id: 'trip-lift-cable', type: 'line', source: SOURCE, filter: LIFT, layout: ROUND, paint: { 'line-color': TRIP_COLOR, 'line-width': 3.5, 'line-dasharray': [3, 1.2, 0.01, 1.2] } },
    {
      id: 'trip-lift',
      type: 'symbol',
      source: SOURCE,
      filter: LIFT,
      layout: { 'symbol-placement': 'line', 'symbol-spacing': 28, 'icon-image': CABIN_IMAGE, 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'map' },
    },
    { id: 'trip-walk', type: 'line', source: SOURCE, filter: WALK, layout: ROUND, paint: { 'line-color': TRIP_COLOR, 'line-width': 3.5, 'line-dasharray': [0.01, 2] } },
    {
      id: 'trip-change',
      type: 'circle',
      source: SOURCE,
      filter: CHANGE,
      paint: { 'circle-radius': 6, 'circle-color': '#ffffff', 'circle-stroke-color': TRIP_COLOR, 'circle-stroke-width': 3, 'circle-pitch-alignment': 'map' },
    },
  ]
  layers.forEach((layer) => addLayer(map, layer))
  addVehicleAnimator(map)

  const way = (p: Props) => (p.way === 'back' ? 'The way back' : 'The way there')
  hoverTooltip(ctx, ['trip', 'trip-bus', 'trip-lift-cable', 'trip-lift'], (f) => {
    const p = f.properties as Props
    const kind = (p.mode && MODES[p.mode]) ?? 'Public transport'
    return tip(p.line ? `${kind} ${p.line}` : kind, way(p))
  }, { skip: () => ctx.busy() })
  hoverTooltip(ctx, ['trip-change'], (f) => {
    const p = f.properties as Props
    return tip(p.to ? `Change at ${p.to}` : 'Change', way(p))
  }, { skip: () => ctx.busy() })
}

/** The picked connections' line, or none */
export function setTrip(map: maplibregl.Map, track: TripTrack | null) {
  setData(map, SOURCE, track ?? EMPTY)
  setTripVehicles(map, track)
}

/** A lift's cabin along its line: a white dot edged in the trip's teal, 7 px across (drawn at twice the size) */
function cabinImage(): ImageData {
  const size = 14
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.strokeStyle = TRIP_COLOR
  c.lineWidth = 3
  c.beginPath()
  c.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  return c.getImageData(0, 0, size, size)
}
