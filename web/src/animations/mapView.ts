// Where a point of the world is on the screen, its altitude included, and whether a mountain hides it: what a canvas
// over the map needs to draw things flying or standing in 3D without the map drawing itself again. MapLibre's own
// project() only knows points on the ground. The same camera as MapLibre's (camera/mercator_camera_math.ts).

import type * as maplibregl from 'maplibre-gl'

const TILE = 512
const EARTH_CIRCUMFERENCE = 2 * Math.PI * 6371008.8
const RAD = Math.PI / 180
const mercatorX = (lon: number) => (lon + 180) / 360
const mercatorY = (lat: number) => (1 - Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / Math.PI) / 2
const lonOf = (x: number) => x * 360 - 180
const latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / RAD

// The way to the camera is looked at from here out to there, in ever longer steps
const FIRST_STEP_M = 120
const LAST_STEP_M = 25_000
const STEP_GROWTH = 1.35
/** Nothing in the Alps is higher, the 3D terrain's exaggeration included: past it the way is clear */
const HIGHEST_M = 5900
/** The ground may be this much over the line without hiding: the terrain's own coarseness */
const TOLERANCE_M = 15

export type ScreenPoint = { x: number; y: number; /** 1 at the map's centre, less further away */ scale: number }

export type MapCamera = {
  lon: number
  lat: number
  zoom: number
  bearing: number
  pitch: number
  /** The ground's height at the centre (0 without terrain) */
  elevation: number
  /** The vertical field of view (degrees) */
  fov: number
  width: number
  height: number
  /** How far the centre is from the middle of the screen (the map's padding) */
  offset: [number, number]
}

export type MapView = {
  /** Tells one camera from another */
  key: string
  /** Metres to pixels at the centre */
  pixelsPerMetre: number
  /** null behind the camera */
  project: (lon: number, lat: number, altitude: number) => ScreenPoint | null
  /** Whether the ground stands between a point and the camera; `ground` gives its height, null where unknown */
  hidden: (lon: number, lat: number, altitude: number, ground: (lon: number, lat: number) => number | null) => boolean
}

export function cameraOf(map: maplibregl.Map, width: number, height: number): MapCamera {
  const { lng, lat } = map.getCenter()
  const p = map.getPadding()
  return {
    lon: lng, lat, zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(),
    elevation: map.getTerrain() ? map.getCenterElevation() : 0,
    fov: map.getVerticalFieldOfView(), width, height,
    offset: [((p.left ?? 0) - (p.right ?? 0)) / 2, ((p.top ?? 0) - (p.bottom ?? 0)) / 2],
  }
}

export function mapView(c: MapCamera): MapView {
  const world = TILE * 2 ** c.zoom
  const cx = mercatorX(c.lon) * world
  const cy = mercatorY(c.lat) * world
  const pixelsPerMetre = world / (EARTH_CIRCUMFERENCE * Math.cos(c.lat * RAD))
  const sinB = Math.sin(c.bearing * RAD), cosB = Math.cos(c.bearing * RAD)
  const sinP = Math.sin(c.pitch * RAD), cosP = Math.cos(c.pitch * RAD)
  const distance = c.height / 2 / Math.tan((c.fov * RAD) / 2)
  const midX = c.width / 2 + c.offset[0]
  const midY = c.height / 2 + c.offset[1]
  // The camera, from the centre: pixels east, south and up
  const eyeX = -distance * sinP * sinB
  const eyeY = distance * sinP * cosB
  const eyeZ = distance * cosP

  return {
    key: [c.lon, c.lat, c.zoom, c.bearing, c.pitch, c.elevation, c.width, c.height, ...c.offset].join(),
    pixelsPerMetre,
    project(lon, lat, altitude) {
      const x = mercatorX(lon) * world - cx
      const y = mercatorY(lat) * world - cy
      const z = (altitude - c.elevation) * pixelsPerMetre
      const right = x * cosB + y * sinB
      const back = y * cosB - x * sinB
      const depth = distance - (back * sinP + z * cosP)
      if (depth <= distance * 0.01) return null
      const scale = distance / depth
      return { x: midX + right * scale, y: midY + (back * cosP - z * sinP) * scale, scale }
    },
    hidden(lon, lat, altitude, ground) {
      if (c.pitch < 1) return false
      const x = mercatorX(lon) * world - cx
      const y = mercatorY(lat) * world - cy
      const z = (altitude - c.elevation) * pixelsPerMetre
      const dx = eyeX - x, dy = eyeY - y, dz = eyeZ - z
      const flatM = Math.hypot(dx, dy) / pixelsPerMetre
      for (let m = FIRST_STEP_M; m < Math.min(flatM, LAST_STEP_M); m *= STEP_GROWTH) {
        const t = m / flatM
        const height = (z + dz * t) / pixelsPerMetre + c.elevation
        if (height > HIGHEST_M) return false
        const g = ground(lonOf((x + dx * t + cx) / world), latOf((y + dy * t + cy) / world))
        if (g != null && g > height + TOLERANCE_M) return true
      }
      return false
    },
  }
}
