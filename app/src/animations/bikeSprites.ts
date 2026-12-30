// The cyclist and the mountain biker on the flat map: their 3D model (vehicleMeshes.ts) seen at an angle, as in 3D, standing on the road
// and turned the way the route goes there. One picture for each of HEADINGS ways round and each step of the pedals, drawn when first needed.

import { BIKE_STEPS, HEADINGS, type BikeKind } from './tripVehicles'
import { meshFor } from './vehicleMeshes'
import { VEHICLE_PIXEL_RATIO } from './vehicleSprites'

const SIZE = 56 // CSS px, square, the road under the bike in the middle
const PX_PER_M = 14
const LOOK_DOWN = (35 * Math.PI) / 180 // from the horizon
const [DEPTH, UP] = [Math.sin(LOOK_DOWN), Math.cos(LOOK_DOWN)] // how long a metre away, and one up, look
const LIGHT = [-0.45, -0.45, 0.77] // from the left, in front and above

function bike(kind: BikeKind, heading: number, stride: number): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE * VEHICLE_PIXEL_RATIO
  const c = canvas.getContext('2d')!
  c.scale(VEHICLE_PIXEL_RATIO, VEHICLE_PIXEL_RATIO)
  c.translate(SIZE / 2, SIZE / 2)
  c.lineJoin = 'round'
  // Seen at an angle, a way across looks flatter: turned so that it's along the road as the flat map has it
  const [sin, cos] = [Math.sin(heading) * DEPTH, Math.cos(heading)].map((v, _, [a, b]) => v / Math.hypot(a, b))
  const mesh = meshFor(kind, stride)
  const faces = Array.from({ length: mesh.vertexCount / 3 }, (_, f) => {
    const corners = [0, 1, 2].map((k) => {
      const [x, y, z] = mesh.positions.subarray((f * 3 + k) * 3)
      const [east, north] = [x * cos + y * sin, y * cos - x * sin]
      return { x: east * PX_PER_M, y: -(north * DEPTH + z * UP) * PX_PER_M, near: z * DEPTH - north * UP }
    })
    const [nx, ny, nz] = mesh.normals.subarray(f * 9)
    const lit = 0.68 + 0.36 * Math.max(0, (nx * cos + ny * sin) * LIGHT[0] + (ny * cos - nx * sin) * LIGHT[1] + nz * LIGHT[2])
    const [r, g, b, a] = mesh.colors.subarray(f * 12)
    return { corners, near: corners[0].near + corners[1].near + corners[2].near, a, color: `rgba(${[r, g, b].map((v) => Math.min(255, Math.round(v * lit * 255))).join()},${a})` }
  })
  const trace = ({ corners }: (typeof faces)[number]) => {
    c.beginPath()
    for (const p of corners) c.lineTo(p.x, p.y)
    c.closePath()
  }
  const solid = faces.filter((f) => f.a === 1).sort((p, q) => p.near - q.near) // the farthest first
  for (const f of faces) {
    if (f.a === 1) continue // the shadow, on the road
    c.fillStyle = f.color
    trace(f)
    c.fill()
  }
  c.strokeStyle = '#ffffff'
  c.lineWidth = 2
  for (const f of solid) {
    trace(f)
    c.stroke()
  }
  c.lineWidth = 0.3 // no gaps between the faces
  for (const f of solid) {
    c.fillStyle = c.strokeStyle = f.color
    trace(f)
    c.fill()
    c.stroke()
  }
  return c.getImageData(0, 0, canvas.width, canvas.height)
}

export const BIKE_SPRITES: Record<string, () => ImageData> = Object.fromEntries(
  (['cyclist', 'biker'] as const).flatMap((kind) =>
    Array.from({ length: HEADINGS * BIKE_STEPS }, (_, i) => {
      const [heading, step] = [Math.floor(i / BIKE_STEPS), i % BIKE_STEPS]
      return [`vehicle-${kind}-${heading}-${step}`, () => bike(kind, (heading / HEADINGS) * Math.PI * 2, (step / BIKE_STEPS) * Math.PI * 2)]
    }),
  ),
)
