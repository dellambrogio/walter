import { createExpression, type FilterSpecification } from '@maplibre/maplibre-gl-style-spec'
import { expect, test } from 'vitest'
import type { PlacePick, PlaceProperties } from '../data_providers/openstreetmap/api'
import { shownFrom } from './places'

function shows(filter: FilterSpecification, zoom: number, properties: PlaceProperties) {
  const made = createExpression(filter, 'filter')
  if (made.result === 'error') throw new Error(made.value.map((e) => e.message).join())
  return made.value.evaluate({ zoom }, { type: 'Point', properties })
}
const pick = (kind: PlacePick['kind'], rank?: number): PlacePick => ({ kind, place: { rank }, lon: 8, lat: 47 })

test('a viewpoint shows from its own zoom in', () => {
  const at = (zoom: number) => shows(shownFrom(null), zoom, { level: 9, rank: 5 })
  expect([8, 9, 12].map(at)).toEqual([false, true, true])
})

test('without levels, from a bundle before them, all show from zoom 10', () => {
  expect([9, 10].map((zoom) => shows(shownFrom(null), zoom, {}))).toEqual([false, true])
})

test('the viewpoint open in the panel shows at every zoom, and only it', () => {
  const filter = shownFrom(pick('viewpoints', 5))
  expect(shows(filter, 6, { level: 12, rank: 5 })).toBe(true)
  expect(shows(filter, 6, { level: 12, rank: 6 })).toBe(false)
  expect(shownFrom(pick('water', 5))).toEqual(shownFrom(null))
  expect(shownFrom(pick('viewpoints'))).toEqual(shownFrom(null))
})
