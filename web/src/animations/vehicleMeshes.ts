// Procedural low-poly SimCity-style 3D models for Walter's animated vehicles, lifts, hikers and cross-country skiers.
// Every model is built in real-world metres (+X right, +Y forward, +Z up; ground vehicles/people rest on Z = 0,
// hanging lift cabins attach to the cable at Z = 0 and hang into -Z), then packed into flat typed arrays for a single
// WebGL draw call in VehicleMeshLayer.

import type { BikeKind, VehicleInstance, VehicleMeshPart } from './tripVehicles'

type Vec3 = readonly [number, number, number]
type RGBA = readonly [number, number, number, number]

export type VehicleMesh = {
  /** Local vertex positions (metres: +X right, +Y forward, +Z up), 3 floats per vertex */
  positions: Float32Array
  /** Outward face normals, 3 floats per vertex */
  normals: Float32Array
  /** Vertex RGBA colors (0..1), 4 floats per vertex */
  colors: Float32Array
  vertexCount: number
}

/** Packed scene buffers ready for VehicleMeshLayer (COORDINATE_SYSTEM.LNGLAT_OFFSETS) */
export type VehicleScene = {
  origin: [number, number]
  /** Anchor per vertex: [lon - originLon, lat - originLat, zMetres] */
  anchors: Float32Array
  /** Rotated & scaled local offset per vertex in metres: [east, north, up] */
  offsets: Float32Array
  /** Rotated unit normal in ENU per vertex */
  normals: Float32Array
  /** RGBA (0..1) per vertex */
  colors: Float32Array
  /** Vertices in use: the arrays are reused frame to frame and may be longer */
  vertexCount: number
  /** New on every build, so the layer re-uploads even though the arrays are the same ones */
  version: number
}

export type ElevationSample = {
  /** Elevation of the model's origin (ground or aerial cable) in exaggerated map metres */
  z: number
  /** Forward slope angle in radians (positive = climbing uphill); 0 for hanging lifts and boats */
  slope: number
}

// Palette (0..1 RGB)
const WHITE: RGBA = [0.96, 0.97, 0.98, 1]
const SILVER: RGBA = [0.78, 0.82, 0.86, 1]
const RED: RGBA = [0.89, 0.08, 0.12, 1]
const CRIMSON: RGBA = [0.76, 0.08, 0.17, 1]
const DARK: RGBA = [0.12, 0.17, 0.23, 1]
const GLASS: RGBA = [0.16, 0.26, 0.38, 1]
const YELLOW: RGBA = [0.99, 0.79, 0.04, 1]
const TRAM_BLUE: RGBA = [0.04, 0.45, 0.81, 1]
const WATER_BLUE: RGBA = [0.16, 0.46, 0.74, 1]
const SKY_BLUE: RGBA = [0.22, 0.72, 0.96, 1]
const ORANGE: RGBA = [0.91, 0.39, 0.06, 1]
const TEAL: RGBA = [0.11, 0.50, 0.36, 1]
const SKIN: RGBA = [0.95, 0.77, 0.61, 1]
const POLE: RGBA = [0.42, 0.48, 0.54, 1]
const SHADOW: RGBA = [0.05, 0.08, 0.12, 0.28]
const SHADOW_SOFT: RGBA = [0.05, 0.08, 0.12, 0.12]
const WAKE: RGBA = [0.96, 0.99, 1.0, 0.58]
const WAKE_OUTER: RGBA = [0.96, 0.99, 1.0, 0.24]
const HEADLIGHT: RGBA = [1.0, 0.96, 0.72, 1]
const TAILLIGHT: RGBA = [0.92, 0.12, 0.10, 1]
const SNOW_PUFF: RGBA = [0.97, 0.99, 1.0, 0.42]

class Builder {
  private pos: number[] = []
  private nor: number[] = []
  private col: number[] = []

