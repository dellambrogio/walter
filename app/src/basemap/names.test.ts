import { expect, it } from 'vitest'
import { isTownNames, movableNames } from './names'

it('tells the towns\u2019 names from the minor ones, in the light and the winter map', () => {
  for (const id of ['place_town_village', 'place_city', 'winter/place_town_village']) expect(isTownNames(id), id).toBe(true)
  for (const id of ['place_other', 'winter/place_other', 'peaks_rank1', 'poi_rank2']) expect(isTownNames(id), id).toBe(false)
})

it('lets only the hamlets\u2019 names move aside', () => {
  expect(movableNames('place_other')).toEqual(movableNames('winter/place_other'))
  expect(movableNames('place_other')).toHaveProperty('text-variable-anchor')
  expect(movableNames('place_town_village')).toBeNull()
})
