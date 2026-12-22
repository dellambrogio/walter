// The public transport trip there and back for the open hike: the picked connections' legs along the rails and
// roads (data_providers/opentransportdata), dark teal (TRIP_COLOR) with a white casing: trains (and trams, boats, funiculars)
// solid, buses dashed, lifts dash and dot with cabins along them (white dots edged teal; also the ones outside the
// timetable to the trail), the walks between platforms dotted, and a white circle ringed in teal where to change. Under the stage lines,
// so the hike stays on top; hover a leg or a circle for its line or station.
// Miniature vehicles (trains, trams, buses, lifts, funiculars, boats) plus hikers and cross-country skiers glide
// along the selected route: crisp 2D sprites in flat top-down view, and true lit 3D low-poly objects via deck.gl
// whenever 3D terrain is enabled or the map is tilted. Pauses when the tab is hidden or reduced motion is preferred.

import type * as maplibregl from 'maplibre-gl'
import { TERRAIN } from '../basemap/basemaps'
import type { TrailDetail } from '../data_providers/openstreetmap/api'
import type { TrackProps, TripTrack } from '../data_providers/opentransportdata/api'
import type { BBox, LiftCollection, LiftFeature, TrailRoute } from '../data_providers/swisstopo/api'
import { EMPTY, ROUND, hoverTooltip, setData, show, tip, alive, type LayerContext } from './common'
import { NO_POLYGON_OFFSET, setDeckLayers } from './deckShared'
import { loadAnimation, onAnimationChange } from '../storage/store'
import { addLayer } from '../ui/map/layerOrder'
import { isPhone } from '../ui/shared/platform'
import {
  buildVehicleFeatures,
  buildVehicles,
  prepareDraftLegs,
  prepareStageLegs,
  prepareTrailLegs,
  prepareTripLegs,
  samplePos,
  stepLegs,
  type PreparedLeg,
  type VehicleInstance,
} from './tripVehicles'
import { buildVehicleMeshScene, type ElevationSample } from './vehicleMeshes'
import { VEHICLE_PIXEL_RATIO, VEHICLE_SPRITES } from './vehicleSprites'
import { provideImage } from './lazyImages'

type Props = Partial<TrackProps>

const SOURCE = 'trip-track'
const VEHICLES = 'trip-vehicles' // one source for every animated route: a single worker update per frame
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
const FLAT_VEHICLE: maplibregl.FilterSpecification = ['!', ['get', 'upright']]
const UPRIGHT_VEHICLE: maplibregl.FilterSpecification = ['get', 'upright']
const VEHICLE_SIZE: maplibregl.ExpressionSpecification = ['get', 'size']
const VEHICLE_ANCHOR: maplibregl.ExpressionSpecification = ['get', 'anchor']
// Each update redraws the whole map (terrain included): ~30 a second on a computer, 12 on a phone or tablet, where a
// redraw costs 4-6 times the CPU and ~10 times the pixels (measured Dec 2026); at their 7-35 px a second
// the vehicles still look smooth
const FRAME_MS = 33
const PHONE_FRAME_MS = 83
const frameMs = () => (isPhone() ? PHONE_FRAME_MS : FRAME_MS)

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

type Animator = {
  tripLegs: PreparedLeg[]
  stageLegs: PreparedLeg[]
  trailLegs: PreparedLeg[]
  draftLegs: PreparedLeg[]
  lifts: LiftCollection | null
  liftHeights: WeakMap<PreparedLeg, [number, number, number][] | null>
  has3d: boolean
  /** Whether the 2D vehicle source holds anything (so an empty one isn't sent to the worker again every frame) */
  has2d: boolean
  raf: number
  lastTs: number
  lastPush: number
  lastZoom: number
  lastPitch: number
  /** On a phone, the user is dragging or pinching the map: the vehicles wait where they are, so the gesture has the frames */
  moving: boolean
  onVisibility: () => void
}

const animators = new WeakMap<maplibregl.Map, Animator>()

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
let paused = false // a route's Preview is playing its own day: the Animation setting's vehicles stand down meanwhile
const canAnimate = () => loadAnimation() && !reducedMotion() && !paused

/** While a route's Preview is open, no Animation (its vehicles gone, the static lift cabins back); then as the setting says */
export function pauseAnimation(map: maplibregl.Map, on: boolean) {
  paused = on
  const anim = animators.get(map)
  if (anim) sync(map, anim)
}
const is3dView = (map: maplibregl.Map) => !!map.getTerrain() || map.getPitch() > 5

