import { describe, expect, it } from 'vitest'
import { toLv95, toWgs84, type LonLat } from '../geo'
import { hikingHours, resample, Router, summarize } from './route'
import { decodeTile, encodeTile } from './tiles'

// A made-up graph in one 5 km cell near Bern (LV95 2600000/1200000 is its old observatory):
//   1 ----a---- 2 ----b---- 3        a, b: flat, 1 km each
//   |                       |
//   +---------- c ----------+        c: 1 km detour south, 100 m up then down
const X = 26000000 // decimetres
const Y = 12000000
const nodes = [
  { id: 1, x: X, y: Y },
  { id: 2, x: X + 10000, y: Y },
  { id: 3, x: X + 20000, y: Y },
]
const flat = (km: number) => hikingHours(km, 0, 0) * 3600
const edges = [
  { id: 10, source: 1, target: 2, cost: flat(1), reverseCost: flat(1), coords: [[X, Y, 5000], [X + 5000, Y, 5000], [X + 10000, Y, 5000]] as [number, number, number][] },
  { id: 11, source: 3, target: 2, cost: flat(1), reverseCost: flat(1), coords: [[X + 20000, Y, 5000], [X + 10000, Y, 5000]] as [number, number, number][] },
  {
    id: 12, source: 1, target: 3, cost: hikingHours(3, 100, 100) * 3600, reverseCost: hikingHours(3, 100, 100) * 3600,
    coords: [[X, Y, 5000], [X, Y - 10000, 6000], [X + 20000, Y - 10000, 6000], [X + 20000, Y, 5000]] as [number, number, number][],
  },
]
const cellX = Math.floor(X / 50000)
const cellY = Math.floor((Y - 10000) / 50000)
const tileBytes = encodeTile(nodes, edges)
const router = () =>
  new Router({
    index: async () => ({ version: 1, cell_m: 5000, cells: [[cellX, cellY]] }),
    tile: async () => tileBytes,
  })
const at = (dx: number, dy: number): LonLat => toWgs84([2600000 + dx, 1200000 + dy])

describe('tiles', () => {
  it('decodes what was encoded', () => {
    const tile = decodeTile(tileBytes)
    expect([...tile.nodeId]).toEqual([1, 2, 3])
    expect([...tile.first]).toEqual([0, 3, 5, 9])
    expect([...tile.coords.slice(9, 15)]).toEqual([X + 20000, Y, 5000, X + 10000, Y, 5000])
    expect([...tile.box.slice(8, 12)]).toEqual([X, Y - 10000, X + 20000, Y])
  })
})

describe('geo', () => {
  it('round-trips LV95 within a metre', () => {
    const [x, y] = toLv95(toWgs84([2645000, 1164000]))
    expect(Math.abs(x - 2645000)).toBeLessThan(1)
    expect(Math.abs(y - 1164000)).toBeLessThan(1)
  })
})

describe('router', () => {
  it('snaps, takes the quickest way and walks edges backwards when needed', async () => {
    const route = await router().route([at(30, 40), at(1990, -20)])
    expect(route.km).toBeCloseTo(2, 1)
    expect(route.ascent).toBe(0)
    expect(route.time_h).toBe(0.5)
    expect(route.geometry.coordinates).toHaveLength(4) // the shared junction is not repeated
    expect(route.waypoints[1][0]).toBeCloseTo(at(2000, 0)[0], 4)
    expect(route.profile.elevations).toEqual(Array(81).fill(500))
  })

  it('joins several waypoints in order', async () => {
    const route = await router().route([at(0, 0), at(2000, 0), at(1000, 0)])
    expect(route.km).toBeCloseTo(3, 1)
  })

  it('explains points off the trails and points on the same junction', async () => {
    await expect(router().route([at(0, 0), at(0, 5000)])).rejects.toThrow('Point 2 is more than 1000 m from a hiking trail')
    await expect(router().route([at(0, 0), at(10, 10)])).rejects.toThrow('The points snap to the same place on the trails')
  })
})

describe('summary', () => {
  it('follows DIN 33466', () => {
    expect(hikingHours(12, 0, 0)).toBe(3)
    expect(hikingHours(4, 600, 0)).toBe(2.5) // climb 2 h, flat 1 h counts half
  })

  it('samples heights every 25 m plus the end', () => {
    expect(resample([0, 60], [100, 160])).toEqual([100, 125, 150, 160])
    expect(resample([0, 50], [100, 150])).toEqual([100, 125, 150])
  })

  it('adds up distance, ascent and descent', () => {
    const r = summarize([[7, 46], [7.1, 46]], [[0, 0, 100], [300, 400, 150], [600, 800, 120]], {
      type: 'LineString',
      coordinates: [[7, 46, 100], [7.05, 46.01, 150], [7.1, 46, 120]],
    })
    expect([r.km, r.ascent, r.descent]).toEqual([1, 50, 30])
    expect(r.bbox).toEqual([7, 46, 7.1, 46.01])
  })
})
