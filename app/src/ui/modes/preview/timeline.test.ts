import { describe, expect, it } from 'vitest'
import type { TripTrack } from '../../../data_providers/opentransportdata/api'
import type { Stop, Trip } from '../../../data_providers/sbb/api'
import type { DayPlan } from '../../trip/calendar'
import { buildTimeline, HIKE_ONLY_START, hikePlayMs, hikeStartAt, momentAt, playAt, type HikeLine } from './timeline'

// Made-up places and times: a day out on 20 July 1969
const DAY = '1969-07-20'
const iso = (hhmm: string) => `${DAY}T${hhmm}:00+01:00`
// About 4.4 km east, flat, then 300 m up over the last km
const LINE: HikeLine = [
  [8.0, 46.6, 1000],
  [8.02, 46.6, 1000],
  [8.04, 46.6, 1000],
  [8.05, 46.6, 1300],
]
const stop = (lon: number, lat: number, walk_min: number, extra: Partial<Stop> = {}): Stop => ({ id: 'x', name: 'Stop', distance_m: 300, walk_min, lon, lat, ...extra })
const trip = (depart: string, arrive: string, legs: [string, string, string][]): Trip => ({
  depart: iso(depart),
  arrive: iso(arrive),
  transfers: Math.max(0, legs.filter((l) => l[0] !== 'WALK').length - 1),
  legs: legs.map(([mode, d, a]) => ({ mode: mode as Trip['legs'][number]['mode'], line: null, from: 'A', to: 'B', depart: d, arrive: a })),
})
const line = (way: 'out' | 'back', kind: 'pt' | 'walk', mode: string | null, coordinates: [number, number][]): TripTrack['features'][number] => ({
  type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: { kind, mode, line: null, to: null, way },
})

function plan(over: Partial<DayPlan> = {}): DayPlan {
  return {
    day: DAY, title: 'Hike: A → B', origin: 'Home', startStop: 'Start', endStop: 'End',
    out: trip('07:00', '08:30', [['RAIL', '07:00', '07:50'], ['BUS', '08:00', '08:30']]),
    back: trip('16:00', '17:30', [['BUS', '16:00', '16:20'], ['RAIL', '16:30', '17:30']]),
    hike: { start: 8 * 60 + 40, end: 8 * 60 + 40 + 120 + 60, lunch: 60, time_h: 2 },
    readyAt: 8 * 60 + 40 + 180 + 10,
    url: '',
    stops: { start: stop(7.99, 46.6, 10), end: stop(8.06, 46.6, 10) },
    ...over,
  }
}
const TRACK: TripTrack = {
  type: 'FeatureCollection',
  features: [
    line('out', 'pt', 'rail', [[7.5, 46.9], [7.8, 46.7]]),
    line('out', 'walk', null, [[7.8, 46.7], [7.801, 46.7]]),
    line('out', 'pt', 'bus', [[7.801, 46.7], [7.99, 46.6]]),
    line('back', 'pt', 'bus', [[8.06, 46.6], [7.9, 46.7]]),
    line('back', 'pt', 'rail', [[7.9, 46.7], [7.5, 46.9]]),
  ],
}

describe('buildTimeline without a plan', () => {
  it('is the hike alone from 09:00, at the hike pace', () => {
    const tl = buildTimeline({ line: LINE, hikeHours: 2, plan: null, track: null, day: DAY })!
    expect(tl.parts.map((p) => p.kind)).toEqual(['hike'])
    expect(tl.start).toBe(HIKE_ONLY_START)
    expect(tl.end).toBe(HIKE_ONLY_START + 120)
    expect(tl.duration).toBe(60_000)
  })
  it('spends more time on the climb than on as much flat', () => {
    const tl = buildTimeline({ line: LINE, hikeHours: 2, plan: null, track: null, day: DAY })!
    const t = tl.parts[0].times
    const flatPerM = (t[1] - t[0]) / 1530 // ~1.53 km a segment
    const climbPerM = (t[3] - t[2]) / 765
    expect(climbPerM).toBeGreaterThan(flatPerM * 3)
  })
  it('needs two points', () => {
    expect(buildTimeline({ line: [[8, 46]], hikeHours: 1, plan: null, track: null, day: DAY })).toBeNull()
  })
})

