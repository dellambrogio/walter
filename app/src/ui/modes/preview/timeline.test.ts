import { describe, expect, it } from 'vitest'
import { buildTimeline, HIKE_ONLY_START, hikePlayMs, momentAt, playAt, type HikeLine } from './timeline'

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
    expect(tl.duration).toBe(60_000)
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
      expect(tl.parts[i].playFrom).toBe(tl.parts[i - 1].playTo)
    }
  })
  it('gives the hike about a minute', () => {
    const hiking = tl.parts.filter((p) => p.kind === 'hike').reduce((s, p) => s + p.playTo - p.playFrom, 0)
    expect(hiking).toBeGreaterThan(59_000)
    expect(hiking).toBeLessThan(61_000)
  })
  it('has lunch at the halfway time for its length', () => {
    const lunch = tl.parts[1]
    expect(lunch.from).toBeCloseTo(8 * 60 + 40 + 60)
    expect(lunch.to - lunch.from).toBe(60)
    expect(lunch.playTo - lunch.playFrom).toBe(2000)
  })
})

describe('momentAt and playAt', () => {
  const tl = buildTimeline({ line: LINE, hikeHours: 2, plan, day: DAY })!

  it("goes from the line's start to its end", () => {
    expect(momentAt(tl, 0).at).toEqual([8.0, 46.6])
    expect(momentAt(tl, tl.duration).at).toEqual([8.05, 46.6])
    expect(momentAt(tl, -5).minute).toBe(tl.start)
  })
  it('counts the hike done, standing still at lunch', () => {
    const [, lunch, end] = tl.parts
    const atLunch = momentAt(tl, (lunch.playFrom + lunch.playTo) / 2)
    expect(atLunch.part.kind).toBe('lunch')
    expect(atLunch.hikeDone).toBeGreaterThan(0)
    expect(atLunch.hikeDone).toBeLessThan(tl.hikeM)
    expect(momentAt(tl, end.playTo - 1).hikeDone).toBeCloseTo(tl.hikeM, -1)
  })
  it('goes back and forth: a minute’s play time shows that minute', () => {
    for (const minute of [8 * 60 + 50, 9 * 60, 10 * 60 + 15, 11 * 60 + 30]) {
      expect(momentAt(tl, playAt(tl, minute)).minute).toBeCloseTo(minute, 5)
    }
  })
})

describe('hikePlayMs', () => {
  it('is 60 s up to 4 hours, 90 s from 8', () => {
    expect(hikePlayMs(60)).toBe(60_000)
    expect(hikePlayMs(240)).toBe(60_000)
    expect(hikePlayMs(360)).toBe(75_000)
    expect(hikePlayMs(600)).toBe(90_000)
  })
})
