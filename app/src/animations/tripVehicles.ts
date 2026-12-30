// Miniature transit vehicles, hikers and cross-country skiers moving along the selected route's tracks and trails.
// Pure geometry and motion: precomputes cumulative distances once per leg, steps each leg smoothly at a zoom-aware
// screen speed (no jumps on zoom), scales from a compact minimum size when zoomed out up to natural real-world size
// when zoomed in, and outputs both 2D GeoJSON points and 3D instance poses.

import type { TripTrack } from '../data_providers/opentransportdata/api'
import type { BBox, LonLat } from '../data_providers/swisstopo/types'

export type VehicleKind =
  | 'train'
  | 'tram'
  | 'bus'
  | 'cable_car'
  | 'gondola'
  | 'chairlift'
  | 'funicular'
  | 'boat'
  | PersonKind

/** Who goes along a route by themselves, as small standing figures */
export type PersonKind = 'hiker' | 'skier' | RiderKind
/** On SchweizMobil's cycling, mountain bike and skating routes */
export type RiderKind = 'cyclist' | 'biker' | 'skater'
export const isPerson = (kind: VehicleKind): kind is PersonKind => kind === 'hiker' || kind === 'skier' || kind === 'cyclist' || kind === 'biker' || kind === 'skater'

/** On a bike: a model standing on the road, turned the way it goes, in 3D and on the flat map (bikeSprites.ts). Who is on foot, skis or
 *  skates is a figure seen from the side */
export type BikeKind = 'cyclist' | 'biker'
/** A bike's pictures on the flat map: this many ways round, and steps of the pedals */
export const HEADINGS = 36
export const BIKE_STEPS = 6
export const onBike = (kind: VehicleKind): kind is BikeKind => kind === 'cyclist' || kind === 'biker'

export type BikeIcon = `vehicle-${BikeKind}-${number}-${number}`
export type VehicleIcon =
  | 'vehicle-train-head'
  | 'vehicle-train-car'
  | 'vehicle-tram-head'
  | 'vehicle-tram-car'
  | 'vehicle-bus'
  | 'vehicle-cable-car'
  | 'vehicle-gondola'
  | 'vehicle-chairlift'
  | 'vehicle-funicular'
  | 'vehicle-boat'
  | `vehicle-${Exclude<PersonKind, BikeKind>}-${'l' | 'r'}${0 | 1}`
  | BikeIcon

export type VehicleMeshPart =
  | 'train-head'
  | 'train-car'
  | 'tram-head'
  | 'tram-car'
  | 'bus'
  | 'cable-car'
  | 'gondola'
  | 'chairlift'
  | 'funicular'
  | 'boat'
  | 'hiker'
  | 'skier'
  | BikeKind

export type VehicleAnchor = 'center' | 'top' | 'bottom'

export type VehicleProps = {
  icon: VehicleIcon
  bearing: number
  opacity: number
  /** MapLibre icon-size: readable mini size when zoomed out, natural real-world scale when zoomed in */
  size: number
  /** Upright hanging cabins or standing people (viewport-pitched) vs flat vehicles lying on tracks/roads */
  upright: boolean
  /** MapLibre icon-anchor ('top' for hanging lifts, 'bottom' for hikers/skiers, 'center' for flat vehicles) */
  anchor: VehicleAnchor
  /** True when zoomed far out (< DOT_ZOOM): rendered as a small colored circle instead of a sprite */
  dot: boolean
  /** Signature livery dot color used when zoomed out */
  color: string
}

export type VehicleCollection = GeoJSON.FeatureCollection<GeoJSON.Point, VehicleProps>

/** One active vehicle or person in the current frame, shared by both the 2D symbol renderer and the 3D mesh renderer */
export type VehicleInstance = {
  kind: VehicleKind
  part: VehicleMeshPart
  icon: VehicleIcon
  lon: number
  lat: number
  bearing: number
  opacity: number
  /** 2D MapLibre icon-size */
  size: number
  /** 3D real-world scale multiplier (1.0 = exact natural size in metres; > 1 when zoomed out to stay readable) */
  worldScale: number
  /** Continuous stride phase (radians) for animated 2D/3D hiking & skiing limbs */
  stride: number
  upright: boolean
  anchor: VehicleAnchor
  /** Reference back to its leg and distance for 3D terrain slope & cable height sampling */
  leg: PreparedLeg
  distM: number
  /** Stable per-slot/car key so 3D terrain slope smoothing never mixes multiple vehicles on the same leg */
  slotKey?: number
  /** Subtle 3D pendulum sway (radians) for hanging lift cabins or gentle roll for boats */
  sway?: number
  /** Subtle 3D vertical bob (metres) for boats riding gentle lake swells */
  bob?: number
}

