// Calm animated Swiss alpine wildlife (deer, ibex, chamois, marmots) wandering strictly inside FOEN wildlife areas.
// Pure geometry and simulation: ray-cast point-in-polygon (respecting holes), deterministic seeding per area so
// animals stay put across re-fetches, peaceful grazing pauses between slow walks, and crisp dot mode below DOT_ZOOM.

import type { WildlifeArea } from '../data_providers/geoadmin/types'
import type { BBox, LonLat } from '../data_providers/swisstopo/types'
import { DOT_ZOOM } from './tripVehicles'

export type AnimalKind = 'deer' | 'ibex' | 'chamois' | 'marmot' | 'dog'

export type AnimalIcon =
  | 'wildlife-deer-r0'
  | 'wildlife-deer-r1'
  | 'wildlife-deer-l0'
  | 'wildlife-deer-l1'
  | 'wildlife-ibex-r0'
  | 'wildlife-ibex-r1'
  | 'wildlife-ibex-l0'
  | 'wildlife-ibex-l1'
  | 'wildlife-chamois-r0'
  | 'wildlife-chamois-r1'
  | 'wildlife-chamois-l0'
  | 'wildlife-chamois-l1'
  | 'wildlife-marmot-r0'
  | 'wildlife-marmot-r1'
  | 'wildlife-marmot-l0'
  | 'wildlife-marmot-l1'
  | 'wildlife-dog-r0'
  | 'wildlife-dog-r1'
  | 'wildlife-dog-l0'
  | 'wildlife-dog-l1'

export type AnimalProps = {
  icon: AnimalIcon
  opacity: number
}

export type AnimalCollection = GeoJSON.FeatureCollection<GeoJSON.Point, AnimalProps>

export type WildlifeAnimal = {
  kind: AnimalKind
  area: WildlifeArea
  polygonIndex: number
  lon: number
  lat: number
  targetLon: number
  targetLat: number
  /** Remaining graze/pause time in seconds (> 0 means standing peacefully) */
  dwellSec: number
  /** Walking speed in metres/second */
  speedMps: number
  /** Stride cycle phase (radians) */
  stride: number
  /** Screen-space facing direction (left/right hysteresis) */
  facingLeft: boolean
  /** Deterministic PRNG state for repeatable calm wandering */
  rng: number
}

/** Earth-scale constants matching tripVehicles.ts */
const METRES_PER_DEG_LAT = 111_320

export const WILDLIFE_SPECIES: readonly AnimalKind[] = ['deer', 'ibex', 'chamois', 'marmot']
export const DOG_SPECIES: readonly AnimalKind[] = ['dog']

