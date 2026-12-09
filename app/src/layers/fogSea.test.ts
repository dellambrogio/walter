import { describe, expect, it } from 'vitest'
import { cloudDeck, DECK_MAX_M, fogSea } from './fogSea'
import type { FogGrid } from '../data_providers/meteoswiss/api'

describe('the sea of fog', () => {
  const box = { west: 7, south: 46, east: 7.7, north: 46.7, width: 7, height: 7 } // 0.1° cells
  const values = new Uint8Array(49)
  for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) values[r * 7 + c] = 40 // a 5 × 5 block of fog, top 800 m
  values[3 * 7 + 3] = 50 // its middle at 1000 m
  values[0] = 255 // overcast: no fog surface
  const grid: FogGrid = { box, step_m: 20, values }
  const cells = fogSea(grid, 1.2)
  const near = (lon: number, lat: number) => cells.find((cell) => Math.abs(cell.polygon[0][0] - lon) < 1e-9 && Math.abs(cell.polygon[0][1] - lat) < 1e-9)

  it('draws a cell inside the fog as one opaque quad, its corners at the tops around them', () => {
    const middle = near(7.3, 46.4)! // the north-west corner of the middle cell
    expect(middle.alpha).toBe(1)
    expect(middle.polygon[0][2]).toBeCloseTo(((800 * 3 + 1000) / 4) * 1.2)
    expect(middle.polygon[2][0]).toBeCloseTo(7.4) // one quad over the whole cell
  })

  it('fades out across the edge cells, in smaller quads', () => {
    const corner = cells.filter((cell) => cell.polygon[0][0] >= 7.1 - 1e-9 && cell.polygon[0][0] < 7.2 - 1e-9 && cell.polygon[0][1] <= 46.6 + 1e-9 && cell.polygon[0][1] > 46.5 + 1e-9)
    expect(corner.length).toBeGreaterThan(1) // subdivided
    expect(Math.max(...corner.map((c) => c.alpha))).toBeLessThan(1)
    expect(corner.every((c) => c.polygon.every((p) => Math.abs(p[2] - 800 * 1.2) < 1e-6))).toBe(true) // flat at the block's top
    expect(near(7.0, 46.7)).toBeUndefined() // nothing outside the fog
  })

  it('draws the cloud deck at its top, and leaves out a deck too high for any summit', () => {
    const deck = new Uint8Array(49)
    for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) deck[r * 7 + c] = 125 // 2500 m
    const low = cloudDeck({ box, step_m: 20, values: deck }, 1.2).find((cell) => cell.alpha === 1)!
    expect(low.polygon[0][2]).toBeCloseTo(2500 * 1.2)
    deck.fill(Math.ceil(DECK_MAX_M / 20) + 1)
    expect(cloudDeck({ box, step_m: 20, values: deck }, 1.2)).toEqual([])
  })

  it('keeps a patchy surface within its budget of quads, coarser at the edges', () => {
    // a checkerboard over a 300 × 200 grid: every cell an edge cell (30,000), 8 × 8 would be ~1.9 million quads
    const big = { west: 6, south: 46, east: 9, north: 48, width: 300, height: 200 }
    const v = new Uint8Array(300 * 200)
    for (let r = 0; r < 200; r++) for (let c = 0; c < 300; c++) if ((r + c) % 2 === 0) v[r * 300 + c] = 100
    const deck = cloudDeck({ box: big, step_m: 20, values: v }, 1.2)
    expect(deck.length).toBeLessThanOrEqual(30_000) // 1 × 1
    const fog = fogSea({ box: big, step_m: 20, values: v }, 1.2)
    expect(fog.length).toBeLessThanOrEqual(40_000)
  })
})