export type PreparedLeg = {
  kind: VehicleKind
  coords: LonLat[]
  /** Cumulative length in metres at each vertex */
  cumM: number[]
  totalM: number
  midLat: number
  cosLat: number
  bbox: BBox
  /** Normalized animation progress in [0, 1), advanced incrementally so zooming never jumps vehicles */
  phase: number
  /** Accumulated stride angle in radians (for hiker/skier limb animation) */
  stride: number
  /** Calm monotonic clock (seconds) for gentle sway/bob physics */
  clock: number
  /** Last screen-space facing direction per slot index (hysteresis prevents flipping near due north/south) */
  facingLeftBySlot: boolean[]
  /** Previous total run distance (metres) so zooming preserves the head position of multi-car trains/trams */
  lastRunM?: number
}

const METRES_PER_DEG_LAT = 111_320
const EARTH_MPP_Z0 = 156_543.03392
const DWELL = 0.12 // fraction of a ping-pong cycle spent paused at each station

/** Maps OJP, stage leg, and trail mode strings to our animated vehicle/activity kinds */
export function vehicleKind(mode: string | null | undefined): VehicleKind | null {
  switch (mode) {
    case 'rail':
    case 'metro':
      return 'train'
    case 'tram':
      return 'tram'
    case 'bus':
    case 'coach':
    case 'trolleyBus':
      return 'bus'
    case 'telecabin':
    case 'cable_car':
    case 'lift':
      return 'cable_car'
    case 'gondola':
      return 'gondola'
    case 'chairlift':
      return 'chairlift'
    case 'funicular':
      return 'funicular'
    case 'water':
    case 'boat':
      return 'boat'
    case 'hiker':
    case 'hike':
      return 'hiker'
    case 'skier':
    case 'ski':
      return 'skier'
    case 'cyclist':
    case 'biker':
    case 'skater':
      return mode
    default:
      return null
  }
}