/** Fast deterministic PRNG (mulberry32 step) */
function nextRand(state: number): [number, number] {
  let t = (state + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  const val = ((t ^ (t >>> 14)) >>> 0) / 4294967296
  return [val, t >>> 0]
}

/** Ray-casting test whether `(lon, lat)` lies inside a closed ring */
export function pointInRing(lon: number, lat: number, ring: readonly LonLat[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1]
    const xj = ring[j][0], yj = ring[j][1]
    const intersect = (yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi
    if (intersect) inside = !inside
  }
  return inside
}

/** True when `(lon, lat)` is inside `polygon`'s outer ring and outside all of its holes */
export function pointInPolygon(lon: number, lat: number, polygon: readonly (readonly LonLat[])[]): boolean {
  if (!polygon.length || !pointInRing(lon, lat, polygon[0])) return false
  for (let h = 1; h < polygon.length; h++) {
    if (pointInRing(lon, lat, polygon[h])) return false
  }
  return true
}

/** True when `(lon, lat)` lies inside any polygon of `area` */
export function pointInArea(lon: number, lat: number, area: WildlifeArea): boolean {
  for (const poly of area.polygons) {
    if (pointInPolygon(lon, lat, poly)) return true
  }
  return false
}

function ringBBox(ring: readonly LonLat[]): BBox {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity
  for (const [lon, lat] of ring) {
    if (lon < west) west = lon
    if (lon > east) east = lon
    if (lat < south) south = lat
    if (lat > north) north = lat
  }
  return [west, south, east, north]
}

function pickPointInPolygon(poly: readonly (readonly LonLat[])[], bbox: BBox, rng: number): { point: LonLat | null; rng: number } {
  const [west, south, east, north] = bbox
  const spanLon = east - west
  const spanLat = north - south
  if (spanLon <= 0 || spanLat <= 0) return { point: null, rng }
  let r = rng
  for (let attempt = 0; attempt < 24; attempt++) {
    let u: number, v: number
    ;[u, r] = nextRand(r)
    ;[v, r] = nextRand(r)
    const lon = west + u * spanLon
    const lat = south + v * spanLat
    if (pointInPolygon(lon, lat, poly)) return { point: [lon, lat], rng: r }
  }
  return { point: null, rng: r }
}

function largestPolygonIndex(area: WildlifeArea): number {
  let best = 0
  let bestArea = -1
  for (let i = 0; i < area.polygons.length; i++) {
    const outer = area.polygons[i][0]
    if (!outer || outer.length < 3) continue
    const [w, s, e, n] = ringBBox(outer)
    const a = (e - w) * (n - s)
    if (a > bestArea) {
      bestArea = a
      best = i
    }
  }
  return best
}

/** Deterministically spawns 1–`maxPerArea` alpine animals strictly inside `area`'s largest polygon */
export function seedAnimals(area: WildlifeArea, maxPerArea = 3, species: readonly AnimalKind[] = WILDLIFE_SPECIES): WildlifeAnimal[] {
  const polygonIndex = largestPolygonIndex(area)
  const poly = area.polygons[polygonIndex]
  if (!poly || !poly[0] || poly[0].length < 3 || !species.length) return []
  const bbox = ringBBox(poly[0])
  const cosLat = Math.cos((((bbox[1] + bbox[3]) * 0.5) * Math.PI) / 180)
  const approxW = (bbox[2] - bbox[0]) * METRES_PER_DEG_LAT * cosLat
  const approxH = (bbox[3] - bbox[1]) * METRES_PER_DEG_LAT
  const approxSize = Math.hypot(approxW, approxH)
  if (approxSize < 120) return []

  const count = Math.max(1, Math.min(maxPerArea, Math.round(approxSize / 1200) + 1))
  const out: WildlifeAnimal[] = []
  let rng = (area.id * 2654435761) >>> 0

  for (let i = 0; i < count; i++) {
    const start = pickPointInPolygon(poly, bbox, rng)
    rng = start.rng
    if (!start.point) continue
    let sRand: number, dRand: number, fRand: number
    ;[sRand, rng] = nextRand(rng)
    ;[dRand, rng] = nextRand(rng)
    ;[fRand, rng] = nextRand(rng)
    const kind = species[(area.id + i + Math.floor(sRand * species.length)) % species.length]
    const target = pickPointInPolygon(poly, bbox, rng)
    rng = target.rng
    out.push({
      kind,
      area,
      polygonIndex,
      lon: start.point[0],
      lat: start.point[1],
      targetLon: target.point ? target.point[0] : start.point[0],
      targetLat: target.point ? target.point[1] : start.point[1],
      dwellSec: dRand * 3.5,
      speedMps: kind === 'marmot' ? 1.8 : kind === 'dog' ? 3.8 : 3.2,
      stride: fRand * Math.PI * 2,
      facingLeft: fRand < 0.5,
      rng,
    })
  }
  return out
}

function chooseNextTarget(a: WildlifeAnimal): void {
  const poly = a.area.polygons[a.polygonIndex]
  if (!poly || !poly[0]) return
  const cosLat = Math.cos((a.lat * Math.PI) / 180)
  // Pick a calm nearby point (up to ~280 m) strictly inside the same wildlife area polygon
  for (let attempt = 0; attempt < 16; attempt++) {
    let angR: number, distR: number
    ;[angR, a.rng] = nextRand(a.rng)
    ;[distR, a.rng] = nextRand(a.rng)
    const angle = angR * Math.PI * 2
    const distM = 40 + distR * 240
    const nextLon = a.lon + (Math.cos(angle) * distM) / (METRES_PER_DEG_LAT * cosLat)
    const nextLat = a.lat + (Math.sin(angle) * distM) / METRES_PER_DEG_LAT
    if (pointInPolygon(nextLon, nextLat, poly)) {
      a.targetLon = nextLon
      a.targetLat = nextLat
      return
    }
  }
  a.targetLon = a.lon
  a.targetLat = a.lat
}

/** Advances every animal peacefully: grazes while dwelling, walks slowly inside its own polygon otherwise.
 *  Returns true if any animal moved or changed walking/grazing state so callers can skip idle map redraws. */
export function stepAnimals(animals: readonly WildlifeAnimal[], dtSec: number): boolean {
  const dt = Math.max(0, Math.min(dtSec, 0.1))
  if (dt <= 0) return false
  let changed = false

  for (const a of animals) {
    if (a.dwellSec > 0) {
      a.dwellSec -= dt
      if (a.dwellSec <= 0) {
        chooseNextTarget(a)
        changed = true
      }
      continue
    }

    const cosLat = Math.cos((a.lat * Math.PI) / 180)
    const dxM = (a.targetLon - a.lon) * METRES_PER_DEG_LAT * cosLat
    const dyM = (a.targetLat - a.lat) * METRES_PER_DEG_LAT
    const distM = Math.hypot(dxM, dyM)
    const stepM = a.speedMps * dt

    if (distM <= stepM + 1) {
      let dwellR: number
      ;[dwellR, a.rng] = nextRand(a.rng)
      a.lon = a.targetLon
      a.lat = a.targetLat
      a.dwellSec = 2.0 + dwellR * 4.5
      changed = true
      continue
    }

    const t = stepM / distM
    const nextLon = a.lon + (a.targetLon - a.lon) * t
    const nextLat = a.lat + (a.targetLat - a.lat) * t
    const poly = a.area.polygons[a.polygonIndex]

    // Strict containment guard: never step outside the wildlife area polygon (even across concave notches)
    if (!poly || !pointInPolygon(nextLon, nextLat, poly)) {
      let dwellR: number
      ;[dwellR, a.rng] = nextRand(a.rng)
      a.dwellSec = 1.2 + dwellR * 2.5
      chooseNextTarget(a)
      changed = true
      continue
    }

    // Dead-band facing hysteresis so vertical walks don't rapidly flip left/right
    if (Math.abs(dxM) > Math.abs(dyM) * 0.25) {
      a.facingLeft = dxM < 0
    }
    a.lon = nextLon
    a.lat = nextLat
    a.stride = (a.stride + dt * 3.8) % (Math.PI * 2)
    changed = true
  }
  return changed
}

const inBounds = (lon: number, lat: number, b: BBox) => lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3]

