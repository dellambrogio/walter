import type * as maplibregl from 'maplibre-gl'
import { expect, test } from 'vitest'
import { atZoom, byZoom, outside, shortSkirts } from './mapEdge'

test('the terrain’s walls are never deep, and stay as they are where they are short', () => {
  const terrain = { getSkirtLength: (zoom: number) => 40_075_000 / 2 ** zoom / 5 }
  shortSkirts({ terrain } as unknown as maplibregl.Map)
  expect(terrain.getSkirtLength(5.4)).toBe(1500)
  expect(terrain.getSkirtLength(14)).toBeCloseTo(489, 0)
  shortSkirts({ terrain: null } as unknown as maplibregl.Map) // flat: nothing to do
})

test('outside an image base map there is a closed hole round Switzerland; a vector one has no edge', () => {
  const hole = outside('aerial')!.coordinates[1]
  expect(hole[0]).toEqual(hole.at(-1))
  const lons = hole.map(([lon]) => lon)
  const lats = hole.map(([, lat]) => lat)
  expect(Math.min(...lons)).toBeLessThan(5.9)
  expect(Math.max(...lons)).toBeGreaterThan(10.5)
  expect(Math.max(...lats)).toBeGreaterThan(48.7)
  expect(outside('light')).toBeNull()
})

test('zoomed out the sky is the page’s colour, closer in its own', () => {
  expect(byZoom('#0d0d0d', '#d8e1ea')).toEqual(['interpolate', ['linear'], ['zoom'], 7.5, '#0d0d0d', 9, '#d8e1ea'])
  expect(atZoom('#0d0d0d', '#d8e1ea', 5.4)).toBe('#0d0d0d')
  expect(atZoom('#000000', '#808080', 8.25)).toBe('#404040')
  expect(atZoom('#0d0d0d', '#d8e1ea', 12)).toBe('#d8e1ea')
})