  tri(a: Vec3, b: Vec3, c: Vec3, color: RGBA) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
    let nx = uy * vz - uz * vy
    let ny = uz * vx - ux * vz
    let nz = ux * vy - uy * vx
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len; ny /= len; nz /= len
    for (const p of [a, b, c]) {
      this.pos.push(p[0], p[1], p[2])
      this.nor.push(nx, ny, nz)
      this.col.push(color[0], color[1], color[2], color[3])
    }
  }

  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: RGBA) {
    this.tri(a, b, c, color)
    this.tri(a, c, d, color)
  }

  /** Axis-aligned box from [x0..x1], [y0..y1], [z0..z1] */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: RGBA, topColor = color) {
    const p000: Vec3 = [x0, y0, z0], p100: Vec3 = [x1, y0, z0], p110: Vec3 = [x1, y1, z0], p010: Vec3 = [x0, y1, z0]
    const p001: Vec3 = [x0, y0, z1], p101: Vec3 = [x1, y0, z1], p111: Vec3 = [x1, y1, z1], p011: Vec3 = [x0, y1, z1]
    this.quad(p001, p101, p111, p011, topColor) // +Z top
    this.quad(p010, p110, p100, p000, color) // -Z bottom
    this.quad(p000, p100, p101, p001, color) // -Y back
    this.quad(p110, p010, p011, p111, color) // +Y front
    this.quad(p100, p110, p111, p101, color) // +X right
    this.quad(p010, p000, p001, p011, color) // -X left
  }

  /** Tapered frustum / sloped nose between back rectangle at y0 and front rectangle at y1 */
  taperY(
    y0: number, hw0: number, z0b: number, z0t: number,
    y1: number, hw1: number, z1b: number, z1t: number,
    color: RGBA,
    topColor = color,
  ) {
    const b0: Vec3 = [-hw0, y0, z0b], b1: Vec3 = [hw0, y0, z0b], b2: Vec3 = [hw0, y0, z0t], b3: Vec3 = [-hw0, y0, z0t]
    const f0: Vec3 = [-hw1, y1, z1b], f1: Vec3 = [hw1, y1, z1b], f2: Vec3 = [hw1, y1, z1t], f3: Vec3 = [-hw1, y1, z1t]
    this.quad(b3, b2, f2, f3, topColor) // top slope
    this.quad(f0, f1, b1, b0, color) // bottom
    this.quad(b1, f1, f2, b2, color) // +X right
    this.quad(f0, b0, b3, f3, color) // -X left
    this.quad(f1, f0, f3, f2, color) // front cap
    this.quad(b0, b1, b2, b3, color) // back cap
  }

  /** Thin beam/rod connecting point a to point b with half-thickness r */
  rod(a: Vec3, b: Vec3, r: number, color: RGBA) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const len = Math.hypot(dx, dy, dz) || 1
    // Two perpendicular vectors to (b - a)
    const tx = dx / len, ty = dy / len, tz = dz / len
    const ref: Vec3 = Math.abs(tz) < 0.9 ? [0, 0, 1] : [1, 0, 0]
    let ux = ty * ref[2] - tz * ref[1], uy = tz * ref[0] - tx * ref[2], uz = tx * ref[1] - ty * ref[0]
    const ul = Math.hypot(ux, uy, uz) || 1
    ux = (ux / ul) * r; uy = (uy / ul) * r; uz = (uz / ul) * r
    const vx = (ty * uz - tz * uy), vy = (tz * ux - tx * uz), vz = (tx * uy - ty * ux)
    const ring = (p: Vec3): [Vec3, Vec3, Vec3, Vec3] => [
      [p[0] + ux, p[1] + uy, p[2] + uz],
      [p[0] + vx, p[1] + vy, p[2] + vz],
      [p[0] - ux, p[1] - uy, p[2] - uz],
      [p[0] - vx, p[1] - vy, p[2] - vz],
    ]
    const ra = ring(a), rb = ring(b)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.quad(ra[i], ra[j], rb[j], rb[i], color)
    }
    this.quad(rb[0], rb[1], rb[2], rb[3], color)
  }

  /** Layered soft translucent ground shadow just above Z = 0 for a tactile miniature diorama look */
  shadow(hw: number, hl: number, z = 0.08) {
    this.quad([-hw * 1.18, -hl * 1.1, z - 0.01], [hw * 1.18, -hl * 1.1, z - 0.01], [hw * 1.18, hl * 1.1, z - 0.01], [-hw * 1.18, hl * 1.1, z - 0.01], SHADOW_SOFT)
    this.quad([-hw, -hl, z], [hw, -hl, z], [hw, hl, z], [-hw, hl, z], SHADOW)
  }

  finish(): VehicleMesh {
    return {
      positions: new Float32Array(this.pos),
      normals: new Float32Array(this.nor),
      colors: new Float32Array(this.col),
      vertexCount: this.pos.length / 3,
    }
  }
}