/** Metres per CSS pixel at a latitude and MapLibre zoom level */
export function metersPerPixel(lat: number, zoom: number): number {
  return (EARTH_MPP_Z0 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom
}

/**
 * Size on screen when zoomed out (icon scale): the same at every zoom, so a train or bus doesn't grow or shrink as you
 * zoom; only once its real size is bigger (zoomed far in) does it grow with the map
 */
export function minIconScale(_zoom: number, kind?: VehicleKind): number {
  if (kind === 'cable_car' || kind === 'gondola' || kind === 'chairlift') return 0.75
  return kind && isPerson(kind) ? 0.9 : 1.0
}

/** Below this zoom level, vehicles render as small colored circles (red, yellow, blue...) instead of detailed sprites/3D models */
export const DOT_ZOOM = 12

/** Signature Swiss livery color for each vehicle kind's zoomed-out dot */
export const VEHICLE_DOT_COLOR: Record<VehicleKind, string> = {
  train: '#eb0000',
  tram: '#0072ce',
  bus: '#ffcc00',
  cable_car: '#111827',
  gondola: '#111827',
  chairlift: '#111827',
  funicular: '#c8102e',
  boat: '#2471b8',
  hiker: '#1b7f5c',
  skier: '#1565c0',
  // their routes' colours (layers/sports.ts)
  cyclist: '#0a78e6',
  biker: '#cc6600',
  skater: '#8a1fe0',
}

/** Natural real-world size (metres) and matching 2D sprite body size (CSS px at icon-size 1) */
const NATURAL_SIZE: Record<VehicleKind, { metres: number; bodyPx: number; minPx3d: number }> = {
  // 3D models are seen tilted, long and thin: bigger than the flat sprites so a train isn't a faint dash zoomed out
  train: { metres: 24, bodyPx: 14.5, minPx3d: 26 },
  tram: { metres: 15, bodyPx: 12, minPx3d: 20 },
  bus: { metres: 12, bodyPx: 14, minPx3d: 22 },
  funicular: { metres: 14, bodyPx: 13, minPx3d: 14 },
  boat: { metres: 36, bodyPx: 13, minPx3d: 24 },
  cable_car: { metres: 5.5, bodyPx: 9, minPx3d: 12 },
  gondola: { metres: 2.8, bodyPx: 6.5, minPx3d: 10 },
  chairlift: { metres: 2.2, bodyPx: 5, minPx3d: 9 },
  hiker: { metres: 1.85, bodyPx: 13, minPx3d: 11 },
  skier: { metres: 2.0, bodyPx: 14, minPx3d: 12 },
  cyclist: { metres: 1.8, bodyPx: 25, minPx3d: 22 },
  biker: { metres: 1.8, bodyPx: 25, minPx3d: 22 },
  skater: { metres: 1.85, bodyPx: 13, minPx3d: 11 },
}

/** Rendered 2D icon-size: readable mini size when zoomed out, scaling up to natural real-world size when zoomed in */
export function vehicleSize(kind: VehicleKind, zoom: number, lat: number): number {
  const { metres, bodyPx } = NATURAL_SIZE[kind]
  const naturalScale = metres / (bodyPx * metersPerPixel(lat, zoom))
  return Math.max(minIconScale(zoom, kind), naturalScale)
}

/** 3D real-world scale multiplier: 1.0 = exact natural size in metres when zoomed in; scales up gently when zoomed out so objects stay visible */
export function vehicleWorldScale(kind: VehicleKind, zoom: number, lat: number): number {
  const { metres, minPx3d } = NATURAL_SIZE[kind]
  const minWorldM = minPx3d * minIconScale(zoom, kind) * metersPerPixel(lat, zoom)
  return Math.max(1, minWorldM / metres)
}

/** Prepares one leg's polyline for fast sampling; returns null if unsupported or degenerate */
export function prepareLeg(mode: string | null | undefined, coordinates: LonLat[], phaseOffset = 0): PreparedLeg | null {
  const kind = vehicleKind(mode)
  if (!kind || coordinates.length < 2) return null
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity
  for (const [lon, lat] of coordinates) {
    if (lon < west) west = lon
    if (lon > east) east = lon
    if (lat < south) south = lat
    if (lat > north) north = lat
  }
  const midLat = (south + north) / 2
  const cosLat = Math.cos((midLat * Math.PI) / 180)
  const cumM = [0]
  for (let i = 1; i < coordinates.length; i++) {
    const dx = (coordinates[i][0] - coordinates[i - 1][0]) * METRES_PER_DEG_LAT * cosLat
    const dy = (coordinates[i][1] - coordinates[i - 1][1]) * METRES_PER_DEG_LAT
    cumM.push(cumM[i - 1] + Math.hypot(dx, dy))
  }
  const totalM = cumM[cumM.length - 1]
  if (totalM < 1) return null
  return {
    kind,
    coords: coordinates,
    cumM,
    totalM,
    midLat,
    cosLat,
    bbox: [west, south, east, north],
    phase: ((phaseOffset % 1) + 1) % 1,
    stride: (phaseOffset * Math.PI * 2) % (Math.PI * 2),
    clock: phaseOffset * 17.3,
    facingLeftBySlot: [],
  }
}

/** Prepares all public transport legs from a TripTrack */
export function prepareTripLegs(track: TripTrack | null): PreparedLeg[] {
  if (!track) return []
  const legs: PreparedLeg[] = []
  for (const f of track.features) {
    if (f.geometry.type !== 'LineString' || f.properties.kind !== 'pt') continue
    const prepared = prepareLeg(f.properties.mode, f.geometry.coordinates as LonLat[], legs.length * 0.37)
    if (prepared) legs.push(prepared)
  }
  return legs
}

/** Prepares legs from GeoJSON LineString features with a `mode` property (stage legs, walked stretches, trails) */
export function prepareStageLegs(features: GeoJSON.Feature<GeoJSON.LineString, { mode: string }>[]): PreparedLeg[] {
  const legs: PreparedLeg[] = []
  for (const f of features) {
    const prepared = prepareLeg(f.properties.mode, f.geometry.coordinates as LonLat[], legs.length * 0.37)
    if (prepared) legs.push(prepared)
  }
  return legs
}

/** Prepares a selected winter trail (cross-country ski trail or sledge run) for animation */
export function prepareTrailLegs(
  trail: { kind: 'ski' | 'sledge'; geometry: { type: 'LineString'; coordinates: [number, number][] } | { type: 'MultiLineString'; coordinates: [number, number][][] } } | null,
): PreparedLeg[] {
  if (!trail) return []
  const mode = trail.kind === 'ski' ? 'skier' : 'hiker'
  const lines = trail.geometry.type === 'LineString' ? [trail.geometry.coordinates] : trail.geometry.coordinates
  const legs: PreparedLeg[] = []
  for (const coords of lines) {
    const prepared = prepareLeg(mode, coords, legs.length * 0.37)
    if (prepared) legs.push(prepared)
  }
  return legs
}

/** Prepares a cycling, mountain bike or skating route's ridden stretches, each start to end */
export function prepareRideLegs(rider: RiderKind, lines: LonLat[][]): PreparedLeg[] {
  return lines.flatMap((line, i) => prepareLeg(rider, line, i * 0.37) ?? [])
}

/** Prepares a My Hike draft line for an animated hiker */
export function prepareDraftLegs(line: { coordinates: [number, number, number][] } | null): PreparedLeg[] {
  if (!line || line.coordinates.length < 2) return []
  const prepared = prepareLeg('hiker', line.coordinates.map(([lon, lat]) => [lon, lat]), 0.15)
  return prepared ? [prepared] : []
}

/** Writes position at `distM` into `out` to avoid allocating temporary [lon, lat] arrays inside pose sampling */
function samplePosInto(leg: PreparedLeg, distM: number, out: [number, number]): void {
  const { coords, cumM, totalM } = leg
  if (distM <= 0) {
    out[0] = coords[0][0]
    out[1] = coords[0][1]
    return
  }
  if (distM >= totalM) {
    const last = coords[coords.length - 1]
    out[0] = last[0]
    out[1] = last[1]
    return
  }
  let lo = 1
  let hi = cumM.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (cumM[mid] < distM) lo = mid + 1
    else hi = mid
  }
  const span = cumM[lo] - cumM[lo - 1]
  const t = span > 0 ? (distM - cumM[lo - 1]) / span : 0
  const a = coords[lo - 1]
  const b = coords[lo]
  out[0] = a[0] + (b[0] - a[0]) * t
  out[1] = a[1] + (b[1] - a[1]) * t
}

