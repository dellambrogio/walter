import { expect, it } from 'vitest'
import type { BulletinFeature } from '../../data_providers/slf/api'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { WaysFile } from '../../data_providers/ways'
import { closedThatDay, hazardsOf } from './useDayTests'

const DAY = '2026-12-30'
const NOW = Date.parse('2026-12-29T09:00:00Z')
const stage = (id: string, level = 'regional') => ({ id, level }) as StageSummary
const high: BulletinFeature = {
  geometry: { type: 'Polygon', coordinates: [[[7, 46], [8, 46], [8, 47], [7, 47], [7, 46]]] },
  properties: {
    regions: [{ regionID: 'CH-1', name: 'Testalps' }],
    validTime: { startTime: '2026-12-29T16:00:00Z', endTime: '2026-12-30T16:00:00Z' },
    dangerRatings: [{ mainValue: 'high' }],
    avalancheProblems: [{ problemType: 'wind_slab', dangerRatingValue: 'high', elevation: { lowerBound: '2000' } }],
  },
}
const file: WaysFile = {
  retrieved: '2026-12-29T08:00:00Z',
  stages: {
    low: { way: [2_600_000, 1_200_000, 500, 600, 500, 0, 600, 700] },
    peak: { way: [2_600_000, 1_200_000, 500, 600, 500, 0, 600, 2400] },
    shut: { way: [], closed: [{ kind: 'closure', title: 'Gorge', duration: 'until further notice' }] },
  },
}

it('counts what is in force on the day, a closure before its detour', () => {
  const winter = '01.12.2026 – 30.04.2027'
  const closed = [{ kind: 'detour' as const, title: 'Gorge', duration: winter }, { kind: 'closure' as const, title: 'Gorge', duration: winter, detours: [winter] }]
  expect(closedThatDay(closed, DAY)).toMatchObject([{ closure: { kind: 'closure' }, detour: true }])
  expect(closedThatDay(closed, '2027-05-01')).toEqual([])
  expect(closedThatDay([closed[0]], DAY)).toMatchObject([{ closure: { kind: 'detour' }, detour: false }])
})

it('finds the closures and the avalanche danger at the heights of the way', () => {
  const hazards = hazardsOf(file, [high], DAY, NOW)
  expect(hazards(stage('low'))).toEqual([])
  expect(hazards(stage('peak'))).toMatchObject([{ bad: true, short: 'avalanche danger 4' }])
  expect(hazards(stage('shut'))).toMatchObject([{ bad: true, short: 'trail closed' }])
  expect(hazardsOf(file, [], DAY, NOW)(stage('shut', 'winter'))).toMatchObject([{ bad: false }])
  expect(hazards(stage('unknown'))).toEqual([])
})

it('leaves out closures asked too long ago', () => {
  expect(hazardsOf(file, [high], DAY, NOW + 3 * 86_400_000)(stage('shut'))).toEqual([])
})