/** SBB locomotive / driving cab (24 m x 3.2 m x 4.1 m) */
function makeTrainHead(): VehicleMesh {
  const b = new Builder()
  b.shadow(2.0, 12.2)
  // Bogies / chassis
  b.box(-1.35, 1.35, -11.4, 9.8, 0.1, 0.85, DARK)
  // Main passenger body
  b.box(-1.6, 1.6, -11.8, 5.8, 0.85, 3.85, WHITE, WHITE)
  // SBB red lower stripe along sides
  b.box(-1.65, 1.65, -11.7, 5.8, 0.9, 1.7, RED)
  // Dark side window band
  b.box(-1.66, 1.66, -11.0, 4.8, 2.05, 3.15, GLASS)
  // Aerodynamic red nose
  b.taperY(5.8, 1.6, 0.85, 3.85, 11.9, 1.05, 0.85, 1.9, RED, RED)
  // Sloped dark cockpit windshield
  b.taperY(5.4, 1.38, 2.55, 3.72, 8.6, 1.15, 2.25, 2.85, GLASS, GLASS)
  // Roof equipment / AC pods & Swiss locomotive pantograph
  b.box(-1.05, 1.05, -9.0, 3.0, 3.85, 4.2, SILVER)
  b.rod([0, -5.8, 4.2], [0, -4.4, 5.1], 0.12, DARK)
  b.rod([-1.0, -4.4, 5.1], [1.0, -4.4, 5.1], 0.1, DARK)
  // Warm front headlights
  b.box(-1.15, -0.65, 11.75, 12.02, 1.15, 1.55, HEADLIGHT)
  b.box(0.65, 1.15, 11.75, 12.02, 1.15, 1.55, HEADLIGHT)
  return b.finish()
}

/** SBB passenger coach (23.6 m x 3.2 m x 4.1 m) */
function makeTrainCar(): VehicleMesh {
  const b = new Builder()
  b.shadow(2.0, 12.0)
  b.box(-1.35, 1.35, -11.2, 11.2, 0.1, 0.85, DARK)
  b.box(-1.6, 1.6, -11.7, 11.7, 0.85, 3.85, WHITE, WHITE)
  b.box(-1.65, 1.65, -11.6, 11.6, 0.9, 1.7, RED)
  b.box(-1.66, 1.66, -10.8, 10.8, 2.05, 3.15, GLASS)
  // Iconic Swiss SBB yellow first-class stripe above window band
  b.box(-1.67, 1.67, -10.8, 10.8, 3.18, 3.38, YELLOW)
  b.box(-1.05, 1.05, -8.5, 8.5, 3.85, 4.15, SILVER)
  // Inter-car rubber bellows / couplers
  b.box(-1.05, 1.05, 11.7, 12.2, 1.0, 3.6, DARK)
  b.box(-1.05, 1.05, -12.2, -11.7, 1.0, 3.6, DARK)
  return b.finish()
}

/** Swiss city tram front car (15 m x 2.6 m x 3.5 m) */
function makeTramHead(): VehicleMesh {
  const b = new Builder()
  b.shadow(1.6, 7.6)
  b.box(-1.1, 1.1, -7.2, 6.8, 0.1, 0.65, DARK)
  b.box(-1.3, 1.3, -7.4, 5.2, 0.65, 3.35, WHITE, WHITE)
  b.box(-1.34, 1.34, -7.3, 5.2, 0.7, 1.75, TRAM_BLUE)
  b.box(-1.35, 1.35, -6.6, 4.6, 1.9, 2.85, GLASS)
  b.taperY(5.2, 1.3, 0.65, 3.35, 7.5, 1.0, 0.65, 2.55, TRAM_BLUE, WHITE)
  b.taperY(5.0, 1.12, 1.9, 3.2, 7.2, 0.95, 1.85, 2.55, GLASS, GLASS)
  // Roof pantograph & warm front headlights
  b.rod([0, -1.5, 3.35], [0, 0.2, 4.2], 0.1, DARK)
  b.rod([-0.9, 0.2, 4.2], [0.9, 0.2, 4.2], 0.1, DARK)
  b.box(-0.95, -0.55, 7.38, 7.6, 0.95, 1.3, HEADLIGHT)
  b.box(0.55, 0.95, 7.38, 7.6, 0.95, 1.3, HEADLIGHT)
  return b.finish()
}

/** Swiss city tram trailer (14.6 m x 2.6 m x 3.4 m) */
function makeTramCar(): VehicleMesh {
  const b = new Builder()
  b.shadow(1.6, 7.4)
  b.box(-1.1, 1.1, -7.0, 7.0, 0.1, 0.65, DARK)
  b.box(-1.3, 1.3, -7.3, 7.3, 0.65, 3.35, WHITE, WHITE)
  b.box(-1.34, 1.34, -7.2, 7.2, 0.7, 1.75, TRAM_BLUE)
  b.box(-1.35, 1.35, -6.5, 6.5, 1.9, 2.85, GLASS)
  b.box(-0.85, 0.85, -4.5, 4.5, 3.35, 3.6, SILVER)
  return b.finish()
}

