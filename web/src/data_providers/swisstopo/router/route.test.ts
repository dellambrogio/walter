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
  it('takes the quickest way between junctions and walks edges backwards when needed', async () => {
    const route = await router().route([at(0, 0.5), at(2000, 0)])
    expect(route.km).toBeCloseTo(2, 1)
    expect(route.ascent).toBe(0)
    expect(route.time_h).toBe(0.5)
    expect(route.geometry.coordinates).toHaveLength(4) // the shared junction is not repeated
    expect(route.waypoints[1][0]).toBeCloseTo(at(2000, 0)[0], 4)
    expect(route.profile.elevations).toEqual(Array(81).fill(500))
  })

  it('snaps onto the nearest point of a trail, part-way along it', async () => {
    const route = await router().route([at(500, 40), at(1500, -30)])
    expect(route.km).toBeCloseTo(1, 2)
    expect(route.time_h).toBe(0.25)
    expect(route.waypoints[0][0]).toBeCloseTo(at(500, 0)[0], 5)
    expect(route.waypoints[0][1]).toBeCloseTo(at(500, 0)[1], 5)
    expect(route.waypoints[1][0]).toBeCloseTo(at(1500, 0)[0], 5)
  })

  it('goes straight between two points on the same trail, either way', async () => {
    expect((await router().route([at(200, 10), at(800, -10)])).km).toBeCloseTo(0.6, 2)
    expect((await router().route([at(800, -10), at(200, 10)])).km).toBeCloseTo(0.6, 2)
    expect((await router().route([at(200, 10), at(800, -10), at(400, 5)])).km).toBeCloseTo(1, 2)
  })

  it('joins several waypoints in order', async () => {
    const route = await router().route([at(0, 0), at(2000, 0), at(1000, 0)])
    expect(route.km).toBeCloseTo(3, 1)
  })

  it('tells which point cannot be reached', async () => {
    // Another trail, 300 m long, joined to nothing: 3.5 km east of junction 1
    const island = [{ id: 8, x: X + 35000, y: Y }, { id: 9, x: X + 38000, y: Y }]
    const bytes = encodeTile([...nodes, ...island], [
      ...edges,
      { id: 13, source: 8, target: 9, cost: flat(0.3), reverseCost: flat(0.3), coords: [[X + 35000, Y, 5000], [X + 38000, Y, 5000]] },
    ])
    const split = new Router({ index: async () => ({ version: 1, cell_m: 5000, cells: [[cellX, cellY]] }), tile: async () => bytes })
    const [a, b, off] = [at(0, 0), at(1000, 0), at(3500, 0)]
    const fails = (points: LonLat[], point: number) =>
      expect(split.route(points)).rejects.toMatchObject({ message: `No path leads to point ${point + 1}`, point })
    await fails([a, off], 1)
    await fails([off, a], 0)
    await fails([off, a, b], 0)
    await fails([a, off, b], 1)
    await fails([a, b, off], 2)
    await fails([a, at(0.5, 0.5), b, off], 3) // a point on another's place still counts
    await expect(router().route([a, at(0, 5000), b])).rejects.toMatchObject({ point: 1 })
  })

  it('leaves a piece that joins nothing for the paths that connect', async () => {
    // A path 200 m long, 100 m north of the trail between junctions 1 and 2
    const piece = [{ id: 8, x: X + 4000, y: Y + 1000 }, { id: 9, x: X + 6000, y: Y + 1000 }]
    const bytes = encodeTile([...nodes, ...piece], [
      ...edges,
      { id: 13, source: 8, target: 9, cost: flat(0.2), reverseCost: flat(0.2), coords: [[X + 4000, Y + 1000, 5000], [X + 6000, Y + 1000, 5000]] },
    ])
    const split = new Router({ index: async () => ({ version: 1, cell_m: 5000, cells: [[cellX, cellY]] }), tile: async () => bytes })
    const route = await split.route([at(500, 90), at(1500, 10)])
    expect(route.km).toBeCloseTo(1, 2)
    expect(route.waypoints[0][1]).toBeCloseTo(at(500, 0)[1], 5) // on the trail, not the piece
    expect((await split.route(route.waypoints)).km).toBeCloseTo(1, 2) // routed again from there, the same
    expect((await split.route([at(410, 90), at(590, 90)])).km).toBeCloseTo(0.18, 2) // a walk on the piece alone stays there
  })

  it('explains points off the paths and points on the same junction', async () => {
    await expect(router().route([at(0, 0), at(0, 5000)])).rejects.toThrow('Point 2 is more than 1000 m from a path')
    await expect(router().route([at(0, 0), at(0.5, 0.5)])).rejects.toThrow('The points snap to the same place on the trails')
  })
})