const _poseCenter: [number, number] = [0, 0]
const _poseBack: [number, number] = [0, 0]
const _poseFwd: [number, number] = [0, 0]

/** Position at `distM` metres along a prepared leg */
export function samplePos(leg: PreparedLeg, distM: number): LonLat {
  const out: [number, number] = [0, 0]
  samplePosInto(leg, distM, out)
  return out
}

/** Position and chord-smoothed bearing (degrees clockwise from north) at `distM` along a leg */
export function samplePose(leg: PreparedLeg, distM: number, smoothM: number): { lon: number; lat: number; bearing: number } {
  samplePosInto(leg, distM, _poseCenter)
  const w = Math.min(smoothM, leg.totalM * 0.25)
  samplePosInto(leg, Math.max(0, distM - w), _poseBack)
  samplePosInto(leg, Math.min(leg.totalM, distM + w), _poseFwd)
  const dx = (_poseFwd[0] - _poseBack[0]) * METRES_PER_DEG_LAT * leg.cosLat
  const dy = (_poseFwd[1] - _poseBack[1]) * METRES_PER_DEG_LAT
  const bearing = dx === 0 && dy === 0 ? 0 : ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360
  return { lon: _poseCenter[0], lat: _poseCenter[1], bearing }
}

/** Offsets a point laterally by `rightM` metres to the right of `bearing` (degrees clockwise from north) */
function offsetRight(lon: number, lat: number, cosLat: number, bearing: number, rightM: number): LonLat {
  if (rightM === 0) return [lon, lat]
  const rad = (bearing * Math.PI) / 180
  const dlon = (rightM * Math.cos(rad)) / (METRES_PER_DEG_LAT * cosLat)
  const dlat = (-rightM * Math.sin(rad)) / METRES_PER_DEG_LAT
  return [lon + dlon, lat + dlat]
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
/** Quintic easing: zero velocity AND zero acceleration at both ends for calm station stops */
const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const fadeRamp = (value: number, start: number, end: number) => smootherstep(clamp((value - start) / (end - start), 0, 1))

/** Ping-pong curve for aerial tramways and funiculars: dwell at stations, silky ease-in/out between them */
export function pingPong(u: number): { frac: number; dir: 1 | -1; moving: number } {
  const p = ((u % 1) + 1) % 1
  const move = 0.5 - DWELL
  if (p < DWELL) return { frac: 0, dir: 1, moving: 0 }
  if (p < 0.5) {
    const t = (p - DWELL) / move
    return { frac: smootherstep(t), dir: 1, moving: Math.sin(t * Math.PI) }
  }
  if (p < 0.5 + DWELL) return { frac: 1, dir: -1, moving: 0 }
  const t = (p - 0.5 - DWELL) / move
  return { frac: 1 - smootherstep(t), dir: -1, moving: Math.sin(t * Math.PI) }
}

/**
 * Natural speed in metres per second, the most anything moves zoomed in: real average speeds for trains, trams,
 * buses, boats and lifts, whoever goes by themselves (hikers, skiers, cyclists, skaters) at 10 times theirs
 */
export const SPEED_MPS: Record<VehicleKind, number> = {
  train: 25, // ~90 km/h, a regional train between stops
  tram: 6, // ~22 km/h with the stops
  bus: 11, // ~40 km/h, a PostAuto line with its stops
  boat: 6, // ~22 km/h, a lake boat
  cable_car: 8, // an aerial tramway
  funicular: 5,
  gondola: 5,
  chairlift: 2.5,
  hiker: 10 * 1.1, // 4 km/h on foot, 10 times
  skier: 10 * 3.3, // 12 km/h on cross-country skis, 10 times
  // as the routes' times are estimated (ui/rides/rideText.ts, PACE)
  cyclist: 10 * 4.4, // 16 km/h
  biker: 10 * 3.3, // 12 km/h
  skater: 10 * 3.9, // 14 km/h
}

/** Centre-to-centre car spacing in CSS px at icon-size 1 */
const CAR_PITCH_PX: Partial<Record<VehicleKind, number>> = {
  train: 15.5,
  tram: 13,
}

/** Number of cars in a multi-car consist */
const CONSIST_CARS: Partial<Record<VehicleKind, number>> = {
  train: 3,
  tram: 2,
}

/** Minimum chord smoothing window (metres) scaled to each vehicle's body length so corners never snap */
const MIN_SMOOTH_M: Record<VehicleKind, number> = {
  train: 11,
  tram: 7,
  bus: 5.5,
  boat: 14,
  funicular: 7,
  cable_car: 6,
  gondola: 5,
  chairlift: 5,
  hiker: 4,
  skier: 4,
  cyclist: 4,
  biker: 4,
  skater: 4,
}

/** Extra distance (metres) a multi-car consist needs past the leg end; matches both 2D and 3D renderers identically */
function consistExtraM(kind: VehicleKind, zoom: number, lat: number, models3d: boolean): number {
  const cars = CONSIST_CARS[kind]
  if (!cars) return 0
  if (models3d) return (cars - 1) * NATURAL_SIZE[kind].metres * vehicleWorldScale(kind, zoom, lat) * 1.04
  const size = vehicleSize(kind, zoom, lat)
  return (cars - 1) * (CAR_PITCH_PX[kind] ?? 0) * size * metersPerPixel(lat, zoom)
}

/** Advances every leg's phase by `dtSec` at the current zoom (clamped so background-tab resumes never jump) */
/** From this zoom in, everything moves at its natural speed (SPEED_MPS), however far you zoom in */
export const REAL_ZOOM = 16

/** How much faster things go per zoom level out from REAL_ZOOM: more than 2, so they look faster on screen the further out */
export const ZOOM_OUT_SPEEDUP = 2.5

/** Speed in metres per second at `zoom`: natural from REAL_ZOOM in, ZOOM_OUT_SPEEDUP times faster a level further out */
export const legSpeed = (kind: VehicleKind, zoom: number) => SPEED_MPS[kind] * ZOOM_OUT_SPEEDUP ** Math.max(0, REAL_ZOOM - zoom)

/** Rescales normalized `phase` for multi-car consists when zoom or 2D/3D mode changes so heads never jump */
export function syncLegScale(legs: readonly PreparedLeg[], zoom: number, models3d = false): void {
  for (const leg of legs) {
    if (leg.kind !== 'train' && leg.kind !== 'tram') continue
    const runM = leg.totalM + consistExtraM(leg.kind, zoom, leg.midLat, models3d)
    if (leg.lastRunM !== undefined && leg.lastRunM > 0 && leg.lastRunM !== runM) {
      const headDist = leg.phase * leg.lastRunM
      leg.phase = ((headDist / runM) % 1 + 1) % 1
    }
    leg.lastRunM = runM
  }
}

export function stepLegs(legs: PreparedLeg[], dtSec: number, zoom: number, models3d = false): void {
  syncLegScale(legs, zoom, models3d)
  const dt = clamp(dtSec, 0, 0.1)
  if (dt <= 0) return
  for (const leg of legs) {
    const speed = legSpeed(leg.kind, zoom)
    leg.clock = (leg.clock + dt) % 3600
    if (leg.kind === 'cable_car' || leg.kind === 'funicular') {
      // There and back, each way at its speed, with the dwell at the stations on top
      const cycleSec = (2 * leg.totalM) / speed / (1 - 2 * DWELL)
      leg.phase = (leg.phase + dt / cycleSec) % 1
    } else if (leg.kind === 'gondola' || leg.kind === 'chairlift') {
      leg.phase = (leg.phase + (dt * speed) / leg.totalM) % 1
    } else {
      const runM = leg.totalM + consistExtraM(leg.kind, zoom, leg.midLat, models3d)
      leg.phase = (leg.phase + (dt * speed) / runM) % 1
      if (isPerson(leg.kind)) {
        // Calm, natural alpine cadence (avoids frantic flickering on 2-frame 2D sprites)
        const freq = leg.kind === 'hiker' ? 5.4 : leg.kind === 'skater' ? 4.2 : 6.2
        leg.stride = (leg.stride + dt * freq) % (Math.PI * 2)
      }
    }
  }
}

/**
 * Gap between two vehicles (or hikers) on the same leg, in CSS px: about a screen, so a long leg has one in view
 * without convoys. Extra ones fade in as you zoom in, so each stays about a screen from the next
 */
const SCREEN_SPACING_PX = 900

const intersects = (a: BBox, b: BBox) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]
const inBounds = (lon: number, lat: number, b: BBox) => lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3]