/** Swiss PostAuto yellow bus (12 m x 2.6 m x 3.2 m) */
function makeBus(): VehicleMesh {
  const b = new Builder()
  b.shadow(1.65, 6.3)
  // Wheels & chassis
  b.box(-1.25, 1.25, -5.4, 5.4, 0.1, 0.65, DARK)
  // Iconic yellow coach body
  b.box(-1.3, 1.3, -5.9, 4.9, 0.65, 3.15, YELLOW, YELLOW)
  // Slightly sloped front cab
  b.taperY(4.9, 1.3, 0.65, 3.15, 6.0, 1.2, 0.65, 2.75, YELLOW, YELLOW)
  // PostAuto red accent band
  b.box(-1.34, 1.34, -5.8, 5.2, 1.0, 1.45, RED)
  // Panoramic windshield & side windows
  b.taperY(4.8, 1.18, 1.7, 3.0, 6.04, 1.12, 1.55, 2.68, GLASS, GLASS)
  b.box(-1.35, 1.35, -5.2, 4.5, 1.75, 2.75, GLASS)
  // Roof AC pod, subtle alpine ski/luggage rack, miniature wheel arches, warm headlights & red tail lights
  b.box(-0.8, 0.8, -2.5, 2.2, 3.15, 3.55, WHITE)
  b.rod([-1.05, -5.2, 3.38], [-1.05, 3.6, 3.38], 0.06, SILVER)
  b.rod([1.05, -5.2, 3.38], [1.05, 3.6, 3.38], 0.06, SILVER)
  b.box(-0.85, 0.85, 5.15, 5.42, 2.72, 2.98, DARK)
  b.box(-1.38, 1.38, 2.8, 4.1, 0.05, 0.85, DARK)
  b.box(-1.38, 1.38, -4.1, -2.8, 0.05, 0.85, DARK)
  b.box(-1.12, -0.68, 5.95, 6.12, 0.92, 1.28, HEADLIGHT)
  b.box(0.68, 1.12, 5.95, 6.12, 0.92, 1.28, HEADLIGHT)
  b.box(-1.12, -0.68, -6.04, -5.88, 0.95, 1.28, TAILLIGHT)
  b.box(0.68, 1.12, -6.04, -5.88, 0.95, 1.28, TAILLIGHT)
  return b.finish()
}

/** Steep alpine funicular carriage (14 m x 2.6 m x 3.2 m) */
function makeFunicular(): VehicleMesh {
  const b = new Builder()
  b.shadow(1.6, 7.2)
  b.box(-1.1, 1.1, -6.6, 6.6, 0.1, 0.65, DARK)
  b.box(-1.3, 1.3, -6.9, 6.9, 0.65, 3.15, CRIMSON, WHITE)
  b.box(-1.34, 1.34, -6.0, 6.0, 1.75, 2.85, GLASS)
  // Stepped window dividers
  b.box(-1.37, 1.37, -2.1, -1.6, 1.65, 3.18, WHITE)
  b.box(-1.37, 1.37, 1.6, 2.1, 1.65, 3.18, WHITE)
  return b.finish()
}

/** Swiss lake motor vessel / steamer (36 m x 8 m x 6.5 m) */
function makeBoat(): VehicleMesh {
  const b = new Builder()
  // Double V-wake behind stern (inner crisp foam + outer wider trail)
  b.quad([-2.8, -16.8, 0.14], [-0.2, -16.8, 0.14], [-7.5, -34, 0.14], [-11.5, -34, 0.14], WAKE_OUTER)
  b.quad([0.2, -16.8, 0.14], [2.8, -16.8, 0.14], [11.5, -34, 0.14], [7.5, -34, 0.14], WAKE_OUTER)
  b.quad([-2.5, -17, 0.16], [-0.8, -17, 0.16], [-5.2, -30, 0.16], [-7.5, -30, 0.16], WAKE)
  b.quad([0.8, -17, 0.16], [2.5, -17, 0.16], [7.5, -30, 0.16], [5.2, -30, 0.16], WAKE)
  // Hull & pointed bow
  b.box(-4.0, 4.0, -16.5, 7.5, 0.15, 2.6, WHITE, WHITE)
  b.box(-4.08, 4.08, -16.4, 7.5, 0.15, 1.0, WATER_BLUE)
  b.taperY(7.5, 4.0, 0.15, 2.6, 18.5, 0.4, 0.3, 2.8, WHITE, WHITE)
  // Main passenger deckhouse
  b.box(-3.1, 3.1, -12.5, 6.5, 2.6, 5.2, WATER_BLUE, WHITE)
  b.box(-3.18, 3.18, -11.5, 5.5, 3.3, 4.5, GLASS)
  // Upper bridge, red funnel & Swiss red stern flag
  b.box(-2.0, 2.0, -2.0, 5.0, 5.2, 6.5, WHITE, WHITE)
  b.box(-2.06, 2.06, 2.5, 5.06, 5.4, 6.2, GLASS)
  b.box(-0.9, 0.9, -6.5, -3.5, 5.2, 7.8, RED, DARK)
  b.rod([0, -14.8, 2.6], [0, -15.4, 6.8], 0.14, WHITE)
  b.box(-0.12, 0.12, -17.3, -15.2, 5.2, 6.7, RED)
  return b.finish()
}

