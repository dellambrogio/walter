// Miniature vehicles (trains, trams, buses, lifts, funiculars, boats) plus hikers and cross-country skiers gliding
// along the selected route: crisp 2D sprites in flat top-down view, and true lit 3D low-poly objects via deck.gl
// whenever 3D terrain is enabled or the map is tilted. Pauses when the tab is hidden or reduced motion is preferred.

import type * as maplibregl from 'maplibre-gl'
import { TERRAIN } from '../basemap/basemaps'
import type { TrailDetail } from '../data_providers/openstreetmap/api'
import type { TripTrack } from '../data_providers/opentransportdata/api'
import type { BBox, LiftCollection, LiftFeature, TrailRoute } from '../data_providers/swisstopo/api'
import { EMPTY, alive, setData, show } from '../layers/common'
import { NO_POLYGON_OFFSET, setDeckLayers } from '../layers/deckShared'
import { provideImage } from '../layers/lazyImages'
import { animates, loadAnimation, onAnimationChange } from '../storage/store'
import { addLayer } from '../ui/map/layerOrder'
import { isPhone } from '../ui/shared/platform'
import { mapCanvas } from './mapCanvas'
import {
  DOT_ZOOM,
  buildVehicleFeatures,
  buildVehicles,
  prepareDraftLegs,
  prepareStageLegs,
  prepareTrailLegs,
  prepareTripLegs,
  samplePos,
  stepLegs,
  syncLegScale,
  type PreparedLeg,
  type VehicleIcon,
  type VehicleInstance,
} from './tripVehicles'
import { buildVehicleMeshScene, type ElevationSample } from './vehicleMeshes'
import { VEHICLE_PIXEL_RATIO, VEHICLE_SPRITES } from './vehicleSprites'

const VEHICLES = 'trip-vehicles' // one source for every animated route: a single worker update per frame
const DOT_VEHICLE: maplibregl.FilterSpecification = ['==', ['get', 'dot'], true]
const FLAT_VEHICLE: maplibregl.FilterSpecification = ['all', ['!=', ['get', 'dot'], true], ['!', ['get', 'upright']]]
const UPRIGHT_VEHICLE: maplibregl.FilterSpecification = ['all', ['!=', ['get', 'dot'], true], ['get', 'upright']]
const VEHICLE_SIZE: maplibregl.ExpressionSpecification = ['get', 'size']
const VEHICLE_ANCHOR: maplibregl.ExpressionSpecification = ['get', 'anchor']
// Each update redraws the whole map (terrain included): ~15 fps on desktop 3D (the heaviest repaint), ~30 fps on
// desktop 2D and ~15 fps on phones/tablets to keep MapLibre worker updates and full WebGL repaints light.
const DESKTOP_2D_MS = 33
const DESKTOP_3D_MS = 66
const PHONE_FRAME_MS = 66
const frameMs = (is3d: boolean) => (isPhone() ? PHONE_FRAME_MS : is3d ? DESKTOP_3D_MS : DESKTOP_2D_MS)

type LiftHeightCache = { coords: [number, number, number][] | null; startZ?: number; endZ?: number }

type Animator = {
  tripLegs: PreparedLeg[]
  stageLegs: PreparedLeg[]
  trailLegs: PreparedLeg[]
  draftLegs: PreparedLeg[]
  /** Cached concatenation of the leg arrays, those of the kinds switched on (rebuilt only when a route or a switch changes, never per frame) */
  legs: PreparedLeg[]
  /** Reused instance array for 3D scene builds */
  instances: VehicleInstance[]
  /** Hikers and skiers drawn on mapCanvas in 3D instead of triggering deck.gl full-map repaints */
  canvasPeople: VehicleInstance[]
  personTokens: WeakMap<PreparedLeg, Map<number, object>>
  lifts: LiftCollection | null
  liftHeights: WeakMap<PreparedLeg, LiftHeightCache>
  /** Per-leg, per-slot smoothed terrain slope (radians) so multiple vehicles on one leg never fight */
  smoothSlopes: WeakMap<PreparedLeg, Map<number, number>>
  has3d: boolean
  /** Whether the 2D vehicle source holds anything (so an empty one isn't sent to the worker again every frame) */
  has2d: boolean
  raf: number
  lastTs: number
  lastPush: number
  lastZoom: number
  lastPitch: number
  lastDt: number
  /** On a phone, the user is dragging or pinching the map: the vehicles wait where they are, so the gesture has the frames */
  moving: boolean
  onVisibility: () => void
}

const animators = new WeakMap<maplibregl.Map, Animator>()
const personSprites = new Map<VehicleIcon, HTMLCanvasElement>()