/** Calls `emit(phase, alpha, slotIndex)` for binary-subdivision slots around [0, 1) with zero array allocations */
function forEachBinarySlot(
  basePhase: number,
  runPx: number,
  targetSpacingPx: number,
  maxLevel: number,
  emit: (phase: number, alpha: number, slotIndex: number) => void,
): void {
  emit(basePhase, 1, 0)
  let idx = 1
  for (let level = 1; level <= maxLevel; level++) {
    const count = 1 << level
    const spacingPx = runPx / count
    const raw = clamp((spacingPx - targetSpacingPx * 0.7) / (targetSpacingPx * 0.35), 0, 1)
    if (raw <= 0) break
    const alpha = smootherstep(raw)
    for (let k = 1; k < count; k += 2) {
      emit((basePhase + k / count) % 1, alpha, idx++)
    }
  }
}

/** Facing hysteresis dead-band (±14°) prevents hikers/skiers from flipping left/right when walking nearly due north/south */
const FACING_DEADBAND = 14

function resolveFacingLeft(leg: PreparedLeg, slotIndex: number, relBearing: number): boolean {
  let next: boolean
  if (relBearing >= FACING_DEADBAND && relBearing <= 180 - FACING_DEADBAND) next = false
  else if (relBearing >= 180 + FACING_DEADBAND && relBearing <= 360 - FACING_DEADBAND) next = true
  else next = leg.facingLeftBySlot[slotIndex] ?? false
  leg.facingLeftBySlot[slotIndex] = next
  return next
}