/** Classic red-and-white Swiss aerial tramway cabin hanging from Z = 0 down to -7.2 m */
function makeCableCar(): VehicleMesh {
  const b = new Builder()
  // Steel cable trolley at Z = 0 with yellow pulley accent
  b.box(-0.45, 0.45, -1.7, 1.7, -0.35, 0.35, DARK)
  b.box(-0.5, 0.5, -1.35, -0.85, -0.18, 0.25, YELLOW)
  b.box(-0.5, 0.5, 0.85, 1.35, -0.18, 0.25, YELLOW)
  // Hanger arm
  b.rod([0, 0, 0], [0, 0, -3.6], 0.22, DARK)
  b.rod([0, -0.9, -0.2], [0, 0, -3.6], 0.14, SILVER)
  b.rod([0, 0.9, -0.2], [0, 0, -3.6], 0.14, SILVER)
  // Red & white alpine cabin
  b.box(-1.65, 1.65, -2.85, 2.85, -7.1, -3.6, WHITE, DARK)
  b.box(-1.7, 1.7, -2.9, 2.9, -7.12, -5.5, RED)
  b.box(-1.72, 1.72, -2.5, 2.5, -5.3, -3.95, GLASS)
  b.box(-1.35, 1.35, -2.92, 2.92, -5.3, -3.95, GLASS)
  return b.finish()
}

/** Compact egg-shaped gondola cabin hanging from Z = 0 down to -4.8 m */
function makeGondola(): VehicleMesh {
  const b = new Builder()
  b.box(-0.25, 0.25, -0.6, 0.6, -0.2, 0.2, DARK)
  b.rod([0, 0, 0], [0, 0, -2.2], 0.13, DARK)
  b.box(-1.1, 1.1, -1.4, 1.4, -4.7, -2.2, RED, DARK)
  b.box(-1.14, 1.14, -1.2, 1.2, -3.6, -2.4, GLASS)
  b.box(-0.85, 0.85, -1.44, 1.44, -3.6, -2.4, GLASS)
  return b.finish()
}

/** Chairlift bench hanging from Z = 0 down to -3.8 m */
function makeChairlift(): VehicleMesh {
  const b = new Builder()
  b.box(-0.2, 0.2, -0.45, 0.45, -0.18, 0.18, DARK)
  b.rod([0, 0, 0], [0, -0.35, -2.4], 0.11, DARK)
  // Seat cushion + backrest
  b.box(-1.2, 1.2, -0.55, 0.45, -3.6, -3.3, DARK)
  b.box(-1.2, 1.2, -0.55, -0.3, -3.3, -2.35, DARK)
  // Bright orange safety bar in front
  b.box(-1.2, 1.2, 0.35, 0.55, -3.05, -2.85, ORANGE)
  // Tiny seated skier figurine for SimCity ski-resort life
  b.box(-0.24, 0.24, -0.25, 0.15, -3.28, -2.55, TRAM_BLUE, TRAM_BLUE)
  b.box(-0.15, 0.15, -0.2, 0.1, -2.52, -2.24, SKIN, SKIN)
  b.box(-0.17, 0.17, -0.22, 0.12, -2.28, -2.14, RED, RED)
  return b.finish()
}

/** Animated 3D alpine hiker (1.85 m tall) with red backpack, swinging legs and trekking poles */
function makeHiker(stride: number): VehicleMesh {
  const b = new Builder()
  const swing = Math.sin(stride)
  const bob = Math.abs(swing) * 0.05
  b.shadow(0.55, 0.65, 0.05)

  // Animated striding legs (right leg forward when swing > 0, left leg back)
  b.rod([0.16, 0, 0.85 + bob], [0.16, swing * 0.34, 0.08], 0.10, DARK)
  b.rod([-0.16, 0, 0.85 + bob], [-0.16, -swing * 0.34, 0.08], 0.10, DARK)
  // Torso in alpine teal jacket
  b.box(-0.26, 0.26, -0.15, 0.17, 0.84 + bob, 1.46 + bob, TEAL, TEAL)
  // Bright red hiking backpack + blue sleeping-mat roll underneath
  b.box(-0.23, 0.23, -0.42, -0.15, 0.88 + bob, 1.52 + bob, RED, RED)
  b.rod([-0.26, -0.30, 0.84 + bob], [0.26, -0.30, 0.84 + bob], 0.08, SKY_BLUE)
  // Head + bright orange cap
  b.box(-0.16, 0.16, -0.14, 0.18, 1.48 + bob, 1.76 + bob, SKIN, SKIN)
  b.box(-0.18, 0.18, -0.17, 0.26, 1.72 + bob, 1.86 + bob, ORANGE, ORANGE)
  // Swinging arms + trekking poles (opposite to legs)
  b.rod([0.30, 0.02, 1.38 + bob], [0.34, -swing * 0.24 + 0.12, 0.96 + bob], 0.07, TEAL)
  b.rod([-0.30, 0.02, 1.38 + bob], [-0.34, swing * 0.24 + 0.12, 0.96 + bob], 0.07, TEAL)
  b.rod([0.34, -swing * 0.24 + 0.12, 0.98 + bob], [0.38, -swing * 0.28 + 0.28, 0.06], 0.035, POLE)
  b.rod([-0.34, swing * 0.24 + 0.12, 0.98 + bob], [-0.38, swing * 0.28 + 0.28, 0.06], 0.035, POLE)
  return b.finish()
}