/** Builds the GeoJSON point collection for MapLibre wildlife sprite layer (hidden below DOT_ZOOM) */
export function buildAnimalFeatures(
  animals: readonly WildlifeAnimal[],
  zoom: number,
  bounds?: BBox,
  mapBearing = 0,
): AnimalCollection {
  if (zoom < DOT_ZOOM) return { type: 'FeatureCollection', features: [] }
  const features: AnimalCollection['features'] = []
  const rad = (mapBearing * Math.PI) / 180
  const cosB = Math.cos(rad)
  const sinB = Math.sin(rad)

  for (let i = 0; i < animals.length; i++) {
    const a = animals[i]
    if (bounds && !inBounds(a.lon, a.lat, bounds)) continue
    // Adjust facing direction when the map is rotated
    const dx = a.targetLon - a.lon
    const dy = a.targetLat - a.lat
    const screenDx = dx * cosB - dy * sinB
    const left = a.dwellSec > 0 || Math.abs(screenDx) < 1e-6 ? a.facingLeft : screenDx < 0
    const frame = a.dwellSec > 0 ? '0' : Math.sin(a.stride) >= 0 ? '0' : '1'
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [a.lon, a.lat] },
      properties: {
        icon: `wildlife-${a.kind}-${left ? 'l' : 'r'}${frame}` as AnimalIcon,
        opacity: 1,
      },
    })
  }
  return { type: 'FeatureCollection', features }
}