function uprightLayer(source: string, id: string, filter: maplibregl.FilterSpecification): maplibregl.AddLayerObject {
  return {
    id,
    type: 'symbol',
    source,
    filter,
    layout: {
      'icon-image': ['get', 'icon'] as maplibregl.ExpressionSpecification,
      'icon-size': VEHICLE_SIZE,
      'icon-anchor': VEHICLE_ANCHOR,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-rotation-alignment': 'viewport',
      'icon-pitch-alignment': 'viewport',
    },
    paint: { 'icon-opacity': ['get', 'opacity'] as maplibregl.ExpressionSpecification },
  }
}

function vehicleLayerPair(source: string, flatId: string, uprightId: string): maplibregl.AddLayerObject[] {
  return [
    {
      id: flatId,
      type: 'symbol',
      source,
      filter: FLAT_VEHICLE,
      layout: {
        'icon-image': ['get', 'icon'] as maplibregl.ExpressionSpecification,
        'icon-size': VEHICLE_SIZE,
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
        'icon-rotate': ['get', 'bearing'],
        'icon-rotation-alignment': 'map',
        'icon-pitch-alignment': 'map',
      },
      paint: { 'icon-opacity': ['get', 'opacity'] as maplibregl.ExpressionSpecification },
    },
    uprightLayer(source, uprightId, UPRIGHT_VEHICLE),
  ]
}

export function addTrip(ctx: LayerContext) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY })
  map.addSource(VEHICLES, { type: 'geojson', data: EMPTY })
  provideImage(map, CABIN_IMAGE, cabinImage, { pixelRatio: 2 })
  for (const [id, draw] of Object.entries(VEHICLE_SPRITES)) provideImage(map, id, draw, { pixelRatio: VEHICLE_PIXEL_RATIO })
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
    ...vehicleLayerPair(VEHICLES, 'trip-vehicles', 'trip-vehicles-upright'),
  ]
  layers.forEach((layer) => addLayer(map, layer))

  const anim: Animator = {
    tripLegs: [],
    stageLegs: [],
    trailLegs: [],
    draftLegs: [],
    lifts: null,
    liftHeights: new WeakMap(),
    has3d: false,
    has2d: false,
    raf: 0,
    lastTs: 0,
    lastPush: 0,
    lastZoom: -1,
    lastPitch: -1,
    moving: false,
    onVisibility: () => {
      if (document.hidden) stop(anim)
      else sync(map, anim)
    },
  }
  animators.set(map, anim)
  document.addEventListener('visibilitychange', anim.onVisibility)
  const offAnimation = onAnimationChange(() => sync(map, anim))
  // On a phone or tablet only, where the gesture needs every frame; and only the user's own drags and pinches (they
  // carry the input event): with 3D on, the map also moves by itself as terrain loads, many times a second
  map.on('movestart', (e) => {
    if (!e.originalEvent || !isPhone()) return
    anim.moving = true
    stop(anim)
  })
  map.on('moveend', () => {
    if (!anim.moving) return
    anim.moving = false
    sync(map, anim) // sized for the new zoom, and on again from where they stopped
  })
  map.on('remove', () => {
    stop(anim)
    removeOverlay(map, anim)
    document.removeEventListener('visibilitychange', anim.onVisibility)
    offAnimation()
    animators.delete(map)
  })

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
  const anim = animators.get(map)
  if (!anim) return
  anim.tripLegs = prepareTripLegs(track)
  sync(map, anim)
}

/** Animated vehicles and hiker along the selected stage */
export function setStageVehicles(map: maplibregl.Map, features: GeoJSON.Feature<GeoJSON.LineString, { mode: string }>[]) {
  const anim = animators.get(map)
  if (!anim) return
  anim.stageLegs = prepareStageLegs(features)
  sync(map, anim)
}

/** Animated cross-country skier (or hiker) along the selected winter trail */
export function setTrailVehicles(map: maplibregl.Map, trail: Pick<TrailDetail, 'kind' | 'geometry'> | null) {
  const anim = animators.get(map)
  if (!anim) return
  anim.trailLegs = prepareTrailLegs(trail)
  sync(map, anim)
}

/** Animated hiker along the open/drawn My Hike */
export function setDraftVehicles(map: maplibregl.Map, line: TrailRoute['geometry'] | null) {
  const anim = animators.get(map)
  if (!anim) return
  anim.draftLegs = prepareDraftLegs(line)
  sync(map, anim)
}