/** Animated 3D cross-country skier (1.85 m tall on 2.1 m skis) in diagonal stride */
function makeSkier(stride: number): VehicleMesh {
  const b = new Builder()
  const swing = Math.sin(stride)
  const glide = swing * 0.30
  const bob = Math.abs(swing) * 0.04
  b.shadow(0.55, 1.1, 0.05)

  // Two long cross-country skis sliding fore/aft with upturned bright tips + tiny powder wisps
  b.box(0.10, 0.22, -1.0 + glide, 1.05 + glide, 0.04, 0.10, SKY_BLUE, SKY_BLUE)
  b.box(-0.22, -0.10, -1.0 - glide, 1.05 - glide, 0.04, 0.10, SKY_BLUE, SKY_BLUE)
  b.rod([0.16, 1.02 + glide, 0.07], [0.16, 1.20 + glide, 0.22], 0.05, TRAM_BLUE)
  b.rod([-0.16, 1.02 - glide, 0.07], [-0.16, 1.20 - glide, 0.22], 0.05, TRAM_BLUE)
  b.quad([-0.34, -1.25 - Math.abs(glide) * 0.4, 0.12], [-0.04, -1.25 - Math.abs(glide) * 0.4, 0.12], [-0.42, -1.75 - Math.abs(glide) * 0.6, 0.18], [0.02, -1.75 - Math.abs(glide) * 0.6, 0.18], SNOW_PUFF)
  b.quad([0.04, -1.25 - Math.abs(glide) * 0.4, 0.12], [0.34, -1.25 - Math.abs(glide) * 0.4, 0.12], [-0.02, -1.75 - Math.abs(glide) * 0.6, 0.18], [0.42, -1.75 - Math.abs(glide) * 0.6, 0.18], SNOW_PUFF)

  // Striding legs
  b.rod([0.16, 0.0, 0.84 + bob], [0.16, glide * 0.85, 0.10], 0.095, DARK)
  b.rod([-0.16, 0.0, 0.84 + bob], [-0.16, -glide * 0.85, 0.10], 0.095, DARK)
  // Forward-leaning blue & red Nordic jacket
  b.taperY(-0.14, 0.26, 0.82 + bob, 1.42 + bob, 0.28, 0.24, 0.94 + bob, 1.48 + bob, TRAM_BLUE, TRAM_BLUE)
  b.box(-0.26, 0.26, -0.02, 0.24, 1.12 + bob, 1.28 + bob, RED)
  // Head + red beanie with white pom-pom
  b.box(-0.15, 0.15, 0.08, 0.38, 1.44 + bob, 1.72 + bob, SKIN, SKIN)
  b.box(-0.17, 0.17, 0.06, 0.40, 1.66 + bob, 1.82 + bob, RED, RED)
  b.box(-0.07, 0.07, -0.02, 0.12, 1.80 + bob, 1.92 + bob, WHITE, WHITE)
  // Diagonal-stride ski poles
  b.rod([0.30, 0.14, 1.34 + bob], [0.36, -swing * 0.42 + 0.16, 0.94 + bob], 0.065, TRAM_BLUE)
  b.rod([-0.30, 0.14, 1.34 + bob], [-0.36, swing * 0.42 + 0.16, 0.94 + bob], 0.065, TRAM_BLUE)
  b.rod([0.36, -swing * 0.42 + 0.16, 0.96 + bob], [0.40, -swing * 0.65 - 0.15, 0.08], 0.03, POLE)
  b.rod([-0.36, swing * 0.42 + 0.16, 0.96 + bob], [-0.40, swing * 0.65 - 0.15, 0.08], 0.03, POLE)
  // Tiny ski-pole baskets
  b.box(0.33, 0.47, -swing * 0.65 - 0.22, -swing * 0.65 - 0.08, 0.16, 0.20, RED)
  b.box(-0.47, -0.33, swing * 0.65 - 0.22, swing * 0.65 - 0.08, 0.16, 0.20, RED)
  return b.finish()
}

