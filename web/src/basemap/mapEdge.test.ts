import type * as maplibregl from 'maplibre-gl'
import { expect, test } from 'vitest'
import { LAYER_ORDER } from '../ui/map/layerOrder'
import { SWISS_BOUNDS } from './basemaps'
import { atZoom, byZoom, outside, shortSkirts } from './mapEdge'

test('the terrain’s walls are never deep, and stay as they are where they are short', () => {
  const terrain = { getSkirtLength: (zoom: number) => 40_075_000 / 2 ** zoom / 5 }
  shortSkirts({ terrain } as unknown as maplibregl.Map)
  expect(terrain.getSkirtLength(5.4)).toBe(1500)
  expect(terrain.getSkirtLength(14)).toBeCloseTo(489, 0)
  shortSkirts({ terrain: null } as unknown as maplibregl.Map) // flat: nothing to do
})

test('an image base map is cut at the bounds of what is drawn over it; a vector one only while the relief is shaded', () => {
  const [w, s, e, n] = SWISS_BOUNDS
  for (const base of ['aerial', 'color', 'color-winter']) expect(outside(base, false)!.coordinates[1]).toEqual([[w, s], [w, n], [e, n], [e, s], [w, s]])
  for (const base of ['light', 'winter']) {
    expect(outside(base, false)).toBeNull()
    expect(outside(base, true)).toEqual(outside('aerial', true))
  }
})

test('the cover goes over the shading, the shadows and the washes, under the trails', () => {
  const at = (id: (typeof LAYER_ORDER)[number]) => LAYER_ORDER.indexOf(id)
  for (const id of ['base-aerial', 'sun-shade', 'sun-cast', 'sun-spots', 'snow-raster', 'overlay-fog'] as const) expect(at('base-edge')).toBeGreaterThan(at(id))
  expect(at('base-edge')).toBeLessThan(at('trails-casing'))
})

test('zoomed out the sky is the page’s colour, closer in its own', () => {
  expect(byZoom('#0d0d0d', '#d8e1ea')).toEqual(['interpolate', ['linear'], ['zoom'], 7.5, '#0d0d0d', 9, '#d8e1ea'])
  expect(atZoom('#0d0d0d', '#d8e1ea', 5.4)).toBe('#0d0d0d')
  expect(atZoom('#000000', '#808080', 8.25)).toBe('#404040')
  expect(atZoom('#0d0d0d', '#d8e1ea', 12)).toBe('#d8e1ea')
})
