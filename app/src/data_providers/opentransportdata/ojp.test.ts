import { describe, expect, it } from 'vitest'
import type { Trip } from '../sbb/types'
import { pickTrip, toGeoJson, tripRequest, type OjpTrip } from './ojp'
import type { TrackLeg } from './types'

const trip: Trip = { depart: '2026-12-05T08:02:00+01:00', arrive: '2026-12-05T10:43:00+01:00', transfers: 3, legs: [] }
const leg: TrackLeg = { kind: 'pt', mode: 'rail', line: 'IC8', to: 'Bern', coordinates: [[8.5, 47.4], [7.4, 46.9]] }

describe('trip request', () => {
  it('asks for the legs’ tracks from stop to stop, at the departure', () => {
    const xml = tripRequest('8503000', '8507300', trip.depart)
    expect(xml).toContain('<StopPlaceRef>8503000</StopPlaceRef>')
    expect(xml).toContain('<StopPlaceRef>8507300</StopPlaceRef>')
    expect(xml).toContain('<DepArrTime>2026-12-05T08:02:00+01:00</DepArrTime>')
    expect(xml).toContain('<IncludeLegProjection>true</IncludeLegProjection>')
  })
  it('escapes what it sends', () => {
    expect(tripRequest('a<b', '1', trip.depart)).toContain('a&#60;b')
  })
})

describe('picking the trip', () => {
  // OJP answers in UTC
  const ojp = (start: string, end: string, legs = [leg]): OjpTrip => ({ start, end, legs })
  it('takes the one with the same departure and arrival', () => {
    const earlier = ojp('2026-12-05T07:02:00Z', '2026-12-05T09:43:00Z')
    const faster = ojp('2026-12-05T07:02:00Z', '2026-12-05T09:30:00Z')
    const same = ojp('2026-12-05T07:02:00Z', '2026-12-05T09:43:00Z', [{ ...leg, line: 'IR' }])
    expect(pickTrip([ojp('2026-12-05T06:32:00Z', '2026-12-05T09:13:00Z'), faster, same], trip)).toBe(same)
    expect(pickTrip([faster, earlier], trip)).toBe(earlier)
  })
  it('else the same departure, else none', () => {
    const faster = ojp('2026-12-05T07:02:00Z', '2026-12-05T09:30:00Z')
    expect(pickTrip([faster], trip)).toBe(faster)
    expect(pickTrip([ojp('2026-12-05T07:32:00Z', '2026-12-05T09:43:00Z')], trip)).toBeNull()
    expect(pickTrip([ojp('2026-12-05T07:02:00Z', '2026-12-05T09:43:00Z', [])], trip)).toBeNull() // no track
  })
})

describe('the line', () => {
  it('has a change point where each vehicle but the last is left', () => {
    const walk: TrackLeg = { kind: 'walk', mode: null, line: null, to: null, coordinates: [[7.4, 46.9], [7.41, 46.9]] }
    const bus: TrackLeg = { kind: 'pt', mode: 'bus', line: '3', to: 'Wilderswil', coordinates: [[7.41, 46.9], [7.8, 46.7]] }
    const train: TrackLeg = { ...leg, line: 'R61', to: 'Grindelwald', coordinates: [[7.8, 46.7], [8.0, 46.6]] }
    const changes = toGeoJson([leg, walk, bus, train]).features.filter((f) => f.properties.kind === 'change')
    expect(changes.map((f) => [f.properties.to, f.geometry.coordinates])).toEqual([
      ['Bern', [7.4, 46.9]],
      ['Wilderswil', [7.8, 46.7]],
    ])
    expect(toGeoJson([leg]).features.filter((f) => f.properties.kind === 'change')).toEqual([]) // direct
  })
  it('has none where you stay on board as the vehicle runs on under another number', () => {
    const bus53: TrackLeg = { kind: 'pt', mode: 'bus', line: '53', to: 'Blumenstein, Dorf', coordinates: [[7.49, 46.77], [7.52, 46.74]], stay: true }
    const bus50: TrackLeg = { kind: 'pt', mode: 'bus', line: '50', to: 'Thun, Bahnhof', coordinates: [[7.52, 46.74], [7.63, 46.75]] }
    const ic: TrackLeg = { ...leg, line: 'IC6', to: 'Bern', coordinates: [[7.63, 46.75], [7.44, 46.95]] }
    const features = toGeoJson([bus53, bus50, ic]).features
    expect(features.filter((f) => f.properties.kind === 'change').map((f) => f.properties.to)).toEqual(['Thun, Bahnhof'])
    expect(features.some((f) => 'stay' in f.properties)).toBe(false)
  })
})
