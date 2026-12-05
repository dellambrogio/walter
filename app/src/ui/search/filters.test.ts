import { expect, it } from 'vitest'
import { DEFAULT_FILTERS, matches, matchesMyHike, matchesName, readParams, toExpression, writeParams } from './filters'
import type { StageSummary } from '../../data_providers/swissmobility/api'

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

it('shows only the favourites when asked, on the list, the map and in the link', () => {
  const stage = { id: '38.16', route_nr: '38', route_name: 'ViaBerna', from_name: 'Grindelwald', to_name: 'Rosenlaui', level: 'regional', km: 13, time_h: 3.3, ascent: 160, fitness: 'easy', technique: 'easy', station_km: null, travel_h: null, day_h: null } as unknown as StageSummary
  const favourites = new Set(['38.16'])
  const on = { ...DEFAULT_FILTERS, favourites: true }
  expect(matches(DEFAULT_FILTERS, stage, null)).toBe(true)
  expect(matches(on, stage, null)).toBe(false) // no favourites
  expect(matches(on, stage, null, favourites)).toBe(true)
  expect(matches(on, { ...stage, id: '1.02' }, null, favourites)).toBe(false)
  expect(JSON.stringify(toExpression(on, null, null, favourites))).toContain('["in",["get","id"],["literal",["38.16"]]]')
  expect(JSON.stringify(toExpression(DEFAULT_FILTERS, null, null, favourites))).not.toContain('38.16')
  // My Hikes have no star: none while only the favourites show
  expect(matchesMyHike(on, { name: 'Mine', km: 5, time_h: 2, ascent: 100 })).toBe(false)
  const params = new URLSearchParams()
  writeParams(on, params)
  expect(params.toString()).toBe('fav=1')
  expect(readParams(params).favourites).toBe(true)
  expect(readParams(new URLSearchParams()).favourites).toBe(false)
})
