import { describe, expect, it } from 'vitest'
import type { DayPlan } from '../../trip/calendar'
import { sunPosition } from '../../shared/sun'
import { buildTimeline, type HikeLine } from '../preview/timeline'
import { clockOf, sunThrough } from './clock'

const line: HikeLine = [[8, 46.6, 1000], [8.02, 46.6, 1000], [8.04, 46.6, 2000]] // flat, then a climb
const alone = buildTimeline({ line, hikeHours: 4, plan: null, track: null, day: '2026-06-21', hikeOnly: true })!
const planned = buildTimeline({ line, hikeHours: 4, plan: { day: '2026-06-21', hike: { start: 600, end: 885, lunch: 45 } } as DayPlan, track: null, day: '2026-06-21', hikeOnly: true })!

describe("the flyover's clock", () => {
  it('runs from 09:00 for the hike alone, slower over the ground uphill', () => {
    const c = clockOf(alone, 60000)
    expect(c.duration).toBe(60000)
    expect(c.lunch).toBeNull()
    expect(c.at(0)).toMatchObject({ share: 0, minute: 540 })
    expect(c.at(60000)).toMatchObject({ share: 1, minute: 780 })
    expect(c.at(30000).share).toBe(0.5)
    expect(c.at(30000).minute).toBeLessThan(600)
  })

  it('rests for lunch, the clock going on, and never goes back', () => {
    const c = clockOf(planned, 60000)
    expect(c.duration).toBe(63000)
    expect(c.lunch!.to - c.lunch!.from).toBe(45)
    const all = Array.from({ length: 631 }, (_, i) => c.at(i * 100))
    expect(all[0].minute).toBe(600)
    expect(all.at(-1)).toMatchObject({ share: 1, minute: 885 })
    expect(all.filter((m) => m.lunch).length).toBeGreaterThan(27)
    all.slice(1).forEach((m, i) => {
      expect(m.minute).toBeGreaterThanOrEqual(all[i].minute)
      expect(m.share).toBeGreaterThanOrEqual(all[i].share)
      expect(m.minute - all[i].minute).toBeLessThan(5)
    })
  })

  it('has the sun where it is', () => {
    const sun = sunThrough(alone, [8, 46.6])(607)
    const real = sunPosition('2026-06-21', 607, 46.6, 8)
    expect(sun.altitude).toBeCloseTo(real.altitude, 0)
    expect(sun.azimuth).toBeCloseTo(real.azimuth, 0)
  })
})
