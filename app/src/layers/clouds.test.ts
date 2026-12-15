import { describe, expect, it } from 'vitest'
import type { CloudsGrid } from '../data_providers/meteoswiss/types'
import { cloudsShapeMeter, particlesOn, gridTexture, groundTexture, layersTexture, LOW_BASE_M, BASE_STEP, MAX_TILES, mercator, mercatorPerMetre, seeds, tilesInView } from './clouds'

const grid: CloudsGrid = {
  box: { west: 6, south: 46, east: 10, north: 48, width: 2, height: 1 },
  step_mm: 0.1,
  storm: 128,
  rain: Uint8Array.from([12, 0]),
  snow: Uint8Array.from([0, 25]),
  cloud: Uint8Array.from([100 + 128, 50]),
  low: Uint8Array.from([40, 0]),
  mid: Uint8Array.from([0, 60]),
  high: Uint8Array.from([10, 0]),
  base: Float32Array.from([800, NaN]),
  ground: Float32Array.from([510, 9000]),
}

describe('clouds layer', () => {
  it('packs the grid for the GPU: the storm flag in its own channel, so filtering blends it cleanly', () => {
    expect([...gridTexture(grid)]).toEqual([12, 0, 255, 255, 0, 25, 127, 0])
    expect([...groundTexture(grid)]).toEqual([26, 255])
  })

  it('lets the rain and snow fall only in 3D, with the Animation setting on and no reduced motion', () => {
    expect(particlesOn(1, true, false)).toBe(true)
    expect(particlesOn(1, false, false)).toBe(false)
    expect(particlesOn(1, true, true)).toBe(false)
    expect(particlesOn(0, true, false)).toBe(false)
  })

  it("sizes the clouds' shapes from the grid's middle, not the view: a drag doesn't change them", () => {
    expect(cloudsShapeMeter(grid)).toBe(mercatorPerMetre(47))
    expect(mercatorPerMetre(0) * 40075016.686).toBeCloseTo(1)
    expect(mercatorPerMetre(60)).toBeCloseTo(2 * mercatorPerMetre(0))
  })

  it('places points in Web Mercator', () => {
    expect(mercator(0, 0)).toEqual([0.5, 0.5])
    expect(mercator(180, 0)[0]).toBe(1)
    expect(mercator(8, 47)[1]).toBeLessThan(0.5)
  })

  it('lists the tiles in view, nearest the centre first, at most MAX_TILES', () => {
    const tiles = tilesInView([0.1, 0.1, 0.35, 0.29], [0.34, 0.12], 0.1) // 3 × 2 tiles
    expect(tiles.length).toBe(6)
    expect(tiles[0][0]).toBeCloseTo(0.3)
    expect(tiles[0][1]).toBeCloseTo(0.1)
    expect(tiles.every(([x, y]) => x + 0.1 > 0.1 && x < 0.35 && y + 0.1 > 0.1 && y < 0.3)).toBe(true)
    expect(tilesInView([0, 0, 1, 1], [0.5, 0.5], 0.01).length).toBe(MAX_TILES)
  })

  it('makes the same seeds each time, between 0 and 1', () => {
    const a = seeds(100, 1)
    expect([...a]).toEqual([...seeds(100, 1)])
    expect([...a]).not.toEqual([...seeds(100, 2)])
    expect(Math.min(...a)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...a)).toBeLessThan(1)
  })

})

describe('layersTexture', () => {
  it('packs the low, mid and high cover (0-255) and the cloud base, LOW_BASE_M where there is none', () => {
    expect([...layersTexture(grid)]).toEqual([102, 0, 26, 800 / BASE_STEP, 0, 153, 0, LOW_BASE_M / BASE_STEP])
  })
})