function personSpriteOf(icon: VehicleIcon): HTMLCanvasElement {
  let made = personSprites.get(icon)
  if (!made) {
    const data = VEHICLE_SPRITES[icon]()
    made = document.createElement('canvas')
    made.width = data.width
    made.height = data.height
    made.getContext('2d')?.putImageData(data, 0, 0)
    personSprites.set(icon, made)
  }
  return made
}

function personToken(anim: Animator, inst: VehicleInstance): object {
  let bySlot = anim.personTokens.get(inst.leg)
  if (!bySlot) {
    bySlot = new Map()
    anim.personTokens.set(inst.leg, bySlot)
  }
  const key = inst.slotKey ?? 0
  let token = bySlot.get(key)
  if (!token) {
    token = {}
    bySlot.set(key, token)
  }
  return token
}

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
      id: `${flatId}-dots`,
      type: 'circle',
      source,
      filter: DOT_VEHICLE,
      paint: {
        'circle-radius': 4.5,
        'circle-color': ['get', 'color'] as maplibregl.ExpressionSpecification,
        'circle-opacity': ['get', 'opacity'] as maplibregl.ExpressionSpecification,
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1.5,
        'circle-stroke-opacity': ['get', 'opacity'] as maplibregl.ExpressionSpecification,
        'circle-pitch-alignment': 'viewport',
      },
    },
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

export function addVehicleAnimator(map: maplibregl.Map) {
  map.addSource(VEHICLES, { type: 'geojson', data: EMPTY })
  for (const [id, draw] of Object.entries(VEHICLE_SPRITES)) provideImage(map, id, draw, { pixelRatio: VEHICLE_PIXEL_RATIO })
  vehicleLayerPair(VEHICLES, 'trip-vehicles', 'trip-vehicles-upright').forEach((layer) => addLayer(map, layer))

  const anim: Animator = {
    tripLegs: [],
    stageLegs: [],
    trailLegs: [],
    draftLegs: [],
    legs: [],
    instances: [],
    canvasPeople: [],
    personTokens: new WeakMap(),
    lifts: null,
    liftHeights: new WeakMap(),
    smoothSlopes: new WeakMap(),
    has3d: false,
    has2d: false,
    raf: 0,
    lastTs: 0,
    lastPush: 0,
    lastZoom: -1,
    lastPitch: -1,
    lastDt: 0.016,
    moving: false,
    onVisibility: () => {
      if (document.hidden) stop(anim)
      else sync(map, anim)
    },
  }
  animators.set(map, anim)
  mapCanvas(map).add(({ ctx, view, width, height, spot }) => {
    if (!anim.canvasPeople.length || !canAnimate()) return false
    let drew = false
    for (const inst of anim.canvasPeople) {
      const { ground, hidden } = spot(personToken(anim, inst), inst.lon, inst.lat, 25)
      if (hidden) continue
      const p = view.project(inst.lon, inst.lat, ground)
      if (!p || p.x < -40 || p.x > width + 40 || p.y < -10 || p.y > height + 40) continue
      const sprite = personSpriteOf(inst.icon)
      const size = (inst.size / VEHICLE_PIXEL_RATIO) * (0.5 + 0.5 * Math.min(p.scale, 2))
      const w = sprite.width * size
      const h = sprite.height * size
      ctx.globalAlpha = inst.opacity
      ctx.drawImage(sprite, p.x - w / 2, p.y - h, w, h)
      drew = true
    }
    ctx.globalAlpha = 1
    return drew
  })
  document.addEventListener('visibilitychange', anim.onVisibility)
  const offAnimation = onAnimationChange(() => {
    rebuildLegs(anim)
    sync(map, anim)
  })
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
    anim.canvasPeople = []
    removeOverlay(map, anim)
    document.removeEventListener('visibilitychange', anim.onVisibility)
    offAnimation()
    animators.delete(map)
  })
}

/** Layers → Animation: the hikers and skiers have a switch, all that carries them (trains, buses, boats, lifts) another */
function rebuildLegs(anim: Animator) {
  const on = { hikers: animates('hikers'), transport: animates('transport') }
  anim.legs = [...anim.tripLegs, ...anim.stageLegs, ...anim.trailLegs, ...anim.draftLegs].filter((l) => on[l.kind === 'hiker' || l.kind === 'skier' ? 'hikers' : 'transport'])
}

/** Animated vehicles along the picked public transport trip */
export function setTripVehicles(map: maplibregl.Map, track: TripTrack | null) {
  const anim = animators.get(map)
  if (!anim) return
  anim.tripLegs = prepareTripLegs(track)
  rebuildLegs(anim)
  sync(map, anim)
}