type BikeLook = { jersey: RGBA; helmet: RGBA; frame: RGBA; tyre: number; backpack: boolean }
const BIKES: Record<BikeKind, BikeLook> = {
  cyclist: { jersey: [0.04, 0.47, 0.9, 1], helmet: WHITE, frame: RED, tyre: 0.035, backpack: false },
  biker: { jersey: [0.8, 0.4, 0, 1], helmet: YELLOW, frame: [0.08, 0.5, 0.24, 1], tyre: 0.06, backpack: true },
}

/** Cyclist or mountain biker pedalling (a bike 1.8 m long, thicker than a real one: it's seen from far) */
function makeBike(look: BikeLook, stride: number): VehicleMesh {
  const b = new Builder()
  b.shadow(0.3, 0.95)
  const r = 0.34
  for (const y of [-0.54, 0.54]) {
    const rim = (i: number): Vec3 => [0, y + r * Math.cos((i * Math.PI) / 6), r + 0.03 + r * Math.sin((i * Math.PI) / 6)]
    for (let i = 0; i < 12; i++) b.rod(rim(i), rim(i + 1), look.tyre, DARK)
  }
  const [rear, front, crank, seat, head]: Vec3[] = [[0, -0.54, 0.37], [0, 0.54, 0.37], [0, -0.06, 0.32], [0, -0.24, 0.92], [0, 0.4, 0.88]]
  for (const [from, to] of [[rear, crank], [rear, seat], [crank, seat], [crank, head], [seat, head], [head, front]]) b.rod(from, to, 0.035, look.frame)
  b.rod([-0.27, 0.46, 1], [0.27, 0.46, 1], 0.03, DARK)
  const [hip, shoulder]: Vec3[] = [[0, -0.22, 1.02], [0, 0.18, 1.46]]
  for (const side of [-1, 1]) {
    const turn = -stride + (side > 0 ? Math.PI : 0) // forwards over the top
    const foot: Vec3 = [side * 0.12, crank[1] + 0.17 * Math.cos(turn), crank[2] + 0.17 * Math.sin(turn)]
    const knee: Vec3 = [side * 0.13, (hip[1] + foot[1]) / 2 + 0.2, (hip[2] + foot[2]) / 2 + 0.1]
    b.rod([side * 0.1, hip[1], hip[2]], knee, 0.075, DARK)
    b.rod(knee, foot, 0.06, SKIN)
    b.rod([side * 0.17, shoulder[1], shoulder[2]], [side * 0.24, 0.45, 1.03], 0.05, look.jersey)
  }
  b.rod(hip, shoulder, 0.19, look.jersey)
  if (look.backpack) b.rod([0, -0.24, 1.26], [0, 0, 1.54], 0.14, POLE)
  b.box(-0.09, 0.09, 0.19, 0.39, 1.5, 1.68, SKIN)
  b.box(-0.13, 0.13, 0.13, 0.43, 1.66, 1.8, look.helmet)
  return b.finish()
}

// Static vehicle meshes are generated once and reused every frame; animated people use 16 pre-baked stride frames for silky limb motion!
const STRIDE_FRAMES = 16

const STATIC_MESHES: Partial<Record<VehicleMeshPart, VehicleMesh>> = {}
let hikerFrames: VehicleMesh[] | null = null
let skierFrames: VehicleMesh[] | null = null
const bikeFrames: Partial<Record<BikeKind, VehicleMesh[]>> = {}

