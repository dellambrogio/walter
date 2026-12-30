import { describe, expect, it } from 'vitest'
import { buildTimeline, HIKE_ONLY_START, type HikeLine } from './timeline'

// Made-up places and times: a day out on 20 July 1969
const DAY = '1969-07-20'
// About 4.4 km east, flat, then 300 m up over the last km
const LINE: HikeLine = [
  [8.0, 46.6, 1000],
  [8.02, 46.6, 1000],
  [8.04, 46.6, 1000],
  [8.05, 46.6, 1300],
]
const plan = { day: DAY, hike: { start: 8 * 60 + 40, end: 8 * 60 + 40 + 120 + 60, lunch: 60, time_h: 2 } }

describe('buildTimeline without a plan', () => {
  it('is the hike alone from 09:00, at the hike pace', () => {
    const tl = buildTimeline({ line: LINE, hikeHours: 2, plan: null, day: DAY })!
    expect(tl.parts.map((p) => p.kind)).toEqual(['hike'])
    expect(tl.start).toBe(HIKE_ONLY_START)
    expect(tl.end).toBe(HIKE_ONLY_START + 120)
  })
  it('spends more time on the climb than on as much flat', () => {
    const tl = buildTimeline({ line: LINE, hikeHours: 2, plan: null, day: DAY })!
    const t = tl.parts[0].times
    const flatPerM = (t[1] - t[0]) / 1530 // ~1.53 km a segment
    const climbPerM = (t[3] - t[2]) / 765
    expect(climbPerM).toBeGreaterThan(flatPerM * 3)
  })
  it('needs two points', () => {
    expect(buildTimeline({ line: [[8, 46]], hikeHours: 1, plan: null, day: DAY })).toBeNull()
  })
})

describe('buildTimeline with a plan', () => {
  const tl = buildTimeline({ line: LINE, hikeHours: 5, plan, day: '1969-01-01' })!

  it("is the hike and its lunch at the plan's day and times, on one clock", () => {
    expect(tl.day).toBe(DAY)
    expect(tl.parts.map((p) => p.kind)).toEqual(['hike', 'lunch', 'hike'])
    expect(tl.start).toBe(8 * 60 + 40)
    expect(tl.end).toBe(8 * 60 + 40 + 180)
    for (let i = 1; i < tl.parts.length; i++) {
      expect(tl.parts[i].from).toBeCloseTo(tl.parts[i - 1].to)
    }
  })
  it('has lunch at the halfway time for its length', () => {
    const lunch = tl.parts[1]
    expect(lunch.from).toBeCloseTo(8 * 60 + 40 + 60)
    expect(lunch.to - lunch.from).toBe(60)
    expect(lunch.hikeM[0]).toBe(lunch.hikeM[1])
  })
})
