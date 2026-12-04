import { describe, expect, it } from 'vitest'
import { bilinear, decodeTerrarium, highestNear, pixelSize, TILE_SIZE, tilePosition, type HeightAt } from './terrain'

describe('terrain', () => {
  it('decodes Terrarium colours into metres', () => {
    // 3967 m: 3967 + 32768 = 36735 = 143 × 256 + 127
    const rgba = new Uint8ClampedArray([143, 127, 0, 255, 128, 0, 128, 255, 0, 0, 0, 255])
    expect(Array.from(decodeTerrarium(rgba))).toEqual([3967, 0.5, -32768])
  })

  it('finds the tile and the pixel of a point', () => {
    expect(tilePosition(0, 0, 1)).toEqual({ key: '1/1/1', px: 0, py: 0 })
    const { key, px, py } = tilePosition(8.00547, 46.57763, 12) // the Eiger
    expect(key).toBe('12/2139/1447') // y = (1 − ln(tan φ + sec φ) / π) / 2 × 4096 = 1447.8
    expect(px).toBeGreaterThanOrEqual(0)
    expect(px).toBeLessThan(TILE_SIZE)
    expect(py).toBeGreaterThanOrEqual(0)
    expect(py).toBeLessThan(TILE_SIZE)
    expect(pixelSize(12, 46.6)).toBeCloseTo(26.2, 0)
  })

  it('reads heights between pixels', () => {
    const heights = new Float32Array(TILE_SIZE * TILE_SIZE)
    heights[0] = 0
    heights[1] = 100
    heights[TILE_SIZE] = 200
    heights[TILE_SIZE + 1] = 300
    expect(bilinear(heights, 0.5, 0.5)).toBe(0) // a pixel's centre
    expect(bilinear(heights, 1, 1)).toBe(150) // between the four
    expect(bilinear(heights, 1.5, 0.5)).toBe(100)
    expect(bilinear(heights, 0, 0)).toBe(0) // the edge holds the last pixel
  })

  it('finds the highest ground near a point', () => {
    // a cone 1000 m high at (8, 46), 1 m lower every metre, and a 1200 m spike 50 m north
    const heightAt: HeightAt = (lon, lat) => {
      const dx = (lon - 8) * 111_320 * Math.cos((46 * Math.PI) / 180)
      const dy = (lat - 46) * 110_570
      return Math.abs(dy - 50) < 5 && Math.abs(dx) < 5 ? 1200 : 1000 - Math.hypot(dx, dy)
    }
    expect(highestNear([8, 46.0001], 30, heightAt)).toBeGreaterThan(995) // the cone's top, ~11 m away
    expect(highestNear([8, 46.0001], 30, heightAt)).toBeLessThan(1001)
    expect(highestNear([8, 46], 60, heightAt)).toBe(1200)
    expect(highestNear([8, 46], 30, () => undefined)).toBeUndefined()
  })
})
