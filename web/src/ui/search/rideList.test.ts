import { expect, it } from 'vitest'
import type { SportCollection } from '../../data_providers/openstreetmap/api'
import type { RidesFile } from '../../data_providers/ways'
import { findRides, listRides, sortRides } from './rideList'
import { keepRoutes } from './useRideSearch'

const row = (name: string, from: string, to: string, km: number) => ({ name, from, to, km, ascent: 100, descent: 100, way: [2600000, 1200000, 500, 510, 1000, 0, 510, 520] })
const FILE = {
  retrieved: '2026-12-30T10:00:00Z',
  rides: {
    'cycling.10.1': row('Zehner', 'Bern', 'Thun', 30),
    'cycling.2.2': { ...row('Rhein-Route', 'Chur', 'Zürich', 60), closed: [{ kind: 'closure', title: 'Bridge', duration: null }] },
    'cycling.2.1': row('Rhein-Route', 'Andermatt', 'Chur', 50),
    'mtb.2': row('Panorama Bike', 'Chur', 'Laax', 20),
    'skating.3': row('Rhein Skate', 'Sargans', 'Buchs', 25),
  },
} as unknown as RidesFile
const NOW = Date.parse('2026-12-30T12:00:00Z')
const all = listRides(FILE, ['cycling', 'mtb'], null, NOW)
const ids = (rides: { id: string }[]) => rides.map((r) => r.id)

it('lists the kinds asked by route number, a long route whole before its stages', () => {
  expect(ids(all)).toEqual(['cycling.2', 'cycling.2.1', 'cycling.2.2', 'cycling.10', 'cycling.10.1', 'mtb.2'])
  expect(all[0]).toMatchObject({ whole: 2, from_name: 'Andermatt', to_name: 'Zürich', closed: true })
})

it('finds by name, end or number, without accents', () => {
  expect(ids(findRides(all, 'rhein zurich'))).toEqual(['cycling.2', 'cycling.2.2'])
  expect(ids(findRides(all, 'laax'))).toEqual(['mtb.2'])
  expect(ids(findRides(all, '2'))).toEqual(['cycling.2', 'cycling.2.1', 'cycling.2.2', 'mtb.2'])
})

it("sorts by length, the whole routes last", () => {
  expect(ids(sortRides(all, 'km'))).toEqual(['mtb.2', 'cycling.10.1', 'cycling.2.1', 'cycling.2.2', 'cycling.2', 'cycling.10'])
})

it("doesn't tell closures of an old file", () => {
  expect(listRides(FILE, ['cycling'], null, NOW + 72 * 3600_000).some((r) => r.closed)).toBe(false)
})

it('keeps the lines of the routes asked, and the other sports whole', () => {
  const lines = (...routes: string[]) => ({ type: 'FeatureCollection', features: routes.map((r) => ({ properties: { routes: r } })) }) as unknown as SportCollection
  const kept = keepRoutes({ cycling: lines('1 Rhone\n12 Foo', '12 Foo', '2 Rhein'), mtb: lines('1 Alpine'), xcski: lines('') }, new Set(['cycling.1']))
  expect([kept.cycling, kept.mtb, kept.xcski].map((c) => c!.features.length)).toEqual([1, 0, 1])
})
