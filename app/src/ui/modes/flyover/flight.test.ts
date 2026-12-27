import { describe, expect, it } from 'vitest'
import type { XY } from '../../../data_providers/swisstopo/types'
import { along, flightMs, fly, plan, resample, smooth, type Ground } from './flight'

const straight: XY[] = [[2600000, 1200000], [2606000, 1200000]]
const heights = (g: Ground, z: (p: XY) => number) => ({ walker: g.walker.map(z), camera: g.camera.map(z), between: g.between.map((l) => l.map(z)) })

describe('the flyover', () => {
  it('spaces the points evenly, from the start to the end', () => {
    const { points, length } = resample([[0, 0], [100, 0], [100, 130]])
    expect(length).toBe(230)
    expect(points[0]).toEqual([0, 0])
    expect(points.at(-1)).toEqual([100, 130])
    expect(points).toHaveLength(6)
  })

  it('leaves an even line as it is when smoothing', () => {
    for (const v of smooth(Array(20).fill(7), 4)) expect(v).toBeCloseTo(7)
  })

  it('follows from behind and above', () => {
    const g = plan(straight)
    const f = fly(g, heights(g, () => 1000))
    const [walker, camera] = [along(f.walker, 0.5), along(f.camera, 0.5)]
    expect(walker[0] - camera[0]).toBeGreaterThan(800)
    expect(camera[2]).toBeGreaterThan(1250)
  })

  it('stays over a ridge between it and the walker, and over the ground', () => {
    const g = plan(straight)
    const ridge = ([x]: XY) => (x > 2602500 && x < 2602900 ? 1900 : 1000)
    const h = heights(g, ridge)
    const f = fly(g, h)
    f.camera.forEach((c, i) => {
      expect(c[2]).toBeGreaterThan(h.camera[i])
      ;[0.25, 0.5, 0.75].forEach((s, k) => expect(f.walker[i][2] + (c[2] - f.walker[i][2]) * s).toBeGreaterThan(h.between[i][k]))
    })
  })

  it('turns little on a zigzag', () => {
    const zigzag: XY[] = Array.from({ length: 60 }, (_, i) => [2600000 + i * 60, 1200000 + (i % 2) * 120])
    const g = plan(zigzag)
    g.camera.slice(1).forEach((c, i) => expect(Math.hypot(c[0] - g.camera[i][0], c[1] - g.camera[i][1])).toBeLessThan(150))
  })

  it('takes from 40 seconds to 2 minutes', () => {
    expect(flightMs(1000)).toBe(40000)
    expect(flightMs(12000)).toBe(60000)
    expect(flightMs(60000)).toBe(120000)
  })
})
