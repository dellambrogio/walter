import { describe, expect, it, vi } from 'vitest'
import type { TrailRoute } from '../../data_providers/swisstopo/types'
import type { Ride, TrailDetail } from '../../data_providers/openstreetmap/api'
import { wayPoints } from '../../data_providers/ways'
import { drawnWay, rideWay, trailWay, wayOuting, weatherLine } from './plannedWay'

const facts = { from: 'Spiez', to: 'Bern', km: 50, ascent: 260, descent: 340, line: [[7.68, 46.69], [7.44, 46.95]] as [number, number][], profile: { step_m: 100, elevations: [630, 700, 540] }, surface: {}, ways: [] }
const stage = { ...facts, nr: 3 }
const route = { ...facts, name: 'Aare-Route', fitness: 'medium', stages: [stage] } as Ride
const here = 'http://localhost:5180/#activity=cycling&ride=cycling.8&map=8/46/7'

describe('rideWay', () => {
  it('is a stage, or a route of one, but not a route of several days', () => {
    expect(rideWay('cycling.8', route, stage)).toMatchObject({ id: 'cycling.8.3', key: 'ride:cycling.8.3', name: 'Spiez → Bern', bbox: [7.44, 46.69, 7.68, 46.95] })
    expect(rideWay('cycling.8', { ...route, stages: undefined }, null)).toMatchObject({ id: 'cycling.8', name: 'Aare-Route' })
    expect(rideWay('cycling.8', route, null)).toBeNull()
  })
  it('goes the other way round too, its climb with it, but not a one-way route', () => {
    const there = rideWay('cycling.8', route, stage)!
    const back = there.swap!()
    expect(back).toMatchObject({ id: there.id, key: 'ride:cycling.8.3:back', back: true, name: 'Bern → Spiez', elevations: [540, 700, 630], outing: { ascent: 340, descent: 260 } })
    expect(back.line).toEqual([...there.line].reverse())
    expect(back.link(here, '2027-01-02')).toContain('rev=1')
    expect(back.swap!()).toMatchObject({ key: there.key, back: false, line: there.line, outing: there.outing })
    expect(rideWay('cycling.8', { ...route, oneway: true }, stage)!.swap).toBeUndefined()
    expect(rideWay('cycling.8', route, { ...stage, to: 'Spiez' })!.swap).toBeUndefined()
  })
  it('has its picture with its own line, and its heights to tell which way it climbs', () => {
    const way = rideWay('cycling.8', route, stage)!
    const { outing, rough } = wayOuting(way)
    expect(outing).toMatchObject({ id: way.id, bbox: way.bbox, drawn: { color: way.color } })
    expect(outing.drawn!.pieces[0][0][0]).toBeCloseTo(7.68, 3)
    expect(wayPoints(rough).map((p) => p.top)).toEqual([630, 540])
  })
  it('links to itself on its day, in its activity', () =>
    expect(new URL(rideWay('cycling.8', route, stage)!.link(here, '2027-01-02')).hash).toBe('#activity=cycling&ride=cycling.8.3&wxd=2027-01-02'))
})

it('a ski network keeps its branches apart, and its heights without a profile', () => {
  const way = trailWay({
    id: 'r1', kind: 'ski', name: 'Geschinen', shape: 'network', km: 9, time_h: 1, low_m: 1300, top_m: 1400, point: [8.28, 46.5], bbox: [8.2, 46.4, 8.3, 46.5],
    geometry: { type: 'MultiLineString', coordinates: [[[8.2, 46.4], [8.3, 46.5]], [[8.25, 46.4], [8.3, 46.4]]] },
  } as TrailDetail)
  expect(way.pieces).toHaveLength(2)
  expect(way.swap).toBeUndefined()
  expect(weatherLine(way).map((p) => p[2])).toEqual([1400, 1300, 1300, 1300])
})

it('one of My Hikes goes by its name, and its link has its points and the day', () => {
  vi.stubGlobal('window', { location: { href: 'http://localhost:5180/#x' } })
  const route = { km: 5.04, ascent: 100, descent: 90, time_h: 1.5, bbox: [7, 46, 8, 47], geometry: { type: 'LineString', coordinates: [[7.1, 46.1, 500], [7.2, 46.2, 600]] }, waypoints: [], profile: { step_m: 50, elevations: [500, 600] } } as unknown as TrailRoute
  const way = drawnWay({ id: 5, name: 'Eiger walk', typed: 'Eiger walk', waypoints: [[7.1, 46.1], [7.2, 46.2]] }, route)
  expect(way).toMatchObject({ id: 'hike:5', key: 'hike:5', mine: true, name: 'Eiger walk', outing: { km: 5, name: 'Eiger walk' }, line: [[7.1, 46.1], [7.2, 46.2]] })
  expect(way.link('', '2027-01-02')).toMatch(/#hike=7\.1,46\.1\/7\.2,46\.2&name=.*&wxd=2027-01-02$/)
  vi.unstubAllGlobals()
})