/** The walking figure facing the way it goes on screen: `bearing` relative to the map's own (rotated map) */
function personIcon(kind: Exclude<PersonKind, BikeKind>, facingLeft: boolean, stride: number): VehicleIcon {
  const frame = Math.sin(stride) >= 0 ? 0 : 1
  return `vehicle-${kind}-${facingLeft ? 'l' : 'r'}${frame}`
}

const TRAIN_PARTS: readonly { icon: VehicleIcon; part: VehicleMeshPart }[] = [
  { icon: 'vehicle-train-head', part: 'train-head' },
  { icon: 'vehicle-train-car', part: 'train-car' },
  { icon: 'vehicle-train-car', part: 'train-car' },
]
const TRAM_PARTS: readonly { icon: VehicleIcon; part: VehicleMeshPart }[] = [
  { icon: 'vehicle-tram-head', part: 'tram-head' },
  { icon: 'vehicle-tram-car', part: 'tram-car' },
]
const BUS_PARTS: readonly { icon: VehicleIcon; part: VehicleMeshPart }[] = [{ icon: 'vehicle-bus', part: 'bus' }]
const BOAT_PARTS: readonly { icon: VehicleIcon; part: VehicleMeshPart }[] = [{ icon: 'vehicle-boat', part: 'boat' }]