/** Provides 3D lift cable coordinates so 3D cabins can hang at their real aerial cable height */
export function setVehicleLifts(map: maplibregl.Map, lifts: LiftCollection | null) {
  const anim = animators.get(map)
  if (!anim) return
  anim.lifts = lifts
  anim.liftHeights = new WeakMap()
}

function stop(anim: Animator) {
  if (anim.raf) cancelAnimationFrame(anim.raf)
  anim.raf = 0
  anim.lastTs = 0
}

function removeOverlay(map: maplibregl.Map, anim: Animator) {
  if (!anim.has3d) return
  anim.has3d = false
  if (alive(map)) setDeckLayers(map, 'vehicles', null)
}

function clear2d(map: maplibregl.Map, anim: Animator) {
  if (!anim.has2d) return
  anim.has2d = false
  setData(map, VEHICLES, EMPTY)
}

const allLegs = (anim: Animator) => [...anim.tripLegs, ...anim.stageLegs, ...anim.trailLegs, ...anim.draftLegs]

function paddedBounds(map: maplibregl.Map): BBox {
  const b = map.getBounds()
  const padLon = (b.getEast() - b.getWest()) * 0.15
  const padLat = (b.getNorth() - b.getSouth()) * 0.15
  return [b.getWest() - padLon, b.getSouth() - padLat, b.getEast() + padLon, b.getNorth() + padLat]
}

/** Finds a 3D LiftFeature matching a cable leg's endpoints (within ~150 m) so 3D cabins hang on its real cable */
function matchLiftCoords(leg: PreparedLeg, anim: Animator): [number, number, number][] | null {
  if (anim.liftHeights.has(leg)) return anim.liftHeights.get(leg)!
  const lifts = anim.lifts
  if (!lifts) return null
  const a = leg.coords[0]
  const b = leg.coords[leg.coords.length - 1]
  const near = (p: [number, number], q: [number, number]) => Math.abs(p[0] - q[0]) < 0.0025 && Math.abs(p[1] - q[1]) < 0.002
  let matched: [number, number, number][] | null = null
  for (const f of lifts.features as LiftFeature[]) {
    const c = f.geometry.coordinates
    if (c.length < 2) continue
    const first: [number, number] = [c[0][0], c[0][1]]
    const last: [number, number] = [c[c.length - 1][0], c[c.length - 1][1]]
    if (near(a, first) && near(b, last)) {
      matched = c
      break
    }
    if (near(a, last) && near(b, first)) {
      matched = [...c].reverse()
      break
    }
  }
  anim.liftHeights.set(leg, matched)
  return matched
}

