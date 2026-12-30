// The public transport trip there and back for the open hike: the picked connections' legs along the rails and
// roads (data_providers/opentransportdata), with a soft dark casing: trains red/white striped, buses yellow/white striped,
// boats blue/white striped, lifts black/white striped with cabins along them (white dots edged teal; also the ones outside the
// timetable to the trail), other rail legs dark teal (TRIP_COLOR) solid, the walks between platforms dotted, and a white circle ringed in teal where to change. Under the stage lines,
// so the hike stays on top; hover a leg or a circle for its line or station.
// Animated vehicles along the trip are driven by animations/vehicleAnimator.ts.

import type * as maplibregl from 'maplibre-gl'
import { VEHICLE_DOT_COLOR } from '../animations/tripVehicles'
import { LIFT_DARK, TRAM_BLUE } from './stops'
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
const TRAIN_MODES = ['rail', 'metro'] // red/white striped
const BOAT_MODES = ['water'] // blue/white striped
const LOCAL_MODES = ['tram', 'funicular'] // striped in their stops' colours
const PT: maplibregl.FilterSpecification = ['==', ['get', 'kind'], 'pt']
const TRAIN: maplibregl.FilterSpecification = ['all', PT, ['in', ['get', 'mode'], ['literal', TRAIN_MODES]]]
const BOAT: maplibregl.FilterSpecification = ['all', PT, ['in', ['get', 'mode'], ['literal', BOAT_MODES]]]
const OTHER_PT: maplibregl.FilterSpecification = ['all', PT, ['!', ['in', ['get', 'mode'], ['literal', [...ROAD, ...CABLE, ...TRAIN_MODES, ...BOAT_MODES, ...LOCAL_MODES]]]]]
const BUS: maplibregl.FilterSpecification = ['all', PT, ['in', ['get', 'mode'], ['literal', ROAD]]]
const STRIPED: maplibregl.FilterSpecification = ['all', PT, ['in', ['get', 'mode'], ['literal', [...TRAIN_MODES, ...ROAD, ...CABLE, ...BOAT_MODES, ...LOCAL_MODES]]]]
const LOCAL: maplibregl.FilterSpecification = ['all', PT, ['in', ['get', 'mode'], ['literal', LOCAL_MODES]]]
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
  // Every leg as wide as the others (a width would read as more or less): trains red/white striped, buses
  // yellow/white striped, trams and funiculars in their stop's colour, any other solid teal, a cable long dash and dot (its cabins hidden while the
  // vehicles move), on foot dotted
  const layers: maplibregl.AddLayerObject[] = [
    { id: 'trip-casing', type: 'line', source: SOURCE, filter: PT, layout: ROUND, paint: { 'line-color': '#1f2937', 'line-width': 5.5, 'line-opacity': 0.45 } },
    { id: 'trip-bg', type: 'line', source: SOURCE, filter: STRIPED, layout: ROUND, paint: { 'line-color': '#ffffff', 'line-width': 3.5 } },
    { id: 'trip', type: 'line', source: SOURCE, filter: TRAIN, layout: { 'line-join': 'round', 'line-cap': 'butt' }, paint: { 'line-color': VEHICLE_DOT_COLOR.train, 'line-width': 3.5, 'line-dasharray': [2, 2] } },
    { id: 'trip-boat', type: 'line', source: SOURCE, filter: BOAT, layout: { 'line-join': 'round', 'line-cap': 'butt' }, paint: { 'line-color': VEHICLE_DOT_COLOR.boat, 'line-width': 3.5, 'line-dasharray': [2, 2] } },
    { id: 'trip-other', type: 'line', source: SOURCE, filter: OTHER_PT, layout: ROUND, paint: { 'line-color': TRIP_COLOR, 'line-width': 3.5 } },
    { id: 'trip-local', type: 'line', source: SOURCE, filter: LOCAL, layout: { 'line-join': 'round', 'line-cap': 'butt' }, paint: { 'line-color': ['match', ['get', 'mode'], 'tram', TRAM_BLUE, LIFT_DARK], 'line-width': 3.5, 'line-dasharray': [2, 2] } },
    { id: 'trip-bus', type: 'line', source: SOURCE, filter: BUS, layout: { 'line-join': 'round', 'line-cap': 'butt' }, paint: { 'line-color': VEHICLE_DOT_COLOR.bus, 'line-width': 3.5, 'line-dasharray': [2, 2] } },
    { id: 'trip-lift-cable', type: 'line', source: SOURCE, filter: LIFT, layout: { 'line-join': 'round', 'line-cap': 'butt' }, paint: { 'line-color': '#111827', 'line-width': 3.5, 'line-dasharray': [2, 2] } },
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
  hoverTooltip(ctx, ['trip', 'trip-boat', 'trip-other', 'trip-local', 'trip-bus', 'trip-lift-cable', 'trip-lift'], (f) => {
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
