import { expect, it, vi } from 'vitest'
import type { TrailRow } from '../../data_providers/openstreetmap/api'
import { wayPoints } from '../../data_providers/ways'
import type { DayFit } from '../search/bestForDay'

vi.mock('maplibre-gl', () => ({ addProtocol: () => {} }))
const { activityWord, rideOuting, sportFit, suggestWords, trailOuting, trailWay, weatherLineOf } = await import('./outing')

const row = { name: 'Rhone-Route', from: 'Sierre', to: 'Martigny', km: 44, ascent: 90, descent: 150, way: [2_600_000, 1_120_000, 520, 530, -10_000, 0, 470, 700] }
const trail = { id: 'r1', kind: 'ski', name: 'Loipe', shape: 'loop', km: 12, time_h: 1.5, low_m: 1000, top_m: 1100, difficulty: 'easy', lit: false, oneway: false, bbox: [7, 46, 7.1, 46.1], point: [7, 46], samples: [[7, 46], [7.1, 46.1]] } as TrailRow
const fit = (more: Partial<DayFit> = {}): DayFit => ({ warning: 0, score: 50, sky: 'Sunny', why: '', unchecked: false, ...more })

it("a ride is told as a hike, by its stage and at a rider's pace", () => {
  const ride = rideOuting('cycling.1.4', row, { lon: 7.44, lat: 46.23 })!
  expect(ride).toMatchObject({ sport: 'cycling', route_name: 'Rhone-Route', what: 'Cycling route, stage 4', top_m: 700 })
  expect(ride.time_h).toBeCloseTo(2.92)
  expect(ride.station_km).toBeLessThan(2)
  expect(ride.bbox[0]).toBeLessThan(ride.bbox[2])
  expect(rideOuting('mtb.7', row, null)).toMatchObject({ what: 'Mountain bike route', station_km: null })
  expect(rideOuting('hiking.7', row, null)).toBeNull()
})

it('a ski trail has its way from its sample points, a sledge run from its start', () => {
  expect(wayPoints(trailWay(trail)!).map((p) => [p.low, p.top])).toEqual([[1000, 1100], [1000, 1100]])
  expect(wayPoints(trailWay({ ...trail, samples: undefined })!)).toHaveLength(1)
  expect(trailWay({ ...trail, top_m: undefined })).toBeNull()
})

it('the forecast goes by the lowest and highest point', () => {
  const heights = weatherLineOf(row).map((p) => p[2])
  expect([Math.min(...heights), Math.max(...heights)]).toEqual([470, 700])
})

it('a ski trail needs snow, a ride has a route closed', () => {
  const ski = trailOuting({ ...trail, station_km: null })
  expect(sportFit(ski, fit(), 3).warning).toBe(1)
  expect(sportFit(ski, fit({ warning: 2 }), 3).warning).toBe(2)
  expect(sportFit(ski, fit(), 40).warning).toBe(0)
  expect(sportFit({ ...ski, gust: 81 }, fit(), 40)).toMatchObject({ warning: 1, why: 'gusts 81 km/h' })
  expect(sportFit(ski, fit(), undefined).warning).toBe(0) // not known
  expect(sportFit(rideOuting('cycling.1.4', row, null)!, fit({ why: 'trail closed' }), 0)).toMatchObject({ warning: 0, why: 'route closed' })
})

it('is named after what the activity has', () => {
  expect(suggestWords('rides').many).toBe('rides')
  expect(suggestWords('trails', ['ski']).many).toBe('ski trails')
  expect(suggestWords('trails', ['sledge']).many).toBe('sledge runs')
  expect(activityWord([rideOuting('cycling.1.4', row, null)!])).toBe('riding')
  expect(activityWord([trailOuting({ ...trail, station_km: null })])).toBe('cross-country skiing')
})