describe('router with streets', () => {
  // A street north from junction 1 to a station (4), 1.8 km, in a street tile of its own: it costs twice its time
  const station = { id: 4, x: X, y: Y + 18000 }
  const street = encodeTile([nodes[0], station], [
    { id: 20, source: 1, target: 4, cost: flat(1.8) * 2, reverseCost: flat(1.8) * 2, coords: [[X, Y, 5000], [X, Y + 18000, 5000]] },
  ])
  const withStreets = (streetTile = street) =>
    new Router(
      { index: async () => ({ version: 1, cell_m: 5000, cells: [[cellX, cellY]] }), tile: async () => tileBytes },
      { index: async () => ({ version: 1, cell_m: 1000, cells: [[X / 10000, Y / 10000]] }), tile: async () => streetTile },
    )

  it('starts on a street near the station and takes the trails from there', async () => {
    const route = await withStreets().route([at(10, 1700), at(2000, 0)])
    expect(route.km).toBeCloseTo(3.7, 2)
    expect(route.time_h).toBeCloseTo(hikingHours(3.7, 0, 0), 1) // the time a walk takes, not what the router weighs
    expect(route.waypoints[0][0]).toBeCloseTo(at(0, 1700)[0], 5)
    expect(route.street_km).toBeCloseTo(1.7, 2) // the cut street, station side of the point left out
  })

  it('counts no street on the trails alone', async () => {
    expect((await withStreets().route([at(500, 40), at(1500, -30)])).street_km).toBe(0)
  })

  it('needs the streets for a point far from the trails', async () => {
    await expect(router().route([at(10, 1700), at(2000, 0)])).rejects.toThrow('Point 1 is more than 1000 m from a path')
  })

  it('keeps to the trails without the streets that do not load', async () => {
    const broken = new Router(
      { index: async () => ({ version: 1, cell_m: 5000, cells: [[cellX, cellY]] }), tile: async () => tileBytes },
      { index: async () => Promise.reject(new Error('streets/index.json: 404')), tile: async () => street },
    )
    expect((await broken.route([at(500, 40), at(1500, -30)])).km).toBeCloseTo(1, 2)
  })
})

describe('router along a line', () => {
  // The line a stage takes, a few metres off the trails as SchweizMobil's lines are
  const south = [at(0, 5), at(8, -1000), at(1990, -1006), at(2000, 10)]
  const north = [at(-20, 30), at(1000, 8), at(2010, -6)]

  it('keeps to the line where the quickest way would take another trail', async () => {
    const route = await router().routeAlong(south)
    expect(route.km).toBeCloseTo(4, 1) // the detour c, not a and b
    expect(route.ascent).toBe(100)
    expect(route.time_h).toBeCloseTo(hikingHours(4, 100, 100), 1)
  })

  it('takes the quickest way where that is the line', async () => {
    const route = await router().routeAlong(north)
    expect(route.km).toBeCloseTo(2, 1)
    expect(route.waypoints).toHaveLength(2) // the junction on the way is on the quickest way anyway: not kept
  })

  it('goes there and back again along a line that does', async () => {
    const route = await router().routeAlong([at(0, 0), at(1000, 0), at(2000, 0), at(1000, 0), at(0, 0)])
    expect(route.km).toBeCloseTo(4, 1)
    expect(route.waypoints).toHaveLength(3) // where it turns back is kept
    expect(route.waypoints[1][0]).toBeCloseTo(at(2000, 0)[0], 4)
  })

  it('refuses a line that leaves the trails', async () => {
    await expect(router().routeAlong([at(0, 0), at(500, 800), at(1500, 800), at(2000, 0)])).rejects.toThrow(/^Only \d+% of it is on the hiking trails/)
  })

  it('explains ends off the trails', async () => {
    await expect(router().routeAlong([at(0, 0), at(0, 5000)])).rejects.toThrow('The end is more than 1000 m from a hiking trail')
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
