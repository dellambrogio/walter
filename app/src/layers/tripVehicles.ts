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
  | 'hiker'
  | 'skier'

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
  | 'vehicle-hiker-r0'
  | 'vehicle-hiker-r1'
  | 'vehicle-hiker-l0'
  | 'vehicle-hiker-l1'
  | 'vehicle-skier-r0'
  | 'vehicle-skier-r1'
  | 'vehicle-skier-l0'
  | 'vehicle-skier-l1'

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
  return kind === 'hiker' || kind === 'skier' ? 0.9 : 1.0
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

/** Prepares a My Hike draft line for an animated hiker */
export function prepareDraftLegs(line: { coordinates: [number, number, number][] } | null): PreparedLeg[] {
  if (!line || line.coordinates.length < 2) return []
  const prepared = prepareLeg('hiker', line.coordinates.map(([lon, lat]) => [lon, lat]), 0.15)
  return prepared ? [prepared] : []
}

/** Position at `distM` metres along a prepared leg */
export function samplePos(leg: PreparedLeg, distM: number): LonLat {
  const { coords, cumM, totalM } = leg
  if (distM <= 0) return coords[0]
  if (distM >= totalM) return coords[coords.length - 1]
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
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

/** Position and chord-smoothed bearing (degrees clockwise from north) at `distM` along a leg */
export function samplePose(leg: PreparedLeg, distM: number, smoothM: number): { lon: number; lat: number; bearing: number } {
  const [lon, lat] = samplePos(leg, distM)
  const w = Math.min(smoothM, leg.totalM * 0.25)
  const [aLon, aLat] = samplePos(leg, Math.max(0, distM - w))
  const [bLon, bLat] = samplePos(leg, Math.min(leg.totalM, distM + w))
  const dx = (bLon - aLon) * METRES_PER_DEG_LAT * leg.cosLat
  const dy = (bLat - aLat) * METRES_PER_DEG_LAT
  const bearing = dx === 0 && dy === 0 ? 0 : ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360
  return { lon, lat, bearing }
}

/** Offsets a point laterally by `rightM` metres to the right of `bearing` (degrees clockwise from north) */
export function offsetRight(lon: number, lat: number, cosLat: number, bearing: number, rightM: number): LonLat {
  if (rightM === 0) return [lon, lat]
  const rad = (bearing * Math.PI) / 180
  const dlon = (rightM * Math.cos(rad)) / (METRES_PER_DEG_LAT * cosLat)
  const dlat = (-rightM * Math.sin(rad)) / METRES_PER_DEG_LAT
  return [lon + dlon, lat + dlat]
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const smoothstep = (t: number) => t * t * (3 - 2 * t)

/** Ping-pong curve for aerial tramways and funiculars: dwell at stations, smooth ease-in/out between them */
export function pingPong(u: number): { frac: number; dir: 1 | -1 } {
  const p = ((u % 1) + 1) % 1
  const move = 0.5 - DWELL
  if (p < DWELL) return { frac: 0, dir: 1 }
  if (p < 0.5) return { frac: smoothstep((p - DWELL) / move), dir: 1 }
  if (p < 0.5 + DWELL) return { frac: 1, dir: -1 }
  return { frac: 1 - smoothstep((p - 0.5 - DWELL) / move), dir: -1 }
}

/**
 * Natural speed in metres per second, the most anything moves zoomed in: real average speeds for trains, trams,
 * buses, boats and lifts, hikers and cross-country skiers at 10 times theirs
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
}

/** Centre-to-centre car spacing in CSS px at icon-size 1 */
const CAR_PITCH_PX: Partial<Record<VehicleKind, number>> = {
  train: 15.5,
  tram: 13,
}

/** Total length of a multi-car consist in screen pixels */
function consistPx(kind: 'train' | 'tram' | 'bus' | 'boat' | 'hiker' | 'skier', size: number): number {
  if (kind === 'train') return 2 * CAR_PITCH_PX.train! * size
  if (kind === 'tram') return CAR_PITCH_PX.tram! * size
  return 0
}

/** Advances every leg's phase by `dtSec` at the current zoom (clamped so background-tab resumes never jump) */
/** From this zoom in, everything moves at its natural speed (SPEED_MPS), however far you zoom in */
export const REAL_ZOOM = 16

/** How much faster things go per zoom level out from REAL_ZOOM: more than 2, so they look faster on screen the further out */
export const ZOOM_OUT_SPEEDUP = 2.5

/** Speed in metres per second at `zoom`: natural from REAL_ZOOM in, ZOOM_OUT_SPEEDUP times faster a level further out */
export const legSpeed = (kind: VehicleKind, zoom: number) => SPEED_MPS[kind] * ZOOM_OUT_SPEEDUP ** Math.max(0, REAL_ZOOM - zoom)

export function stepLegs(legs: PreparedLeg[], dtSec: number, zoom: number): void {
  const dt = clamp(dtSec, 0, 0.1)
  if (dt <= 0) return
  for (const leg of legs) {
    const speed = legSpeed(leg.kind, zoom)
    if (leg.kind === 'cable_car' || leg.kind === 'funicular') {
      // There and back, each way at its speed, with the dwell at the stations on top
      const cycleSec = (2 * leg.totalM) / speed / (1 - 2 * DWELL)
      leg.phase = (leg.phase + dt / cycleSec) % 1
    } else if (leg.kind === 'gondola' || leg.kind === 'chairlift') {
      leg.phase = (leg.phase + (dt * speed) / leg.totalM) % 1
    } else {
      // The whole consist goes past the end, so the run is the leg plus the train's own length
      const mpp = metersPerPixel(leg.midLat, zoom)
      const runM = leg.totalM + consistPx(leg.kind, vehicleSize(leg.kind, zoom, leg.midLat)) * mpp
      leg.phase = (leg.phase + (dt * speed) / runM) % 1
      if (leg.kind === 'hiker' || leg.kind === 'skier') {
        const freq = leg.kind === 'skier' ? 9.5 : 8.5 // radians/sec (~1.4 strides/sec)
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

/** Binary-subdivision slots around [0, 1): extra ones fade in gently as you zoom in, with zero jumps */
function binarySlots(basePhase: number, runPx: number, targetSpacingPx: number, maxLevel: number): { phase: number; alpha: number }[] {
  const out: { phase: number; alpha: number }[] = [{ phase: basePhase, alpha: 1 }]
  for (let level = 1; level <= maxLevel; level++) {
    const count = 1 << level
    const spacingPx = runPx / count
    const alpha = clamp((spacingPx - targetSpacingPx * 0.7) / (targetSpacingPx * 0.35), 0, 1)
    if (alpha <= 0) break
    for (let k = 1; k < count; k += 2) {
      out.push({ phase: (basePhase + k / count) % 1, alpha })
    }
  }
  return out
}

const intersects = (a: BBox, b: BBox) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]
const inBounds = (lon: number, lat: number, b: BBox) => lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3]

/** The walking figure facing the way it goes on screen: `bearing` relative to the map's own (rotated map) */
function personIcon(kind: 'hiker' | 'skier', bearing: number, stride: number): VehicleIcon {
  const right = bearing < 180
  const frame = Math.sin(stride) >= 0 ? '0' : '1'
  return `vehicle-${kind}-${right ? 'r' : 'l'}${frame}` as VehicleIcon
}

/** Builds the list of active animated instances (vehicles, hikers, skiers) for the current frame and viewport */
export function buildVehicles(legs: readonly PreparedLeg[], zoom: number, bounds?: BBox, mapBearing = 0, models3d = false): VehicleInstance[] {
  const out: VehicleInstance[] = []

  for (const leg of legs) {
    if (bounds && !intersects(leg.bbox, bounds)) continue
    const mpp = metersPerPixel(leg.midLat, zoom)
    const legPx = leg.totalM / mpp
    const size = vehicleSize(leg.kind, zoom, leg.midLat)
    const worldScale = vehicleWorldScale(leg.kind, zoom, leg.midLat)
    const smoothM = Math.max(4, 6 * mpp)

    if (leg.kind === 'cable_car' || leg.kind === 'funicular') {
      if (legPx < 16) continue
      const upright = leg.kind === 'cable_car'
      const icon: VehicleIcon = upright ? 'vehicle-cable-car' : 'vehicle-funicular'
      const part: VehicleMeshPart = upright ? 'cable-car' : 'funicular'
      for (const side of [0, 1] as const) {
        const { frac, dir } = pingPong(leg.phase + side * 0.5)
        const distM = frac * leg.totalM
        const pose = samplePose(leg, distM, smoothM)
        // Cable cars run on parallel tracks; funiculars share one track and veer apart at the midpoint passing loop
        const offsetPx = upright ? 2.6 * size : 2.4 * size * Math.sin(Math.PI * frac) ** 6
        const [lon, lat] = offsetRight(pose.lon, pose.lat, leg.cosLat, pose.bearing, (side === 0 ? 1 : -1) * offsetPx * mpp)
        if (bounds && !inBounds(lon, lat, bounds)) continue
        const bearing = dir > 0 ? pose.bearing : (pose.bearing + 180) % 360
        out.push({ kind: leg.kind, part, icon, lon, lat, bearing, opacity: 1, size, worldScale, stride: 0, upright, anchor: upright ? 'top' : 'center', leg, distM })
      }
      continue
    }

    if (leg.kind === 'gondola' || leg.kind === 'chairlift') {
      if (legPx < 16) continue
      const icon: VehicleIcon = leg.kind === 'gondola' ? 'vehicle-gondola' : 'vehicle-chairlift'
      const part: VehicleMeshPart = leg.kind
      const spacingPx = (leg.kind === 'gondola' ? 54 : 38) * Math.max(1, size * 0.85)
      const slots = binarySlots(leg.phase, legPx, spacingPx, 1) // at most 2 cabins each way
      const offsetM = 2.2 * size * mpp
      for (const { phase, alpha } of slots) {
        for (const down of [false, true]) {
          const frac = down ? 1 - phase : phase
          const edge = clamp(Math.min(frac, 1 - frac) / 0.05, 0, 1)
          const opacity = alpha * edge * (down ? 0.78 : 1)
          if (opacity <= 0.02) continue
          const distM = frac * leg.totalM
          const pose = samplePose(leg, distM, smoothM)
          const [lon, lat] = offsetRight(pose.lon, pose.lat, leg.cosLat, pose.bearing, (down ? -1 : 1) * offsetM)
          if (bounds && !inBounds(lon, lat, bounds)) continue
          const bearing = down ? (pose.bearing + 180) % 360 : pose.bearing
          out.push({ kind: leg.kind, part, icon, lon, lat, bearing, opacity, size, worldScale, stride: 0, upright: true, anchor: 'top', leg, distM })
        }
      }
      continue
    }

    // Hiker and cross-country skier along the selected trail/stage
    if (leg.kind === 'hiker' || leg.kind === 'skier') {
      if (legPx < 24) continue
      const fadeM = Math.min(leg.totalM * 0.1, 14 * mpp)
      const slots = binarySlots(leg.phase, legPx, SCREEN_SPACING_PX, 10) // about one a screen
      for (let i = 0; i < slots.length; i++) {
        const { phase, alpha } = slots[i]
        const distM = phase * leg.totalM
        const edge = fadeM > 0 ? clamp(Math.min(distM, leg.totalM - distM) / fadeM, 0, 1) : 1
        const opacity = alpha * edge
        if (opacity <= 0.02) continue
        const pose = samplePose(leg, distM, smoothM)
        if (bounds && !inBounds(pose.lon, pose.lat, bounds)) continue
        const stride = (leg.stride + i * 1.7) % (Math.PI * 2)
        const icon = personIcon(leg.kind, (((pose.bearing - mapBearing) % 360) + 360) % 360, stride)
        out.push({ kind: leg.kind, part: leg.kind, icon, lon: pose.lon, lat: pose.lat, bearing: pose.bearing, opacity, size, worldScale, stride, upright: true, anchor: 'bottom', leg, distM })
      }
      continue
    }

    // Flow vehicles: train, tram, bus, boat
    if (legPx < 22) continue
    const parts: readonly { icon: VehicleIcon; part: VehicleMeshPart }[] =
      leg.kind === 'train'
        ? [
            { icon: 'vehicle-train-head', part: 'train-head' },
            { icon: 'vehicle-train-car', part: 'train-car' },
            { icon: 'vehicle-train-car', part: 'train-car' },
          ]
        : leg.kind === 'tram'
          ? [
              { icon: 'vehicle-tram-head', part: 'tram-head' },
              { icon: 'vehicle-tram-car', part: 'tram-car' },
            ]
          : leg.kind === 'bus'
            ? [{ icon: 'vehicle-bus', part: 'bus' }]
            : [{ icon: 'vehicle-boat', part: 'boat' }]
    // Coaches nose to tail: the flat sprites' pitch, or the 3D model's own length (bigger zoomed out)
    const carGapM = models3d
      ? NATURAL_SIZE[leg.kind].metres * worldScale * 1.04
      : (CAR_PITCH_PX[leg.kind] ?? 0) * size * mpp
    const extraM = (parts.length - 1) * carGapM
    const runM = leg.totalM + extraM
    const fadeM = Math.min(leg.totalM * 0.14, Math.max(16 * mpp, extraM * 0.4))
    const slots = binarySlots(leg.phase, runM / mpp, SCREEN_SPACING_PX, 10) // about one a screen

    for (const { phase, alpha } of slots) {
      const headDist = phase * runM
      // Emit tail-to-head so the locomotive/front draws on top if cars ever touch on sharp hairpins
      for (let c = parts.length - 1; c >= 0; c--) {
        const distM = headDist - c * carGapM
        if (distM < 0 || distM > leg.totalM) continue
        const edge = fadeM > 0 ? clamp(Math.min(distM, leg.totalM - distM) / fadeM, 0, 1) : 1
        const opacity = alpha * edge
        if (opacity <= 0.02) continue
        const pose = samplePose(leg, distM, smoothM)
        if (bounds && !inBounds(pose.lon, pose.lat, bounds)) continue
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
        })
      }
    }
  }

  return out
}

/** Builds the 2D GeoJSON point collection for MapLibre symbol layers */
export function buildVehicleFeatures(legs: readonly PreparedLeg[], zoom: number, bounds?: BBox, mapBearing = 0): VehicleCollection {
  return {
    type: 'FeatureCollection',
    features: buildVehicles(legs, zoom, bounds, mapBearing).map((v) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [v.lon, v.lat] },
      properties: {
        icon: v.icon,
        bearing: v.upright ? 0 : Math.round(v.bearing * 10) / 10,
        opacity: Math.round(v.opacity * 100) / 100,
        size: Math.round(v.size * 1000) / 1000,
        upright: v.upright,
        anchor: v.anchor,
      },
    })),
  }
}
