// Packs soaring alpine birds (golden eagles & alpine choughs) into a VehicleScene for deck.gl's VehicleMeshLayer,
// giving them true 3D WebGL depth testing (mountains naturally occlude birds behind ridges) and 3D wing flapping.

import type { AlpineBird } from './alpineBirds'
import { metersPerPixel } from './tripVehicles'
import { EMPTY_SCENE, type VehicleScene } from './vehicleMeshes'

const VERTS_PER_BIRD = 12 // left wing (2 tris) + right wing (2 tris) = 12 verts

let pool = {
  anchors: new Float32Array(0),
  offsets: new Float32Array(0),
  normals: new Float32Array(0),
  colors: new Float32Array(0),
}
let version = 0

function ensurePool(vertexCount: number) {
  if (pool.anchors.length >= vertexCount * 3) return
  const capacity = Math.max(vertexCount, (pool.anchors.length / 3) * 2, 1024)
  pool = {
    anchors: new Float32Array(capacity * 3),
    offsets: new Float32Array(capacity * 3),
    normals: new Float32Array(capacity * 3),
    colors: new Float32Array(capacity * 4),
  }
}

function writeTri(
  vIdx: number,
  dLon: number,
  dLat: number,
  z: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
  r: number, g: number, b: number, a: number,
) {
  const { anchors, offsets, normals, colors } = pool
  const ux = bx - ax, uy = by - ay, uz = bz - az
  const vx = cx - ax, vy = cy - ay, vz = cz - az
  let nx = uy * vz - uz * vy
  let ny = uz * vx - ux * vz
  let nz = ux * vy - uy * vx
  const len = Math.hypot(nx, ny, nz) || 1
  nx /= len; ny /= len; nz /= len
  if (nz < 0) { nx = -nx; ny = -ny; nz = -nz } // keep sunlit top lighting consistent

  const pts = [ax, ay, az, bx, by, bz, cx, cy, cz]
  for (let i = 0; i < 3; i++) {
    const o3 = (vIdx + i) * 3
    const o4 = (vIdx + i) * 4
    anchors[o3] = dLon
    anchors[o3 + 1] = dLat
    anchors[o3 + 2] = z
    offsets[o3] = pts[i * 3]
    offsets[o3 + 1] = pts[i * 3 + 1]
    offsets[o3 + 2] = pts[i * 3 + 2]
    normals[o3] = nx
    normals[o3 + 1] = ny
    normals[o3 + 2] = nz
    colors[o4] = r
    colors[o4 + 1] = g
    colors[o4 + 2] = b
    colors[o4 + 3] = a
  }
}

/** Builds a packed 3D scene of soaring, flapping alpine birds (zero allocations after pool warmup) */
export function buildBirdMeshScene(
  birds: readonly AlpineBird[],
  origin: [number, number],
  zoom: number,
  altitudeFor: (bird: AlpineBird) => number,
): VehicleScene {
  version++
  if (!birds.length) return { ...EMPTY_SCENE, origin, version }

  const totalVerts = birds.length * VERTS_PER_BIRD
  ensurePool(totalVerts)

  const [oLon, oLat] = origin
  // Constant screen-space size (~8 px eagle, ~5 px chough half-span) via metersPerPixel, never bloating or vanishing
  const mpp = metersPerPixel(oLat, zoom)
  let vOff = 0

  for (let i = 0; i < birds.length; i++) {
    const bird = birds[i]
    const isEagle = bird.kind === 'eagle'
    const span = Math.max(isEagle ? 11 : 6, (isEagle ? 6.5 : 4) * mpp)
    const bodyHalf = span * 0.34
    const chord = span * 0.38
    const flapAmt = Math.sin(bird.flap) * (isEagle ? 0.65 : 0.85)
    const tipZ = flapAmt * span * 0.50
    const midZ = flapAmt * span * 0.22

    // Heading in ENU (+X east, +Y north)
    const fx = Math.cos(bird.heading)
    const fy = Math.sin(bird.heading)
    const rx = fy
    const ry = -fx

    const dLon = bird.lon - oLon
    const dLat = bird.lat - oLat
    const z = altitudeFor(bird)

    const r = isEagle ? 0.29 : 0.12
    const g = isEagle ? 0.17 : 0.16
    const b = isEagle ? 0.10 : 0.23

    // Key local points transformed into ENU metres
    const noseX = fx * bodyHalf, noseY = fy * bodyHalf
    const tailX = -fx * bodyHalf * 1.15, tailY = -fy * bodyHalf * 1.15

    const lMidX = -rx * span * 0.45 + fx * chord * 0.15
    const lMidY = -ry * span * 0.45 + fy * chord * 0.15
    const lTipX = -rx * span - fx * chord * 0.55
    const lTipY = -ry * span - fy * chord * 0.55

    const rMidX = rx * span * 0.45 + fx * chord * 0.15
    const rMidY = ry * span * 0.45 + fy * chord * 0.15
    const rTipX = rx * span - fx * chord * 0.55
    const rTipY = ry * span - fy * chord * 0.55

    // Left wing (inner + outer triangle)
    writeTri(vOff, dLon, dLat, z, noseX, noseY, 0, lMidX, lMidY, midZ, tailX, tailY, 0, r, g, b, 1)
    writeTri(vOff + 3, dLon, dLat, z, lMidX, lMidY, midZ, lTipX, lTipY, tipZ, tailX * 0.45 - rx * span * 0.25, tailY * 0.45 - ry * span * 0.25, midZ * 0.5, r, g, b, 1)
    // Right wing (inner + outer triangle)
    writeTri(vOff + 6, dLon, dLat, z, noseX, noseY, 0, tailX, tailY, 0, rMidX, rMidY, midZ, r, g, b, 1)
    writeTri(vOff + 9, dLon, dLat, z, rMidX, rMidY, midZ, tailX * 0.45 + rx * span * 0.25, tailY * 0.45 + ry * span * 0.25, midZ * 0.5, rTipX, rTipY, tipZ, r, g, b, 1)

    vOff += VERTS_PER_BIRD
  }

  return {
    origin,
    anchors: pool.anchors,
    offsets: pool.offsets,
    normals: pool.normals,
    colors: pool.colors,
    vertexCount: totalVerts,
    version,
  }
}