/** Animated vehicles and hiker along the selected stage */
export function setStageVehicles(map: maplibregl.Map, features: GeoJSON.Feature<GeoJSON.LineString, { mode: string }>[]) {
  const anim = animators.get(map)
  if (!anim) return
  anim.stageLegs = prepareStageLegs(features)
  rebuildLegs(anim)
  sync(map, anim)
}

/** Animated cross-country skier (or hiker) along the selected winter trail */
export function setTrailVehicles(map: maplibregl.Map, trail: Pick<TrailDetail, 'kind' | 'geometry'> | null) {
  const anim = animators.get(map)
  if (!anim) return
  anim.trailLegs = prepareTrailLegs(trail)
  rebuildLegs(anim)
  sync(map, anim)
}

/** Animated hiker along the open/drawn My Hike */
export function setDraftVehicles(map: maplibregl.Map, line: TrailRoute['geometry'] | null) {
  const anim = animators.get(map)
  if (!anim) return
  anim.draftLegs = prepareDraftLegs(line)
  rebuildLegs(anim)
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

function paddedBounds(map: maplibregl.Map): BBox {
  const b = map.getBounds()
  const padLon = (b.getEast() - b.getWest()) * 0.15
  const padLat = (b.getNorth() - b.getSouth()) * 0.15
  return [b.getWest() - padLon, b.getSouth() - padLat, b.getEast() + padLon, b.getNorth() + padLat]
}

/** Finds a 3D LiftFeature matching a cable leg's endpoints (within ~150 m) so 3D cabins hang on its real cable */
function getLiftCache(leg: PreparedLeg, anim: Animator): LiftHeightCache {
  const existing = anim.liftHeights.get(leg)
  if (existing) return existing
  const lifts = anim.lifts
  let matched: [number, number, number][] | null = null
  if (lifts) {
    const a = leg.coords[0]
    const b = leg.coords[leg.coords.length - 1]
    const near = (p: [number, number], q: [number, number]) => Math.abs(p[0] - q[0]) < 0.0025 && Math.abs(p[1] - q[1]) < 0.002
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
  }
  const entry: LiftHeightCache = { coords: matched }
  anim.liftHeights.set(leg, entry)
  return entry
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
    // Cabins hang downward from Z = 0 (-7.2 m cable car, -4.8 m gondola, -3.8 m chairlift), scaled by worldScale:
    // keep enough ground clearance that the bottom of the cabin never clips below the terrain at any zoom
    const cabinDropM = inst.kind === 'cable_car' ? 7.2 : inst.kind === 'gondola' ? 4.8 : 3.8
    const minClearance = Math.max(22 * TERRAIN.exaggeration, (cabinDropM + 6) * inst.worldScale)
    const minZ = groundZ + minClearance
    const cache = getLiftCache(inst.leg, anim)
    if (cache.coords) return { z: Math.max(minZ, cableHeightM(cache.coords, frac) * TERRAIN.exaggeration + 4 * TERRAIN.exaggeration), slope: 0 }
    // Cache endpoint terrain heights once DEM returns real values (avoid caching null fallbacks before tiles load)
    if (cache.startZ === undefined) {
      const z0 = map.queryTerrainElevation(inst.leg.coords[0])
      if (z0 != null) cache.startZ = z0
    }
    if (cache.endZ === undefined) {
      const z1 = map.queryTerrainElevation(inst.leg.coords[inst.leg.coords.length - 1])
      if (z1 != null) cache.endZ = z1
    }
    const startZ = cache.startZ ?? groundZ
    const endZ = cache.endZ ?? groundZ
    const cableLine = startZ + (endZ - startZ) * frac + minClearance
    return { z: Math.max(minZ, cableLine), slope: 0 }
  }

  // Slight vertical bias keeps ground wheels/shadows cleanly above terrain facets and draped lines
  const liftBias = (terrainOn ? 0.45 * Math.min(inst.worldScale, 4) : 0.2) + (inst.bob ?? 0)
  if (!terrainOn || inst.kind === 'boat') return { z: groundZ + liftBias, slope: 0 }

  // Widen the slope sample window with worldScale and smooth per-slot over time so vehicles glide calmly over DEM crests
  const halfLen = inst.kind === 'hiker' || inst.kind === 'skier'
    ? Math.max(4, 3 * inst.worldScale)
    : Math.max(8, 6 * inst.worldScale)
  const pBack = samplePos(inst.leg, Math.max(0, inst.distM - halfLen))
  const pFwd = samplePos(inst.leg, Math.min(inst.leg.totalM, inst.distM + halfLen))
  const zBack = map.queryTerrainElevation(pBack)
  const zFwd = map.queryTerrainElevation(pFwd)
  const span = Math.min(inst.leg.totalM, inst.distM + halfLen) - Math.max(0, inst.distM - halfLen)
  const targetSlope = zBack != null && zFwd != null && span > 0.5 ? clamp(Math.atan2(zFwd - zBack, span), -0.65, 0.65) : 0
  let legSlopes = anim.smoothSlopes.get(inst.leg)
  if (!legSlopes) {
    legSlopes = new Map()
    anim.smoothSlopes.set(inst.leg, legSlopes)
  }
  const key = inst.slotKey ?? 0
  const prev = legSlopes.get(key) ?? targetSlope
  const alpha = 1 - Math.exp(-Math.max(0.016, anim.lastDt) * 6)
  const slope = prev + (targetSlope - prev) * alpha
  legSlopes.set(key, slope)
  return { z: groundZ + liftBias, slope }
}

