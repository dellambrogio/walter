// Soaring Swiss alpine birds (golden eagles & alpine choughs) circling thermal updrafts around summits near the hikes (birdSites.ts).
// Pure simulation: zero API calls, zero allocations per step, deterministic orbits.

import type { BBox } from '../data_providers/swisstopo/types'
import { FAR_SITES, NEAR_SITES } from './birdSites'

export type BirdKind = 'eagle' | 'chough'

export type AlpineBird = {
  kind: BirdKind
  /** The zoom it's shown from */
  minZoom: number
  centerLon: number
  centerLat: number
  cosLat: number
  /** Orbit radius in metres */
  radiusM: number
  /** Elongation ratio (1 = circle, >1 = gentle oval thermal) */
  aspect: number
  /** Orbit rotation angle (radians) */
  tilt: number
  /** Current orbital angle (radians) */
  angle: number
  /** Angular speed (rad/sec; negative = counter-clockwise) */
  omega: number
  /** Current wing flap phase (radians) */
  flap: number
  /** Current position (updated in place by stepBirds for zero allocations) */
  lon: number
  lat: number
  /** Current heading on screen/compass (radians, 0 = east, CCW) */
  heading: number
}

const METRES_PER_DEG_LAT = 111_320

/** Minimum zoom level at which birds appear (keeps wide country view clean) */
export const MIN_BIRD_ZOOM = 10.5

/** The summits between the widely spread ones join from here */
export const MORE_BIRDS_ZOOM = 12

/** Creates deterministic soaring eagles and cohesive alpine chough flocks/swarms circling the Swiss peaks */
export function createAlpineBirds(): AlpineBird[] {
  const out: AlpineBird[] = []
  const sites = [...FAR_SITES, ...NEAR_SITES]
  for (let i = 0; i < sites.length; i++) {
    const [lon, lat] = sites[i]
    const minZoom = i < FAR_SITES.length ? MIN_BIRD_ZOOM : MORE_BIRDS_ZOOM
    const cosLat = Math.cos((lat * Math.PI) / 180)
    const dir = i % 2 === 0 ? 1 : -1

    // 1–2 majestic golden eagles soaring high on wide thermals
    const eagles = i % 3 === 0 ? 2 : 1
    for (let e = 0; e < eagles; e++) {
      const seed = (i * 31 + e * 17) % 100
      const radiusM = 580 + (seed % 320)
      const speed = 19 + (seed % 6)
      const bird: AlpineBird = {
        kind: 'eagle',
        minZoom,
        centerLon: lon + ((seed % 7) - 3) * 0.0022,
        centerLat: lat + ((seed % 5) - 2) * 0.0016,
        cosLat,
        radiusM,
        aspect: 1.0 + (seed % 5) * 0.07,
        tilt: (seed * 0.13) % Math.PI,
        angle: (e * Math.PI + i * 0.9) % (Math.PI * 2),
        omega: (speed / radiusM) * dir,
        flap: seed * 0.4,
        lon,
        lat,
        heading: 0,
      }
      updateBirdPos(bird)
      out.push(bird)
    }

    // Cohesive alpine chough swarm (6–9 birds flying together in the same thermal direction)
    const swarmSize = 6 + (i % 4)
    const baseAngle = (i * 1.7) % (Math.PI * 2)
    const baseRadius = 290 + ((i * 29) % 170)
    const swarmTilt = ((i * 19) % 100) * 0.031
    const swarmSpeed = 16 + (i % 4)
    const swarmCenterLon = lon + (((i * 13) % 7) - 3) * 0.0018
    const swarmCenterLat = lat + (((i * 7) % 5) - 2) * 0.0013
    for (let k = 0; k < swarmSize; k++) {
      const seed = (i * 43 + k * 23) % 100
      const radiusM = baseRadius + (k - swarmSize / 2) * 26 + ((seed % 11) - 5) * 6
      const bird: AlpineBird = {
        kind: 'chough',
        minZoom: k % 3 === 0 ? minZoom : MORE_BIRDS_ZOOM, // further out the whole flock would be one blot
        centerLon: swarmCenterLon + ((seed % 5) - 2) * 0.0005,
        centerLat: swarmCenterLat + ((seed % 5) - 2) * 0.0004,
        cosLat,
        radiusM: Math.max(140, radiusM),
        aspect: 1.12 + ((seed % 5) - 2) * 0.04,
        tilt: swarmTilt + ((seed % 5) - 2) * 0.06,
        // Clustered close in phase so the flock travels visibly together across the peak
        angle: baseAngle + (k - swarmSize / 2) * 0.16 + ((seed % 7) - 3) * 0.03,
        omega: (swarmSpeed / Math.max(140, radiusM)) * dir,
        flap: k * 0.85 + seed * 0.1,
        lon,
        lat,
        heading: 0,
      }
      updateBirdPos(bird)
      out.push(bird)
    }
  }
  return out
}

function updateBirdPos(b: AlpineBird): void {
  const rx = b.radiusM * b.aspect
  const ry = b.radiusM
  const lx = rx * Math.cos(b.angle)
  const ly = ry * Math.sin(b.angle)
  const ct = Math.cos(b.tilt)
  const st = Math.sin(b.tilt)
  const dxM = lx * ct - ly * st
  const dyM = lx * st + ly * ct
  b.lon = b.centerLon + dxM / (METRES_PER_DEG_LAT * b.cosLat)
  b.lat = b.centerLat + dyM / METRES_PER_DEG_LAT

  // Tangent velocity vector for heading
  const vx = -rx * Math.sin(b.angle) * b.omega
  const vy = ry * Math.cos(b.angle) * b.omega
  const wx = vx * ct - vy * st
  const wy = vx * st + vy * ct
  b.heading = Math.atan2(wy, wx)
}

/** Advances every bird along its thermal orbit (in-place, zero allocations) */
export function stepBirds(birds: readonly AlpineBird[], dtSec: number): void {
  const dt = Math.max(0, Math.min(dtSec, 0.1))
  if (dt <= 0) return
  for (let i = 0; i < birds.length; i++) {
    const b = birds[i]
    b.angle = (b.angle + b.omega * dt) % (Math.PI * 2)
    b.flap = (b.flap + dt * (b.kind === 'eagle' ? 3.6 : 8.5)) % (Math.PI * 2)
    updateBirdPos(b)
  }
}

export const birdInBounds = (b: AlpineBird, bounds: BBox) =>
  b.lon >= bounds[0] && b.lon <= bounds[2] && b.lat >= bounds[1] && b.lat <= bounds[3]
