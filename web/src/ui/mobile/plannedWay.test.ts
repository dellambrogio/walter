import { describe, expect, it } from 'vitest'
import type { Ride, TrailDetail } from '../../data_providers/openstreetmap/api'
import { rideWay, trailWay, weatherLine } from './plannedWay'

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
