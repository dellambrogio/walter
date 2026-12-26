import { describe, expect, it } from 'vitest'
import type { FogAt } from '../data_providers/meteoswiss/types'
import { fogPixel, kmOutside, rim } from './fog'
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
