import { describe, expect, it } from 'vitest'
import { locate, pointAlong, round, sliceAlong, toLv95, toWgs84, type LonLat, type XY } from './geo'

describe('Swiss coordinates', () => {
  it('have their origin at the old observatory in Bern', () => {
    const [east, north] = toLv95([7.438632, 46.951083])
    expect(Math.abs(east - 2_600_000)).toBeLessThan(2)
    expect(Math.abs(north - 1_200_000)).toBeLessThan(2)
  })

  it('come back to the same place, all over Switzerland', () => {
    for (const [lon, lat] of [[6.14, 46.2], [7.59, 47.56], [9.84, 46.5], [8.95, 46.0], [8.63, 47.7]] as LonLat[]) {
      const back = toWgs84(toLv95([lon, lat]))
      expect(Math.abs(back[0] - lon)).toBeLessThan(3e-5) // ~2 m
      expect(Math.abs(back[1] - lat)).toBeLessThan(3e-5)
    }
  })

  it('round to the digits asked for', () => {
    expect(round(7.43863, 2)).toBe(7.44)
    expect(round(1234.5, 0)).toBe(1235)
  })
})

describe('pointAlong', () => {
  const north: LonLat[] = [[8, 46], [8, 46.1], [8, 46.4]]

  it('goes by length, not by point', () => {
    expect(pointAlong(north, 0)).toEqual([8, 46])
    expect(pointAlong(north, 0.5)![1]).toBeCloseTo(46.2)
    expect(pointAlong(north, 1)![1]).toBeCloseTo(46.4)
  })

  it('counts a degree of longitude as shorter than one of latitude', () => {
    // 0.1° east (~7.7 km), then 0.1° north (~11.1 km): halfway is past the corner
    const [lon, lat] = pointAlong([[8, 46], [8.1, 46], [8.1, 46.1]], 0.5)!
    expect(lon).toBeCloseTo(8.1)
    expect(lat).toBeCloseTo(46.0153, 3)
  })

  it('stays on the line, whatever the fraction and the line', () => {
    expect(pointAlong(north, -1)).toEqual([8, 46])
    expect(pointAlong(north, 2)![1]).toBeCloseTo(46.4)
    expect(pointAlong([], 0.5)).toBeNull()
    expect(pointAlong([[8, 46]], 0.5)).toEqual([8, 46])
    expect(pointAlong([[8, 46], [8, 46]], 0.5)).toEqual([8, 46]) // no length
  })
})

describe('locate', () => {
  const line: XY[] = [[0, 0], [100, 0], [100, 300]]

  it('gives the distance to the line and how far along it is', () => {
    expect(locate([50, 20], line)).toEqual({ distance: 20, position: 0.125 })
    expect(locate([130, 100], line)).toEqual({ distance: 30, position: 0.5 })
  })

  it('goes to the ends for a point past them', () => {
    expect(locate([-30, -40], line)).toEqual({ distance: 50, position: 0 })
    expect(locate([100, 310], line)).toEqual({ distance: 10, position: 1 })
  })

  it('takes the first place where a line passes twice', () => {
    expect(locate([50, 0], [[0, 0], [100, 0], [0, 0]]).position).toBe(0.25)
  })

  it('works for a line of one point, and one with a point twice', () => {
    expect(locate([3, 4], [[0, 0]])).toEqual({ distance: 5, position: 0 })
    expect(locate([50, 5], [[0, 0], [0, 0], [100, 0]])).toEqual({ distance: 5, position: 0.5 })
  })
})

describe('sliceAlong', () => {
  const line: XY[] = [[0, 0], [100, 0], [100, 100], [200, 100]]

  it('cuts between two fractions, keeping the corners between them', () => {
    expect(sliceAlong(line, 0.5, 1)).toEqual([[100, 50], [100, 100], [200, 100]])
    expect(sliceAlong([[0, 0], [100, 0]], 0.25, 0.75)).toEqual([[25, 0], [75, 0]])
  })

  it('is the whole line from 0 to 1, and past them', () => {
    expect(sliceAlong(line, 0, 1)).toEqual(line)
    expect(sliceAlong(line, -1, 2)).toEqual(line)
  })

  it('has no corner twice when cut at one', () => {
    expect(sliceAlong([[0, 0], [100, 0], [200, 0]], 0.5, 1)).toEqual([[100, 0], [200, 0]])
  })
})
