import { describe, expect, it } from 'vitest'
import { bearingDeg, poseFor, smoothBearing, targetBearing } from './camera'
import { buildTimeline, momentAt, type HikeLine } from './timeline'

const DAY = '1969-07-20'

describe('bearingDeg', () => {
  it('points east, north, south and west', () => {
    expect(bearingDeg([8, 46], [8.01, 46])).toBeCloseTo(90, 0)
    expect(bearingDeg([8, 46], [8, 46.01])).toBeCloseTo(0, 0)
    expect(bearingDeg([8, 46], [8, 45.99])).toBeCloseTo(180, 0)
    expect(bearingDeg([8, 46], [7.99, 46])).toBeCloseTo(270, 0)
  })
})

describe('smoothBearing', () => {
  it('turns the short way round across north', () => {
    const b = smoothBearing(350, 10, 700)
    expect(b > 350 || b < 10).toBe(true)
    expect(b).not.toBeCloseTo(180, 0)
  })
  it('gets most of the way in its time, none in no time', () => {
    expect(smoothBearing(0, 90, 0)).toBe(0)
    const b = smoothBearing(0, 90, 700)
    expect(b).toBeGreaterThan(50)
    expect(b).toBeLessThan(70)
  })
})

describe('targetBearing on a zigzag', () => {
  // Switchbacks every ~80 m, heading north overall
  const zigzag: HikeLine = Array.from({ length: 40 }, (_, i) => [8 + (i % 2) * 0.001, 46 + i * 0.0005])
  const tl = buildTimeline({ line: zigzag, hikeHours: 1, plan: null, track: null, day: DAY })!

  it('faces the way the path goes, not each switchback', () => {
    for (const t of [5000, 20_000, 40_000]) {
      const b = targetBearing(tl, t)!
      const fromNorth = Math.min(b, 360 - b)
      expect(fromNorth).toBeLessThan(35)
    }
  })
})

describe('poseFor', () => {
  it('is closer on foot than on a ride', () => {
    const line: HikeLine = [[8, 46], [8.01, 46]]
    const tl = buildTimeline({ line, hikeHours: 1, plan: null, track: null, day: DAY })!
    expect(poseFor(momentAt(tl, 0)).zoom).toBeGreaterThan(12)
  })
})