function cableHeightM(coords3d: [number, number, number][], frac: number): number {
  const idx = Math.max(0, Math.min(1, frac)) * (coords3d.length - 1)
  const i = Math.min(Math.floor(idx), coords3d.length - 2)
  const t = idx - i
  return coords3d[i][2] + (coords3d[i + 1][2] - coords3d[i][2]) * t
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

function sampleElevation3d(map: maplibregl.Map, anim: Animator, terrainOn: boolean, inst: VehicleInstance): ElevationSample {
  const isAerial = inst.kind === 'cable_car' || inst.kind === 'gondola' || inst.kind === 'chairlift'
  const groundZ = terrainOn ? (map.queryTerrainElevation([inst.lon, inst.lat]) ?? 0) : 0

  if (isAerial) {
    if (!terrainOn) return { z: 9 * inst.worldScale, slope: 0 }
    const frac = inst.leg.totalM > 0 ? inst.distM / inst.leg.totalM : 0
    const matched = matchLiftCoords(inst.leg, anim)
    if (matched) return { z: cableHeightM(matched, frac) * TERRAIN.exaggeration, slope: 0 }
    const startZ = map.queryTerrainElevation(inst.leg.coords[0]) ?? groundZ
    const endZ = map.queryTerrainElevation(inst.leg.coords[inst.leg.coords.length - 1]) ?? groundZ
    const cableLine = startZ + (endZ - startZ) * frac + 14 * TERRAIN.exaggeration
    return { z: Math.max(groundZ + 14 * TERRAIN.exaggeration, cableLine), slope: 0 }
  }

  // Slight vertical bias keeps ground wheels/shadows cleanly above terrain facets and draped lines
  const liftBias = terrainOn ? 0.45 * Math.min(inst.worldScale, 4) : 0.2
  if (!terrainOn || inst.kind === 'boat') return { z: groundZ + liftBias, slope: 0 }

  // Sample terrain elevation ahead & behind along the leg so trains, buses, hikers and skiers tilt along hills
  const halfLen = inst.kind === 'hiker' || inst.kind === 'skier' ? 3 : 8
  const pBack = samplePos(inst.leg, Math.max(0, inst.distM - halfLen))
  const pFwd = samplePos(inst.leg, Math.min(inst.leg.totalM, inst.distM + halfLen))
  const zBack = map.queryTerrainElevation(pBack)
  const zFwd = map.queryTerrainElevation(pFwd)
  const span = Math.min(inst.leg.totalM, inst.distM + halfLen) - Math.max(0, inst.distM - halfLen)
  const slope = zBack != null && zFwd != null && span > 0.5 ? clamp(Math.atan2(zFwd - zBack, span), -0.65, 0.65) : 0
  return { z: groundZ + liftBias, slope }
}

function push(map: maplibregl.Map, anim: Animator) {
  const zoom = map.getZoom()
  const pitch = map.getPitch()
  anim.lastZoom = zoom
  anim.lastPitch = pitch
  const bounds = paddedBounds(map)

  if (is3dView(map)) {
    clear2d(map, anim)
    const instances = buildVehicles(allLegs(anim), zoom, bounds, map.getBearing(), true)
    if (!instances.length) {
      removeOverlay(map, anim)
      return
    }
    const center = map.getCenter()
    const origin: [number, number] = [center.lng, center.lat]
    const terrainOn = !!map.getTerrain()
    const scene = buildVehicleMeshScene(instances, origin, (inst) => sampleElevation3d(map, anim, terrainOn, inst))
    anim.has3d = true
    setDeckLayers(map, 'vehicles', ({ VehicleMeshLayer, COORDINATE_SYSTEM }) => [
      new VehicleMeshLayer({
        id: 'vehicles-3d',
        scene,
        coordinateSystem: COORDINATE_SYSTEM.LNGLAT_OFFSETS,
        coordinateOrigin: [origin[0], origin[1], 0],
        getPolygonOffset: NO_POLYGON_OFFSET,
        parameters: { depthWriteEnabled: true, cullMode: 'none' },
      }),
    ])
    return
  }

  removeOverlay(map, anim)
  const features = buildVehicleFeatures(allLegs(anim), zoom, bounds, map.getBearing())
  if (!features.features.length) return clear2d(map, anim)
  anim.has2d = true
  setData(map, VEHICLES, features)
}

const hasLegs = (anim: Animator) =>
  anim.tripLegs.length > 0 || anim.stageLegs.length > 0 || anim.trailLegs.length > 0 || anim.draftLegs.length > 0

function sync(map: maplibregl.Map, anim: Animator) {
  const enabled = canAnimate()
  const animate = hasLegs(anim) && enabled
  // Hide the static lift dots while animated cabins are riding the cable
  if (map.getLayer('trip-lift')) show(map, 'trip-lift', !(anim.tripLegs.length > 0 && enabled))
  if (!animate) {
    stop(anim)
    removeOverlay(map, anim)
    clear2d(map, anim)
    return
  }
  push(map, anim)
  if (anim.raf || document.hidden || anim.moving) return
  anim.lastTs = performance.now()
  anim.lastPush = anim.lastTs
  const tick = (now: number) => {
    anim.raf = 0
    if (!alive(map) || !hasLegs(anim) || !canAnimate() || anim.moving) return
    const dt = (now - anim.lastTs) / 1000
    anim.lastTs = now
    const zoom = map.getZoom()
    const pitch = map.getPitch()
    stepLegs(anim.tripLegs, dt, zoom)
    stepLegs(anim.stageLegs, dt, zoom)
    stepLegs(anim.trailLegs, dt, zoom)
    stepLegs(anim.draftLegs, dt, zoom)
    if (now - anim.lastPush >= frameMs() || Math.abs(zoom - anim.lastZoom) > 0.02 || Math.abs(pitch - anim.lastPitch) > 0.5) {
      anim.lastPush = now
      push(map, anim)
    }
    if (hasLegs(anim) && canAnimate() && !document.hidden && !anim.moving) anim.raf = requestAnimationFrame(tick)
  }
  anim.raf = requestAnimationFrame(tick)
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
