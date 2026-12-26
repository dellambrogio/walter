import { expect, it } from 'vitest'
import type { Place } from '../../data_providers/geoadmin/api'
import { awayText, kmFrom } from './near'

const place: Place = { id: 'a', name: 'Grindelwald', kind: 'Village', where: 'BE', center: [8.03, 46.62], bbox: null }

it('measures to the nearer end of a hike', () => {
  expect(kmFrom(place, [[7.4, 46.9], [8.03, 46.62]])).toBeCloseTo(0)
  expect(kmFrom(place, [[8.03, 46.72], [8.03, 47.62]])).toBeCloseTo(11.1, 1)
})
it('says how far', () => {
  expect(awayText(0.3, place)).toBe('< 1 km from Grindelwald')
  expect(awayText(11.1, place)).toBe('11 km from Grindelwald')
})
