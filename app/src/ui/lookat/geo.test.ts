import { describe, expect, it } from 'vitest'
import { bearing, compass, curvatureDrop, distance, elevationAngle, pitchFor } from './geo'

describe('geo', () => {
  it('measures distances on the sphere', () => {
    expect(distance([8, 46], [8, 47])).toBeCloseTo(111_195, -1)
    expect(distance([8, 46], [9, 46])).toBeCloseTo(77_242, -2)
    expect(distance([8, 46], [8, 46])).toBe(0)
  })

  it('gives the direction clockwise from north', () => {
    expect(bearing([8, 46], [8, 47])).toBeCloseTo(0)
    expect(bearing([8, 46], [9, 46])).toBeCloseTo(89.64, 1)
    expect(bearing([8, 46], [8, 45])).toBeCloseTo(180)
    expect(bearing([8, 46], [7, 46])).toBeCloseTo(270.36, 1)
  })

  it('names eight compass points', () => {
    expect([0, 44, 46, 135, 180, 225, 270, 315, 338, 359, -45].map(compass)).toEqual([
      'N', 'NE', 'NE', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'N', 'NW',
    ])
  })

  it('lowers far points by the curvature, less the refraction', () => {
    expect(curvatureDrop(0)).toBe(0)
    expect(curvatureDrop(20_000)).toBeCloseTo(27.3, 1)
    expect(curvatureDrop(150_000)).toBeCloseTo(1536, 0)
  })

  it('tells the angle above level', () => {
    expect(elevationAngle(500, 1500, 1000)).toBeCloseTo(45, 1)
    expect(elevationAngle(500, 500, 10_000)).toBeLessThan(0) // level ground falls away
  })

  it('tilts the camera to a point, no further than the flat map can', () => {
    expect(pitchFor(0)).toBe(89)
    expect(pitchFor(-10)).toBe(80)
    expect(pitchFor(5)).toBe(89)
    expect(pitchFor(-120)).toBe(0)
  })
})
