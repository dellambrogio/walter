import { describe, expect, it } from 'vitest'
import { sunStrength } from './sunSpots'
import { coverAt, sunPixel, sunshine, SUN_ALPHA, type CoverAt } from './sunTile'

const clear: CoverAt = { low: 0, mid: 0, high: 0, edge: 1 }
const fog = { fog: 1, top_m: 1000, overcast: 0 }

describe('sunshine', () => {
  it('is full under a clear sky, none under a covered one', () => {
    expect(sunshine(clear, null, 500)).toBe(1)
    expect(sunshine({ ...clear, low: 1 }, null, 500)).toBe(0)
    expect(sunshine({ ...clear, mid: 1 }, null, 500)).toBe(0)
  })

  it('lets some sun through thin high clouds, less through a sky more than half covered', () => {
    const cirrus = sunshine({ ...clear, high: 1 }, null, 500)
    expect(cirrus).toBeGreaterThan(0)
    expect(cirrus).toBeLessThan(1)
    expect(sunshine({ ...clear, low: 0.6 }, null, 500)).toBeLessThan(cirrus)
  })

  it('has none under the fog and lights the peaks above it, its low clouds being the fog', () => {
    const fogCloud: CoverAt = { ...clear, low: 1 }
    expect(sunshine(fogCloud, fog, 600)).toBe(0) // in the valley
    expect(sunshine(fogCloud, fog, 1500)).toBe(1) // on the peak
    expect(sunshine({ ...fogCloud, mid: 1 }, fog, 1500)).toBe(0) // above the fog, under a cloud deck
  })

  it('fades out at the grid edge', () => {
    expect(sunshine({ ...clear, edge: 0.5 }, null, 500)).toBe(0.5)
    expect(sunshine({ ...clear, edge: 0 }, null, 500)).toBe(0)
  })
})

describe('coverAt', () => {
  const box = { west: 6, east: 10, north: 48, south: 46, width: 20, height: 10 }
  const n = box.width * box.height
  const grid = { box, low: new Uint8Array(n).fill(100), mid: new Uint8Array(n), high: new Uint8Array(n).fill(50) }

  it('reads the cover (0-1) inside the grid, and nothing but cloud outside it', () => {
    expect(coverAt(grid, 8, 47)).toEqual({ low: 1, mid: 0, high: 0.5, edge: 1 })
    expect(coverAt(grid, 5, 47).edge).toBe(0)
  })
})

describe('sunStrength', () => {
  it('is none once the sun has set, weaker when it is low, full when it is high', () => {
    expect(sunStrength(-3)).toBe(0)
    expect(sunStrength(0)).toBe(0)
    expect(sunStrength(2)).toBeGreaterThan(0.3)
    expect(sunStrength(2)).toBeLessThan(sunStrength(10))
    expect(sunStrength(30)).toBe(1)
  })
})

describe('sunPixel', () => {
  it('is see-through without sun, a warm wash in full sun', () => {
    expect(sunPixel(0)).toEqual([0, 0, 0, 0])
    const [r, , b, a] = sunPixel(1)
    expect(r).toBeGreaterThan(b)
    expect(a).toBe(Math.round(255 * SUN_ALPHA))
  })
})
