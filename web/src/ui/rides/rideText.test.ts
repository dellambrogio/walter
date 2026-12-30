import { expect, it } from 'vitest'
import { busiestText, rideHours, rideLabel, rideLegs, rideOf, ridePage, rideSurfaces, rideTraffic, ridden, stageNear } from './rideText'
import type { RideStage } from '../../data_providers/openstreetmap/api'

it('estimates the time from the length and the climb, rounded as an estimate', () => {
  expect(rideHours('cycling', { km: 350, ascent: 3500 })).toBe(29) // the Rhone-Route: whole hours
  expect(rideHours('cycling', { km: 38, ascent: 1000 })).toBe(4.5) // quarters
  expect(rideHours('skating', { km: 7, ascent: 0 })).toBe(0.5)
  expect(rideHours('mtb', { km: 20, ascent: 600 })).toBe(3)
  expect(rideHours('mtb', { km: 0, ascent: 0 })).toBeGreaterThan(0)
})

it("reads a route's id, and nothing else", () => {
  expect(rideOf('mtb.430')).toEqual({ kind: 'mtb', number: '430', route: 'mtb.430', stage: null })
  expect(rideOf('cycling.6.2')).toEqual({ kind: 'cycling', number: '6', route: 'cycling.6', stage: 2 })
  expect(rideOf('cycling.6.x')).toBeNull()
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
    { kind: 'paved', km: 7.5, share: '75 %' },
    { kind: 'unpaved', km: 2.5, share: '25 %' },
    { kind: 'transport', km: 5, share: null },
  ])
  expect(rideSurfaces({ surface: { paved: 350, unpaved: 0.2 } }).map((s) => s.share)).toEqual(['>99 %', '<1 %'])
})

it('finds the parts by lift along the profile', () => {
  expect(rideLegs({ ways: [['paved', 3], ['transport', 2], ['unpaved', 1]], profile: { step_m: 50, elevations: [] } })).toEqual([{ from_m: 150, to_m: 250 }])
})

it('tells how busy its roads are, from small to busy', () => {
  expect(rideTraffic({ km: { transport: 3, busy: 1, small: 9 }, runs: [] })).toEqual([
    { kind: 'small', km: 9, share: '90 %' },
    { kind: 'busy', km: 1, share: '10 %' },
    { kind: 'transport', km: 3, share: null },
  ])
  const plain = (text: string) => text.replace(/[’']/g, '')
  expect(plain(busiestText([25953, 120]))).toBe('about 26000 vehicles a day, 100 of them lorries')
  expect(plain(busiestText([2712, 17]))).toBe('about 2700 vehicles a day')
})

it('finds the stage at a spot, the first where two share the road', () => {
  const stage = (nr: number, line: [number, number][]) => ({ nr, line }) as RideStage
  const stages = [stage(1, [[9, 46.8], [9.4, 46.8]]), stage(2, [[9.4, 46.8], [9.4, 46.5]]), stage(5, [[9.4, 46.8], [9.4, 46.6], [9.1, 46.5]])]
  expect(stageNear(stages, [9.2, 46.801]).nr).toBe(1)
  expect(stageNear(stages, [9.401, 46.7]).nr).toBe(2)
  expect(stageNear(stages, [9.2, 46.53]).nr).toBe(5)
})

it('leaves out what is by train or lift, for the rider on the map', () => {
  const line: [number, number][] = [[8, 0], [8.1, 0], [8.2, 0]]
  expect(ridden({ line, ways: [['paved', 3], ['unpaved', 1]] })).toEqual([line])
  const cut = ridden({ line, ways: [['paved', 1], ['transport', 2], ['unpaved', 1]] })
  expect(cut.map((l) => l.map(([lon]) => Math.round(lon * 1000) / 1000))).toEqual([[8, 8.05], [8.15, 8.2]])
  expect(ridden({ line, ways: [['transport', 4]] })).toEqual([])
})