function push(map: maplibregl.Map, anim: Animator) {
  const zoom = map.getZoom()
  const pitch = map.getPitch()
  anim.lastZoom = zoom
  anim.lastPitch = pitch
  const bounds = paddedBounds(map)

  // At wide overview zooms (< DOT_ZOOM), always show small crisp colored dots (in both 2D and 3D)
  if (is3dView(map) && zoom >= DOT_ZOOM) {
    clear2d(map, anim)
    const instances = buildVehicles(anim.legs, zoom, bounds, map.getBearing(), true, anim.instances)
    const people: VehicleInstance[] = []
    const vehicles: VehicleInstance[] = []
    for (const inst of instances) {
      if (inst.kind === 'hiker' || inst.kind === 'skier') people.push(inst)
      else vehicles.push(inst)
    }
    const hadPeople = anim.canvasPeople.length > 0
    anim.canvasPeople = people
    if (people.length || hadPeople) mapCanvas(map).draw()
    if (!vehicles.length) {
      removeOverlay(map, anim)
      return
    }
    const center = map.getCenter()
    const origin: [number, number] = [center.lng, center.lat]
    const terrainOn = !!map.getTerrain()
    const scene = buildVehicleMeshScene(vehicles, origin, (inst) => sampleElevation3d(map, anim, terrainOn, inst))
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

  if (anim.canvasPeople.length) {
    anim.canvasPeople = []
    mapCanvas(map).draw()
  }
  removeOverlay(map, anim)
  const features = buildVehicleFeatures(anim.legs, zoom, bounds, map.getBearing())
  if (!features.features.length) return clear2d(map, anim)
  anim.has2d = true
  setData(map, VEHICLES, features)
}

const hasLegs = (anim: Animator) => anim.legs.length > 0

function sync(map: maplibregl.Map, anim: Animator) {
  const enabled = canAnimate()
  const animate = hasLegs(anim) && enabled
  // Hide the static lift dots while animated cabins are riding the cable
  if (map.getLayer('trip-lift')) show(map, 'trip-lift', !(anim.tripLegs.length > 0 && enabled && animates('transport')))
  if (!animate) {
    stop(anim)
    if (anim.canvasPeople.length) {
      anim.canvasPeople = []
      mapCanvas(map).draw()
    }
    removeOverlay(map, anim)
    clear2d(map, anim)
    return
  }
  syncLegScale(anim.legs, map.getZoom(), is3dView(map))
  push(map, anim)
  if (anim.raf || document.hidden || anim.moving) return
  anim.lastTs = performance.now()
  anim.lastPush = anim.lastTs
  const tick = (now: number) => {
    anim.raf = 0
    if (!alive(map) || !hasLegs(anim) || !canAnimate() || anim.moving) return
    const dt = (now - anim.lastTs) / 1000
    anim.lastTs = now
    anim.lastDt = Math.min(dt, 0.1)
    const zoom = map.getZoom()
    const pitch = map.getPitch()
    const is3d = is3dView(map)
    stepLegs(anim.legs, dt, zoom, is3d)
    const cameraMoved = !isPhone() && (Math.abs(zoom - anim.lastZoom) > 0.08 || Math.abs(pitch - anim.lastPitch) > 1.5)
    if (now - anim.lastPush >= frameMs(is3d) || cameraMoved) {
      anim.lastPush = now
      push(map, anim)
    }
    if (hasLegs(anim) && canAnimate() && !document.hidden && !anim.moving) anim.raf = requestAnimationFrame(tick)
  }
  anim.raf = requestAnimationFrame(tick)
}
