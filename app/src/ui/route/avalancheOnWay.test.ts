import { expect, it } from 'vitest'
import type { BulletinFeature } from '../../data_providers/slf/api'
import { avalancheReason, covers, dangerOnWay, ratedOnWay } from './avalancheOnWay'

type Problems = BulletinFeature['properties']['avalancheProblems']
const DAY = '2026-12-29'
const bulletin = (mainValue: string, avalancheProblems: Problems, west = 8): BulletinFeature => ({
  geometry: { type: 'Polygon', coordinates: [[[west, 46], [west + 1, 46], [west + 1, 47], [west, 47], [west, 46]]] },
  properties: {
    regions: [{ regionID: 'CH-1', name: 'Testalps' }],
    validTime: { startTime: '2026-12-28T16:00:00Z', endTime: '2026-12-29T16:00:00Z' },
    dangerRatings: [{ mainValue }],
    avalancheProblems,
  },
})
const slab = (dangerRatingValue: string, lowerBound: string): Problems => [{ problemType: 'wind_slab', dangerRatingValue, elevation: { lowerBound }, customData: { CH: { subdivision: 'plus' } } }]
const LINE: [number, number][] = [[8.1, 46.5], [8.2, 46.5], [8.3, 46.5]]
const on = (f: BulletinFeature, top: number, day = DAY) => dangerOnWay([f], LINE, [600, top, 600], day)

it('warns from level 3, at the heights the danger is', () => {
  expect(on(bulletin('considerable', slab('considerable', '2200')), 2000)).toMatchObject({ level: 3, label: '3+', where: `above ${(2200).toLocaleString('de-CH')} m` })
  expect(on(bulletin('considerable', slab('considerable', '2200')), 1500)).toBeNull()
  expect(on(bulletin('moderate', slab('moderate', '1000')), 2000)).toBeNull()
  const wet: Problems = [{ problemType: 'wet_snow', dangerRatingValue: 'considerable', validTimePeriod: 'later', elevation: { upperBound: '2400' } }]
  expect(on(bulletin('considerable', wet), 900)).toMatchObject({ when: 'in the afternoon' })
})

it("takes the region's level without the problems' own, and at level 5", () => {
  expect(on(bulletin('high', undefined), 700)).toMatchObject({ level: 4 })
  expect(on(bulletin('very_high', slab('very_high', '2200')), 700)).toMatchObject({ level: 5 })
})

it('is for the regions on the way and the day of the bulletin only', () => {
  expect(on(bulletin('high', undefined, 9), 2000)).toBeNull()
  expect(on(bulletin('high', undefined), 2000, '2026-12-30')).toBeNull()
  expect(['2026-12-28', DAY, '2026-12-30'].map((d) => covers(bulletin('high', undefined), d))).toEqual([false, true, false])
})

it('advises against it from level 4', () => {
  const d = { level: 3 as const, label: '3', region: 'Testalps', where: 'above 2000 m', when: '', problems: [] }
  expect(avalancheReason(d)).toMatchObject({ bad: false, text: 'Avalanche danger 3 (considerable) in Testalps, above 2000 m' })
  expect(avalancheReason({ ...d, level: 4, label: '4-' })).toMatchObject({ bad: true, short: 'avalanche danger 4-' })
})

it('knows whether the bulletin rates the way that day', () => {
  expect(ratedOnWay([bulletin('low', undefined)], LINE, DAY)).toBe(true)
  expect(ratedOnWay([bulletin('low', undefined, 9)], LINE, DAY)).toBe(false)
  expect(ratedOnWay([bulletin('low', undefined)], LINE, '2026-12-30')).toBe(false)
  expect(ratedOnWay([bulletin('no_rating', undefined)], LINE, DAY)).toBe(false)
})