describe('buildTimeline with a plan', () => {
  const tl = buildTimeline({ line: LINE, hikeHours: 2, plan: plan(), track: TRACK, day: DAY })!

  it('runs ride, walk, hike, lunch, hike, walk, wait, ride on one clock', () => {
    expect(tl.parts.map((p) => p.kind)).toEqual(['ride', 'walk', 'hike', 'lunch', 'hike', 'walk', 'wait', 'ride'])
    expect(tl.start).toBe(7 * 60)
    expect(tl.end).toBe(17 * 60 + 30)
    for (let i = 1; i < tl.parts.length; i++) {
      expect(tl.parts[i].from).toBeCloseTo(tl.parts[i - 1].to)
      expect(tl.parts[i].playFrom).toBe(tl.parts[i - 1].playTo)
    }
  })
  it('opens at the hike\'s start, whether the ride\'s lines are in or not', () => {
    const cut = buildTimeline({ line: LINE, hikeHours: 2, plan: plan(), track: null, day: DAY })!
    for (const t of [tl, cut]) {
      const m = momentAt(t, hikeStartAt(t))
      expect(m.part.kind).toBe('hike')
      expect(m.minute).toBe(8 * 60 + 40)
      expect(m.at).toEqual([8.0, 46.6])
      expect(hikeStartAt(t)).toBeGreaterThan(0)
    }
    expect(hikeStartAt(buildTimeline({ line: LINE, hikeHours: 2, plan: null, track: null, day: DAY })!)).toBe(0)
  })
  it('gives each ride 4 s and the hike about a minute', () => {
    const rides = tl.parts.filter((p) => p.kind === 'ride')
    rides.forEach((r) => expect(r.playTo - r.playFrom).toBe(96000))
    const hiking = tl.parts.filter((p) => p.kind === 'hike').reduce((s, p) => s + p.playTo - p.playFrom, 0)
    expect(hiking).toBeGreaterThan(59_000)
    expect(hiking).toBeLessThan(61_000)
  })
  it('has lunch at the halfway time for its length', () => {
    const lunch = tl.parts.find((p) => p.kind === 'lunch')!
    expect(lunch.from).toBeCloseTo(8 * 60 + 40 + 60)
    expect(lunch.to - lunch.from).toBe(60)
    expect(lunch.playTo - lunch.playFrom).toBe(2000)
  })
  it('gives the ride lines their legs’ times, the change walk the wait between', () => {
    const out = tl.parts[0]
    expect(out.label).toBe('Train to Start')
    expect(out.times[0]).toBe(7 * 60)
    expect(out.times[1]).toBe(7 * 60 + 50) // the train's end
    expect(out.times[out.times.length - 1]).toBe(8 * 60 + 30)
    expect(out.modes).toContain('walk')
    expect(out.modes[0]).toBe('rail')
  })
  it('spreads the ride by distance when lines and legs don’t match', () => {
    const odd: TripTrack = { type: 'FeatureCollection', features: [line('out', 'pt', 'rail', [[7.5, 46.9], [7.7, 46.8], [7.99, 46.6]])] }
    const t = buildTimeline({ line: LINE, hikeHours: 2, plan: plan(), track: odd, day: DAY })!.parts[0]
    expect(t.kind).toBe('ride')
    expect(t.times[0]).toBe(7 * 60)
    expect(t.times[2]).toBe(8 * 60 + 30)
    expect(t.times[1]).toBeGreaterThan(7 * 60)
    expect(t.times[1]).toBeLessThan(8 * 60 + 30)
  })
  it('cuts a ride with no line, the clock running on', () => {
    const t = buildTimeline({ line: LINE, hikeHours: 2, plan: plan(), track: null, day: DAY })!
    expect(t.parts[0].kind).toBe('cut')
    expect(t.parts[0].from).toBe(7 * 60)
    expect(t.parts[0].to).toBe(8 * 60 + 30)
    expect(t.parts[0].playTo - t.parts[0].playFrom).toBeLessThan(4000)
  })
  it('takes the lift between the stop and the trail', () => {
    const lift = { name: 'Top', website: null, kind: 'gondola', ride_min: 8, line: [[7.99, 46.6], [7.999, 46.6]] as [number, number][] }
    const p = plan({ stops: { start: stop(7.99, 46.6, 20, { lift }), end: stop(8.06, 46.6, 10) }, hike: { start: 8 * 60 + 50, end: 8 * 60 + 50 + 180, lunch: 60, time_h: 2 } })
    const t = buildTimeline({ line: LINE, hikeHours: 2, plan: p, track: TRACK, day: DAY })!
    expect(t.parts.slice(0, 4).map((x) => x.kind)).toEqual(['ride', 'walk', 'ride', 'walk'])
    expect(t.parts[2].label).toBe('Gondola Top')
    expect(t.parts[2].to - t.parts[2].from).toBe(8)
  })
})

describe('momentAt and playAt', () => {
  const tl = buildTimeline({ line: LINE, hikeHours: 2, plan: plan(), track: TRACK, day: DAY })!

  it('starts at home and ends at home', () => {
    expect(momentAt(tl, 0).at).toEqual([7.5, 46.9])
    expect(momentAt(tl, tl.duration).at).toEqual([7.5, 46.9])
    expect(momentAt(tl, -5).minute).toBe(tl.start)
  })
  it('counts the hike done, standing still at lunch', () => {
    const lunch = tl.parts.find((p) => p.kind === 'lunch')!
    const atLunch = momentAt(tl, (lunch.playFrom + lunch.playTo) / 2)
    expect(atLunch.part.kind).toBe('lunch')
    expect(atLunch.hikeDone).toBeGreaterThan(0)
    expect(atLunch.hikeDone).toBeLessThan(tl.hikeM)
    const end = tl.parts.filter((p) => p.kind === 'hike')[1]
    expect(momentAt(tl, end.playTo - 1).hikeDone).toBeCloseTo(tl.hikeM, -1)
  })
  it('goes back and forth: a minute’s play time shows that minute', () => {
    for (const minute of [7 * 60 + 10, 9 * 60, 11 * 60 + 15, 16 * 60 + 45]) {
      expect(momentAt(tl, playAt(tl, minute)).minute).toBeCloseTo(minute, 5)
    }
  })
  it('names the vehicle', () => {
    expect(momentAt(tl, 100).mode).toBe('rail')
    const hikeMid = tl.parts[2]
    expect(momentAt(tl, (hikeMid.playFrom + hikeMid.playTo) / 2).mode).toBe('hike')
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

describe('buildTimeline, the hike alone (a phone)', () => {
  it('skips the rides, the walks to the stops and the wait, keeping the plan\'s times and lunch', () => {
    const tl = buildTimeline({ line: LINE, hikeHours: 2, plan: plan(), track: TRACK, day: DAY, hikeOnly: true })!
    expect(tl.parts.map((p) => p.kind)).toEqual(['hike', 'lunch', 'hike'])
    expect(tl.start).toBe(8 * 60 + 40)
    expect(tl.end).toBe(8 * 60 + 40 + 180)
    expect(tl.day).toBe(DAY)
  })
})
