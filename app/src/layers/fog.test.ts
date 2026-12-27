import { describe, expect, it } from 'vitest'
import type { FogAt } from '../data_providers/meteoswiss/types'
import { fogPixel, kmOutside, rim, tileOutside } from './fogTile'
import { toneById } from './fogTones'

// fog.py's grid
const box = { west: 5.1375, south: 45.394, east: 11.4875, north: 48.229, width: 508, height: 315 }

describe('kmOutside', () => {
  it('is 0 in Switzerland and the distance from its outline outside', () => {
    expect(kmOutside(8.2, 46.8)).toBe(0)
    expect(kmOutside(8.56, 47.82 + 20 / 111)).toBeCloseTo(20, 0)
    expect(kmOutside(5.94 - 30 / 76, 46.12)).toBeCloseTo(30, 0)
  })
})

describe('rim', () => {
  it('leaves the fog whole up to the Swiss border, also at its outermost points', () => {
    const outermost = { Chancy: [5.956, 46.132], Bargen: [8.568, 47.808], Chiasso: [9.02, 45.818], Müstair: [10.492, 46.615], Bern: [7.45, 46.95] }
    for (const [place, [lon, lat]] of Object.entries(outermost)) expect(rim(lon, lat), place).toBe(1)
  })

  it('is nothing at the edge of the forecast area, all the way round', () => {
    for (let t = 0; t <= 1; t += 0.005) {
      const lon = box.west + t * (box.east - box.west), lat = box.south + t * (box.north - box.south)
      for (const [x, y] of [[lon, box.south], [lon, box.north], [box.west, lat], [box.east, lat]]) expect(rim(x, y)).toBe(0)
    }
  })

  it('fades gradually: no jump of more than a tenth from a cell to the next', () => {
    for (let lat = 45.4; lat < 48.2; lat += 0.1) {
      let last = 0
      for (let lon = box.west; lon < box.east; lon += 0.0125) {
        const now = rim(lon, lat)
        expect(Math.abs(now - last)).toBeLessThan(0.1)
        last = now
      }
    }
  })
})

describe('tileOutside', () => {
  const lonAt = (x: number, z: number) => (x / 2 ** z) * 360 - 180
  const latAt = (y: number, z: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI

  it('fades the tiles as working out every pixel would, at each zoom', () => {
    let most = 0
    for (let z = 5; z <= 10; z++) {
      const n = 2 ** z
      const row = (lat: number) => Math.floor((n * (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI)) / 2)
      const col = (lon: number) => Math.floor((n * (lon + 180)) / 360)
      for (let x = col(box.west); x <= col(box.east); x++) {
        for (let y = row(box.north); y <= row(box.south); y++) {
          const outside = tileOutside(z, x, y)
          for (let r = 3; r < 256; r += 23) {
            for (let c = 5; c < 256; c += 23) {
              const lon = lonAt(x + (c + 0.5) / 256, z), lat = latAt(y + (r + 0.5) / 256, z)
              most = Math.max(most, Math.abs(rim(lon, lat, outside(c, r)) - rim(lon, lat)))
            }
          }
        }
      }
    }
    expect(most).toBeLessThan(0.05)
  })

  it('leaves no seam between neighbouring tiles', () => {
    // z 9 around Geneva: the last column of one tile and the first of the next are a pixel (~0.2 km) apart
    const left = tileOutside(9, 263, 181), right = tileOutside(9, 264, 181)
    for (let r = 0; r < 256; r += 5) expect(Math.abs(left(255, r) - right(0, r))).toBeLessThan(0.3)
  })
})

describe('fogPixel', () => {
  const tone = toneById('mid')
  const alpha = (at: FogAt, height = 500, noise = 0.5) => fogPixel(height, at, 'all', noise, tone)[3]

  it('leaves no light line where fog meets overcast', () => {
    const least = Math.min(tone.fogAlpha, tone.overcastAlpha * 0.8) * 255
    for (let part = 0; part <= 1; part += 0.05)
      for (const noise of [0.2, 0.5, 0.8]) expect(alpha({ fog: part, overcast: 1 - part, top_m: 900, mix: part }, 500, noise)).toBeGreaterThan(least * 0.95)
  })

  it('draws the fog in its own colour, thinning out at its edge, and none above its top', () => {
    expect(fogPixel(500, { fog: 1, overcast: 0, top_m: 900, mix: 1 }, 'all', 0.2, tone)).toEqual([...tone.fog, Math.round(255 * tone.fogAlpha)])
    expect(fogPixel(500, { fog: 0.5, overcast: 0, top_m: 900, mix: 1 }, 'all', 0.2, tone)).toEqual([...tone.fog, Math.round(255 * tone.fogAlpha * 0.5)])
    expect(alpha({ fog: 1, overcast: 0, top_m: 900, mix: 1 }, 1000)).toBe(0)
  })
})
