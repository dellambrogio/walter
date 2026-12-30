import { describe, expect, it } from 'vitest'
import { castShadows, type Ground } from './mountainShadows'

const N = 101
/** Flat at 500 m with a peak 1000 m higher in the middle cell */
const ground = (): Ground => {
  const heights = new Float32Array(N * N).fill(500)
  for (let r = 48; r <= 52; r++) for (let c = 48; c <= 52; c++) heights[r * N + c] = 1500
  return { cols: N, rows: N, dx: 60, dy: 60, heights, west: 0, south: 0, east: 1, north: 1 }
}
const shaded = (azimuth: number, altitude: number, east: number, south: number) => castShadows(ground(), azimuth, altitude)[(50 + south) * N + 50 + east] < 128

describe("the mountains' shadows", () => {
  it.each([[90, -1, 0], [270, 1, 0], [180, 0, -1], [0, 0, 1], [135, -1, -1], [225, 1, -1]])('fall away from a sun at %i°', (azimuth, x, y) => {
    expect(shaded(azimuth, 45, x * 9, y * 9)).toBe(true)
    expect(shaded(azimuth, 45, -x * 9, -y * 9)).toBe(false)
  })

  it('are as long as the sun is low', () => {
    // 1000 m high at 45°: 1000 m long, some 17 cells
    expect(shaded(90, 45, -16, 0)).toBe(true)
    expect(shaded(90, 45, -22, 0)).toBe(false)
    expect(shaded(90, 25, -30, 0)).toBe(true)
  })

  it('leaves flat ground in the sun', () => {
    expect(shaded(90, 20, 0, 30)).toBe(false)
  })
})
