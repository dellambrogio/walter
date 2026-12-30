import { expect, it } from 'vitest'
import { rideHours, rideLabel, rideLegs, rideOf, ridePage, rideSurfaces } from './rideText'

it('estimates the time from the length and the climb, rounded as an estimate', () => {
  expect(rideHours('cycling', { km: 350, ascent: 3500 })).toBe(29) // the Rhone-Route: whole hours
  expect(rideHours('cycling', { km: 38, ascent: 1000 })).toBe(4.5) // quarters
  expect(rideHours('skating', { km: 7, ascent: 0 })).toBe(0.5)
  expect(rideHours('mtb', { km: 20, ascent: 600 })).toBe(3)
  expect(rideHours('mtb', { km: 0, ascent: 0 })).toBeGreaterThan(0)
})

it("reads a route's id, and nothing else", () => {
  expect(rideOf('mtb.430')).toEqual({ kind: 'mtb', number: '430' })
  expect(rideOf('hiking.1')).toBeNull()
  expect(rideOf('cycling.')).toBeNull()
  expect(rideOf(null)).toBeNull()
})

it('names the route and its page', () => {
  expect(rideLabel('mtb')).toBe('Mountain bike route')
  expect(ridePage('mtb', '1')).toBe('https://schweizmobil.ch/en/mountainbiking-in-switzerland/route-1')
})

it("shares the surfaces out over what's ridden, not the cable car", () => {
  expect(rideSurfaces({ surface: { transport: 5, unpaved: 2.5, paved: 7.5 } })).toEqual([
    { way: 'paved', km: 7.5, share: '75 %' },
    { way: 'unpaved', km: 2.5, share: '25 %' },
    { way: 'transport', km: 5, share: null },
  ])
  expect(rideSurfaces({ surface: { paved: 350, unpaved: 0.2 } }).map((s) => s.share)).toEqual(['>99 %', '<1 %'])
})

it('finds the parts by lift along the profile', () => {
  expect(rideLegs({ ways: [['paved', 3], ['transport', 2], ['unpaved', 1]], profile: { step_m: 50, elevations: [] } })).toEqual([{ from_m: 150, to_m: 250 }])
})