export function meshFor(part: VehicleMeshPart, stride = 0): VehicleMesh {
  if (part === 'hiker') {
    if (!hikerFrames) hikerFrames = Array.from({ length: STRIDE_FRAMES }, (_, i) => makeHiker((i / STRIDE_FRAMES) * Math.PI * 2))
    const idx = Math.floor((((stride % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * STRIDE_FRAMES) % STRIDE_FRAMES
    return hikerFrames[idx]
  }
  if (part === 'cyclist' || part === 'biker') {
    const frames = (bikeFrames[part] ??= Array.from({ length: STRIDE_FRAMES }, (_, i) => makeBike(BIKES[part], (i / STRIDE_FRAMES) * Math.PI * 2)))
    const idx = Math.floor((((stride % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * STRIDE_FRAMES) % STRIDE_FRAMES
    return frames[idx]
  }
  if (part === 'skier') {
    if (!skierFrames) skierFrames = Array.from({ length: STRIDE_FRAMES }, (_, i) => makeSkier((i / STRIDE_FRAMES) * Math.PI * 2))
    const idx = Math.floor((((stride % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * STRIDE_FRAMES) % STRIDE_FRAMES
    return skierFrames[idx]
  }
  const hit = STATIC_MESHES[part]
  if (hit) return hit
  const built =
    part === 'train-head'
      ? makeTrainHead()
      : part === 'train-car'
        ? makeTrainCar()
        : part === 'tram-head'
          ? makeTramHead()
          : part === 'tram-car'
            ? makeTramCar()
            : part === 'bus'
              ? makeBus()
              : part === 'funicular'
                ? makeFunicular()
                : part === 'boat'
                  ? makeBoat()
                  : part === 'cable-car'
                    ? makeCableCar()
                    : part === 'gondola'
                      ? makeGondola()
                      : makeChairlift()
  STATIC_MESHES[part] = built
  return built
}

export const EMPTY_SCENE: VehicleScene = {
  origin: [8.23, 46.8],
  anchors: new Float32Array(0),
  offsets: new Float32Array(0),
  normals: new Float32Array(0),
  colors: new Float32Array(0),
  vertexCount: 0,
  version: 0,
}

// Reused between frames (grown when more vertices are needed) so 60 rebuilds a second allocate nothing
let pool = { anchors: new Float32Array(0), offsets: new Float32Array(0), normals: new Float32Array(0), colors: new Float32Array(0) }
const meshPool: VehicleMesh[] = []
let version = 0

/** Packs all active 3D vehicles, lifts, hikers and skiers into flat typed arrays for a single GPU draw call */
export function buildVehicleMeshScene(
  instances: readonly VehicleInstance[],
  origin: [number, number],
  sampleElevation: (inst: VehicleInstance) => ElevationSample,
): VehicleScene {
  version++
  if (!instances.length) return { ...EMPTY_SCENE, origin, version }

  meshPool.length = instances.length
  let totalVerts = 0
  for (let i = 0; i < instances.length; i++) {
    const m = meshFor(instances[i].part, instances[i].stride)
    meshPool[i] = m
    totalVerts += m.vertexCount
  }

  if (pool.anchors.length < totalVerts * 3) {
    const capacity = Math.max(totalVerts, (pool.anchors.length / 3) * 2, 2048)
    pool = {
      anchors: new Float32Array(capacity * 3),
      offsets: new Float32Array(capacity * 3),
      normals: new Float32Array(capacity * 3),
      colors: new Float32Array(capacity * 4),
    }
  }
  const { anchors, offsets, normals, colors } = pool

  const [oLon, oLat] = origin
  let vOff = 0

  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i]
    const mesh = meshPool[i]
    const { z, slope } = sampleElevation(inst)

    // Right-handed ENU basis: R (right), F (forward tilted by slope), U (up tilted by slope),
    // with optional gentle roll sway around F for hanging lift cabins and boats on lake swells.
    const rad = (inst.bearing * Math.PI) / 180
    const sinB = Math.sin(rad)
    const cosB = Math.cos(rad)
    const cosS = Math.cos(slope)
    const sinS = Math.sin(slope)

    let rx = cosB, ry = -sinB, rz = 0
    const fx = sinB * cosS, fy = cosB * cosS, fz = sinS
    let ux = -sinB * sinS, uy = -cosB * sinS, uz = cosS

    const sway = inst.sway ?? 0
    if (sway !== 0) {
      const cosW = Math.cos(sway)
      const sinW = Math.sin(sway)
      const nrx = rx * cosW + ux * sinW
      const nry = ry * cosW + uy * sinW
      const nrz = rz * cosW + uz * sinW
      ux = -rx * sinW + ux * cosW
      uy = -ry * sinW + uy * cosW
      uz = -rz * sinW + uz * cosW
      rx = nrx; ry = nry; rz = nrz
    }

    const dLon = inst.lon - oLon
    const dLat = inst.lat - oLat
    const s = inst.worldScale
    const op = inst.opacity

    const mp = mesh.positions
    const mn = mesh.normals
    const mc = mesh.colors

    for (let k = 0; k < mesh.vertexCount; k++) {
      const p3 = k * 3
      const o3 = (vOff + k) * 3
      const c4 = k * 4
      const oc4 = (vOff + k) * 4

      const lx = mp[p3] * s
      const ly = mp[p3 + 1] * s
      const lz = mp[p3 + 2] * s

      anchors[o3] = dLon
      anchors[o3 + 1] = dLat
      anchors[o3 + 2] = z

      offsets[o3] = lx * rx + ly * fx + lz * ux
      offsets[o3 + 1] = lx * ry + ly * fy + lz * uy
      offsets[o3 + 2] = lx * rz + ly * fz + lz * uz

      const nx = mn[p3]
      const ny = mn[p3 + 1]
      const nz = mn[p3 + 2]
      normals[o3] = nx * rx + ny * fx + nz * ux
      normals[o3 + 1] = nx * ry + ny * fy + nz * uy
      normals[o3 + 2] = nx * rz + ny * fz + nz * uz

      colors[oc4] = mc[c4]
      colors[oc4 + 1] = mc[c4 + 1]
      colors[oc4 + 2] = mc[c4 + 2]
      colors[oc4 + 3] = mc[c4 + 3] * op
    }
    vOff += mesh.vertexCount
  }

  return { origin, anchors, offsets, normals, colors, vertexCount: totalVerts, version }
}
