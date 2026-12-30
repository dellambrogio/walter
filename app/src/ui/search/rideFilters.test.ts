import { expect, it } from 'vitest'
import { DEFAULT_RIDE_FILTERS, matchesRide, readRideParams, writeRideParams, type RideFilters } from './rideFilters'
import type { ListedRide } from './rideList'

const RIDE = { id: 'cycling.2.1', sport: 'cycling', km: 40, time_h: 3, ascent: 300, station_km: null, closed: true, grade: 'easy', paved: 0.95, single: 0, busy: 0.5 } as ListedRide
const NONE: ReadonlySet<string> = new Set()
const passes = (f: Partial<RideFilters>, r: Partial<ListedRide> = {}) => matchesRide({ ...DEFAULT_RIDE_FILTERS, ...f }, { ...RIDE, ...r }, new Set(['cycling.2.1']), NONE)

it('lets everything through by default, and filters by each', () => {
  expect(passes({})).toBe(true)
  expect(passes({ kinds: ['mtb'] })).toBe(false)
  expect(passes({ km: [0, 30] })).toBe(false)
  expect(passes({ km: [30, 80] }, { km: 200 })).toBe(true) // the top: and more
  expect(passes({ surface: 'paved' })).toBe(true)
  expect(passes({ surface: 'unpaved' })).toBe(false)
  expect(passes({ surface: 'single' }, { single: 0.2 })).toBe(true)
  expect(passes({ busy: 0 })).toBe(false)
  expect(passes({ busy: 1 })).toBe(true)
  expect(passes({ open: true })).toBe(false)
  expect(passes({ favourites: true })).toBe(true)
  expect(passes({ favourites: true }, { id: 'cycling.3' })).toBe(false)
  expect(matchesRide({ ...DEFAULT_RIDE_FILTERS, hideDone: true }, RIDE, NONE, new Set([RIDE.id]))).toBe(false)
})

it("doesn't match what isn't known", () => {
  expect(passes({ surface: 'paved' }, { paved: undefined })).toBe(false)
  expect(passes({ busy: 3 }, { busy: undefined })).toBe(false)
  expect(passes({ technique: ['easy'] })).toBe(false)
  expect(passes({ station: [0, 50] })).toBe(false)
})

it("leaves a whole route out of a day's filters only", () => {
  expect(passes({ time: [0, 4] }, { whole: 9 })).toBe(false)
  expect(passes({ fitness: ['easy'] }, { whole: 9 })).toBe(true)
})

it('goes into the link and back', () => {
  const params = new URLSearchParams()
  writeRideParams(DEFAULT_RIDE_FILTERS, params)
  expect(params.toString()).toBe('')
  const f: RideFilters = { ...DEFAULT_RIDE_FILTERS, kinds: ['mtb'], km: [20, 40], technique: ['easy', 'medium'], surface: 'single', busy: 0, open: true, hideDone: true }
  writeRideParams(f, params)
  expect(readRideParams(params)).toEqual(f)
  expect(readRideParams(new URLSearchParams('rk=x&rkm=9-1&rsurf=mud&rbusy=7'))).toEqual(DEFAULT_RIDE_FILTERS)
})