/** Builds the list of active animated instances (vehicles, hikers, skiers) for the current frame and viewport */
export function buildVehicles(
  legs: readonly PreparedLeg[],
  zoom: number,
  bounds?: BBox,
  mapBearing = 0,
  models3d = false,
  out: VehicleInstance[] = [],
): VehicleInstance[] {
  out.length = 0

  for (const leg of legs) {
    if (bounds && !intersects(leg.bbox, bounds)) continue
    const mpp = metersPerPixel(leg.midLat, zoom)
    const legPx = leg.totalM / mpp
    const size = vehicleSize(leg.kind, zoom, leg.midLat)
    const worldScale = vehicleWorldScale(leg.kind, zoom, leg.midLat)
    const smoothM = Math.max(MIN_SMOOTH_M[leg.kind], 5.5 * mpp)

    if (leg.kind === 'cable_car' || leg.kind === 'funicular') {
      const legFade = fadeRamp(legPx, 16, 28)
      if (legFade <= 0.01) continue
      const upright = leg.kind === 'cable_car'
      const icon: VehicleIcon = upright ? 'vehicle-cable-car' : 'vehicle-funicular'
      const part: VehicleMeshPart = upright ? 'cable-car' : 'funicular'
      for (const side of [0, 1] as const) {
        const { frac, dir, moving } = pingPong(leg.phase + side * 0.5)
        const distM = frac * leg.totalM
        const pose = samplePose(leg, distM, smoothM)
        // Cable cars run on parallel tracks; funiculars share one track and veer apart at the midpoint passing loop
        const offsetPx = upright ? 2.6 * size : 2.4 * size * Math.sin(Math.PI * frac) ** 6
        const [lon, lat] = offsetRight(pose.lon, pose.lat, leg.cosLat, pose.bearing, (side === 0 ? 1 : -1) * offsetPx * mpp)
        if (bounds && !inBounds(lon, lat, bounds)) continue
        const bearing = dir > 0 ? pose.bearing : (pose.bearing + 180) % 360
        // Ultra-gentle breeze sway while moving (settles to 0 at station dwell)
        const sway = upright ? Math.sin(leg.clock * 1.35 + side * Math.PI) * 0.03 * moving : 0
        out.push({ kind: leg.kind, part, icon, lon, lat, bearing, opacity: legFade, size, worldScale, stride: 0, upright, anchor: upright ? 'top' : 'center', leg, distM, sway })
      }
      continue
    }

    if (leg.kind === 'gondola' || leg.kind === 'chairlift') {
      const legFade = fadeRamp(legPx, 16, 28)
      if (legFade <= 0.01) continue
      const icon: VehicleIcon = leg.kind === 'gondola' ? 'vehicle-gondola' : 'vehicle-chairlift'
      const part: VehicleMeshPart = leg.kind
      const spacingPx = (leg.kind === 'gondola' ? 54 : 38) * Math.max(1, size * 0.85)
      const offsetM = 2.2 * size * mpp
      forEachBinarySlot(leg.phase, legPx, spacingPx, 1, (phase, alpha, slotIdx) => {
        for (const down of [false, true]) {
          const frac = down ? 1 - phase : phase
          const edge = fadeRamp(Math.min(frac, 1 - frac), 0, 0.05)
          const opacity = alpha * edge * legFade * (down ? 0.78 : 1)
          if (opacity <= 0.02) continue
          const distM = frac * leg.totalM
          const pose = samplePose(leg, distM, smoothM)
          const [lon, lat] = offsetRight(pose.lon, pose.lat, leg.cosLat, pose.bearing, (down ? -1 : 1) * offsetM)
          if (bounds && !inBounds(lon, lat, bounds)) continue
          const bearing = down ? (pose.bearing + 180) % 360 : pose.bearing
          const sway = Math.sin(leg.clock * 1.55 + slotIdx * 1.9 + (down ? Math.PI : 0)) * 0.032
          out.push({ kind: leg.kind, part, icon, lon, lat, bearing, opacity, size, worldScale, stride: 0, upright: true, anchor: 'top', leg, distM, sway })
        }
      })
      continue
    }

    // Hiker, cross-country skier, cyclist, mountain biker or skater along the selected trail, stage or route
    if (isPerson(leg.kind)) {
      const personKind = leg.kind
      const legFade = fadeRamp(legPx, 24, 42)
      if (legFade <= 0.01) continue
      const fadeM = Math.min(leg.totalM * 0.1, 14 * mpp)
      forEachBinarySlot(leg.phase, legPx, SCREEN_SPACING_PX, 10, (phase, alpha, i) => {
        const distM = phase * leg.totalM
        const edge = fadeM > 0 ? fadeRamp(Math.min(distM, leg.totalM - distM), 0, fadeM) : 1
        const opacity = alpha * edge * legFade
        if (opacity <= 0.02) return
        const pose = samplePose(leg, distM, smoothM)
        if (bounds && !inBounds(pose.lon, pose.lat, bounds)) return
        const stride = (leg.stride + i * 1.7) % (Math.PI * 2)
        const relBearing = (((pose.bearing - mapBearing) % 360) + 360) % 360
        if (onBike(personKind)) {
          const icon: BikeIcon = `vehicle-${personKind}-${Math.round((relBearing / 360) * HEADINGS) % HEADINGS}-${Math.floor((stride / (Math.PI * 2)) * BIKE_STEPS) % BIKE_STEPS}`
          out.push({ kind: personKind, part: personKind, icon, lon: pose.lon, lat: pose.lat, bearing: pose.bearing, opacity, size, worldScale, stride, upright: true, anchor: 'center', leg, distM, slotKey: i })
          return
        }
        const facingLeft = resolveFacingLeft(leg, i, relBearing)
        const icon = personIcon(personKind, facingLeft, stride)
        out.push({ kind: personKind, part: personKind === 'skier' ? 'skier' : 'hiker', icon, lon: pose.lon, lat: pose.lat, bearing: pose.bearing, opacity, size, worldScale, stride, upright: true, anchor: 'bottom', leg, distM, slotKey: i })
      })
      continue
    }

    // Flow vehicles: train, tram, bus, boat
    const legFade = fadeRamp(legPx, 22, 38)
    if (legFade <= 0.01) continue
    const dotMode = zoom < DOT_ZOOM
    const fullParts =
      leg.kind === 'train'
        ? TRAIN_PARTS
        : leg.kind === 'tram'
          ? TRAM_PARTS
          : leg.kind === 'bus'
            ? BUS_PARTS
            : BOAT_PARTS
    // When zoomed out to small dots, show one clean dot per train/tram instead of overlapping dots
    const parts = dotMode && fullParts.length > 1 ? fullParts.slice(0, 1) : fullParts
    // Coaches nose to tail: matches stepLegs() via consistExtraM() so 2D & 3D stay locked during zooming
    const extraM = consistExtraM(leg.kind, zoom, leg.midLat, models3d)
    const carGapM = fullParts.length > 1 ? extraM / (fullParts.length - 1) : 0
    const runM = leg.totalM + extraM
    const fadeM = Math.min(leg.totalM * 0.14, Math.max(16 * mpp, extraM * 0.4))
    const isBoat = leg.kind === 'boat'

    forEachBinarySlot(leg.phase, runM / mpp, SCREEN_SPACING_PX, 10, (phase, alpha, slotIdx) => {
      const headDist = phase * runM
      // Emit tail-to-head so the locomotive/front draws on top if cars ever touch on sharp hairpins
      for (let c = parts.length - 1; c >= 0; c--) {
        const distM = headDist - c * carGapM
        if (distM < 0 || distM > leg.totalM) continue
        const edge = fadeM > 0 ? fadeRamp(Math.min(distM, leg.totalM - distM), 0, fadeM) : 1
        const opacity = alpha * edge * legFade
        if (opacity <= 0.02) continue
        const pose = samplePose(leg, distM, smoothM)
        if (bounds && !inBounds(pose.lon, pose.lat, bounds)) continue
        const sway = isBoat ? Math.sin(leg.clock * 0.85) * 0.016 : 0
        const bob = isBoat ? Math.sin(leg.clock * 1.15) * 0.08 : 0
        out.push({
          kind: leg.kind,
          part: parts[c].part,
          icon: parts[c].icon,
          lon: pose.lon,
          lat: pose.lat,
          bearing: pose.bearing,
          opacity,
          size,
          worldScale,
          stride: 0,
          upright: false,
          anchor: 'center',
          leg,
          distM,
          slotKey: slotIdx * 8 + c,
          sway,
          bob,
        })
      }
    })
  }

  return out
}

/** Builds the 2D GeoJSON point collection for MapLibre symbol/circle layers */
export function buildVehicleFeatures(legs: readonly PreparedLeg[], zoom: number, bounds?: BBox, mapBearing = 0): VehicleCollection {
  const dot = zoom < DOT_ZOOM
  const instances = buildVehicles(legs, zoom, bounds, mapBearing)
  const features: VehicleCollection['features'] = new Array(instances.length)
  for (let i = 0; i < instances.length; i++) {
    const v = instances[i]
    features[i] = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [v.lon, v.lat] },
      properties: {
        icon: v.icon,
        bearing: v.upright || dot ? 0 : Math.round(v.bearing * 100) / 100,
        opacity: Math.round(v.opacity * 1000) / 1000,
        size: Math.round(v.size * 1000) / 1000,
        upright: v.upright,
        anchor: v.anchor,
        dot,
        color: VEHICLE_DOT_COLOR[v.kind],
      },
    }
  }
  return { type: 'FeatureCollection', features }
}
