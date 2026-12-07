// The shadows the mountains cast, for one map tile and one sun: from each pixel a ray walks towards the sun over the
// terrain; where the ground ahead rises above the sun's line (earth's curvature taken off), the pixel is in shadow.
// Steps grow with the distance, nearby on the detailed terrain, further away on a coarser one. Pure: the heights
// come from a lookup (the terrain tiles loaded by the worker), so it's tested on made-up ground.

import type { MercatorHeightAt, TileKey } from '../../ui/lookat/terrain'

/** The shadow tiles' own pixels a side: half the map tile's, scaled up by the map (shadows are soft anyway) */
export const SHADOW_SIZE = 128
export const SHADOW_RGB = [14, 16, 24] as const // near black: a blue one vanished on the lakes, read as deeper water
export const SHADOW_ALPHA = 0.5

const EARTH_M = 40_075_017 // the equator: Mercator's unit square is this wide
const CURVE = (1 - 0.13) / (2 * 6_371_000) // the ground's drop with the distance², refraction taken off
const HIGHEST = 4_810 // nothing in the Alps stands higher
const SOFT_DEG = 0.6 // the sun's disc and a little: the shadow's edge fades over this much

/** The terrain zooms a tile is worked out from: detailed for the first tile's width around it, coarse beyond */
export function zooms(z: number) {
  const near = Math.min(12, Math.max(5, z))
  return { near, far: Math.max(5, near - 3) }
}

/** How far a ray goes: as far as the highest ground could still cast a shadow at this sun, at most 60 km */
export const reach = (altitude: number) => Math.min(60_000, HIGHEST / Math.tan(Math.max(altitude, 0.5) * (Math.PI / 180)))

const metresPerUnit = (my: number) => EARTH_M / Math.cosh(Math.PI * (1 - 2 * my)) // Mercator's scale at y

/** The terrain tiles a shadow tile needs, near and far, keyed "z/x/y" */
export function tilesFor(z: number, x: number, y: number, azimuth: number, altitude: number): TileKey[] {
  const { near, far } = zooms(z)
  const n = 2 ** z
  const [x0, x1, y0, y1] = [x / n, (x + 1) / n, y / n, (y + 1) / n]
  const keys = new Set<TileKey>()
  const cover = (zoom: number, ax: number, bx: number, ay: number, by: number) => {
    const m = 2 ** zoom
    for (let tx = Math.floor(ax * m); tx <= Math.floor(bx * m); tx++) for (let ty = Math.floor(ay * m); ty <= Math.floor(by * m); ty++) keys.add(`${zoom}/${tx}/${ty}`)
  }
  const pad = 1 / 2 ** near // the near terrain: a tile's width all round
  cover(near, x0 - pad, x1 + pad, y0 - pad, y1 + pad)
  const length = reach(altitude) / metresPerUnit((y0 + y1) / 2)
  const az = azimuth * (Math.PI / 180)
  const dx = Math.sin(az) * length
  const dy = -Math.cos(az) * length
  cover(far, Math.min(x0, x0 + dx), Math.max(x1, x1 + dx), Math.min(y0, y0 + dy), Math.max(y1, y1 + dy))
  return [...keys]
}

/** One shadow tile, RGBA (SHADOW_SIZE²), for the sun at azimuth (clockwise from north) and altitude, in degrees */
export function shadowTile(z: number, x: number, y: number, azimuth: number, altitude: number, heightAt: MercatorHeightAt): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(SHADOW_SIZE * SHADOW_SIZE * 4)
  const { near, far } = zooms(z)
  const n = 2 ** z
  const az = azimuth * (Math.PI / 180)
  const ux = Math.sin(az) // towards the sun, in Mercator (y grows southwards)
  const uy = -Math.cos(az)
  const maxD = reach(altitude)
  const tanSun = Math.tan(altitude * (Math.PI / 180))
  const tanFull = Math.tan((altitude + SOFT_DEG / 2) * (Math.PI / 180)) // beyond this, fully in shadow: stop looking
  const tanNone = Math.tan((altitude - SOFT_DEG / 2) * (Math.PI / 180))
  for (let r = 0; r < SHADOW_SIZE; r++) {
    const my = (y + (r + 0.5) / SHADOW_SIZE) / n
    const scale = metresPerUnit(my)
    const pixel = scale / n / SHADOW_SIZE // metres
    const nearReach = scale / 2 ** near
    for (let c = 0; c < SHADOW_SIZE; c++) {
      const mx = (x + (c + 0.5) / SHADOW_SIZE) / n
      const h0 = heightAt(mx, my, near)
      if (h0 === undefined) continue
      let best = -Infinity // the highest the ground ahead rises, as a slope
      for (let d = pixel; d < maxD; d = d * 1.04 + pixel * 0.5) {
        if ((HIGHEST - h0) / d < tanNone) break // nothing further can reach the sun's line
        const h = heightAt(mx + (ux * d) / scale, my + (uy * d) / scale, d < nearReach ? near : far)
        if (h === undefined) continue
        const slope = (h - d * d * CURVE - h0) / d
        if (slope > best) {
          best = slope
          if (best > tanFull) break
        }
      }
      if (best <= tanNone) continue
      // Soft edge: from none at the sun's lower rim to full at its upper rim
      const shade = best >= tanFull ? 1 : (Math.atan(best) - Math.atan(tanSun)) / (SOFT_DEG * (Math.PI / 180)) + 0.5
      const i = (r * SHADOW_SIZE + c) * 4
      out[i] = SHADOW_RGB[0]
      out[i + 1] = SHADOW_RGB[1]
      out[i + 2] = SHADOW_RGB[2]
      out[i + 3] = Math.round(255 * SHADOW_ALPHA * Math.min(1, Math.max(0, shade)))
    }
  }
  return out
}
