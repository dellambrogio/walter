import { expect, it } from 'vitest'
import { DEFAULT_FILTERS, matchesMyHike, matchesName } from './filters'

it('finds My Hikes by the starts of the words in their names, accents ignored', () => {
  expect(matchesName('burg', 'Bergrestaurant Bussalp → Burglauenen')).toBe(true)
  expect(matchesName('BUSS burg', 'Bergrestaurant Bussalp → Burglauenen')).toBe(true)
  expect(matchesName('zurich', 'Around Zürich')).toBe(true)
  expect(matchesName('lauenen', 'Bergrestaurant Bussalp → Burglauenen')).toBe(false) // inside a word
  expect(matchesName('burg eiger', 'Bergrestaurant Bussalp → Burglauenen')).toBe(false) // every word
  expect(matchesName('  ', 'Anything')).toBe(true) // nothing searched
})

it('lists My Hikes within the distance, time and ascent filters', () => {
  const hike = { name: 'Bellinzona round trip', km: 12.6, time_h: 4.5, ascent: 501 }
  expect(matchesMyHike(DEFAULT_FILTERS, hike)).toBe(true)
  expect(matchesMyHike({ ...DEFAULT_FILTERS, km: [0, 10] }, hike)).toBe(false)
  expect(matchesMyHike({ ...DEFAULT_FILTERS, text: 'bellinz' }, hike)).toBe(true)
  expect(matchesMyHike({ ...DEFAULT_FILTERS, text: 'eiger' }, hike)).toBe(false)
})
