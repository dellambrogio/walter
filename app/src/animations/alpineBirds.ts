// Soaring Swiss alpine birds (golden eagles & alpine choughs) circling thermal updrafts around iconic peaks.
// Pure simulation: zero API calls, zero allocations per step, deterministic orbits.

import type { BBox } from '../data_providers/swisstopo/types'

export type BirdKind = 'eagle' | 'chough'

export type AlpineBird = {
  kind: BirdKind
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

/** Iconic Swiss peaks where golden eagles and alpine choughs soar */
const PEAKS: readonly [lon: number, lat: number][] = [
  [7.6586, 45.9765], // Matterhorn
  [8.0053, 46.5775], // Eiger
  [7.9625, 46.5369], // Jungfrau
  [7.9817, 46.5586], // Mönch
  [8.2554, 46.9793], // Pilatus
  [8.4852, 47.0567], // Rigi
  [8.4378, 46.7720], // Titlis
  [9.3432, 47.2494], // Säntis
  [9.9081, 46.3822], // Piz Bernina
  [7.8669, 45.9367], // Monte Rosa (Dufourspitze)
  [7.7161, 46.1014], // Weisshorn
  [8.1261, 46.5372], // Finsteraarhorn
  [8.1156, 46.6389], // Wetterhorn
  [9.9617, 46.3489], // Piz Palü
  [6.9242, 46.1614], // Dents du Midi
  [8.6889, 47.0297], // Grosser Mythen
  [7.6525, 46.6461], // Niesen
  [7.5375, 46.6939], // Stockhorn
  [8.0469, 46.7872], // Brienzer Rothorn
  [7.8350, 46.5572], // Schilthorn
  [9.9694, 46.4106], // Diavolezza
  [8.9197, 46.2564], // Rheinwaldhorn
  [8.6156, 46.7844], // Tödi
  [9.7239, 46.5206], // Piz Julier
  [8.3486, 46.5975], // Galenstock
  [7.2133, 46.3328], // Diablerets
  [7.5964, 46.4694], // Wildstrubel
  [8.4628, 46.8172], // Uri Rotstock
  [9.3831, 46.9939], // Pizol
  [8.9722, 46.0178], // Monte Generoso
]

/** Creates deterministic soaring eagles and cohesive alpine chough flocks/swarms circling the Swiss peaks */
export function createAlpineBirds(): AlpineBird[] {
  const out: AlpineBird[] = []
  for (let i = 0; i < PEAKS.length; i++) {
    const [lon, lat] = PEAKS[i]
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
