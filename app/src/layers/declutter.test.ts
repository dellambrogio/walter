import type * as maplibregl from 'maplibre-gl'
import { expect, test } from 'vitest'
import { declutter } from './declutter'

function overlaps(tilted: boolean) {
  const set: Record<string, unknown> = {}
  const map = { getLayer: () => ({}), setLayoutProperty: (id: string, _: string, value: unknown) => (set[id] = value) }
  declutter(map as unknown as maplibregl.Map, tilted)
  return set
}

test('flat, every point symbol shows; in 3D the colliding ones give way', () => {
  expect(overlaps(false)).toMatchObject({ huts: true, stops: true })
  expect(overlaps(true)).toMatchObject({ huts: false, 'place-toilets': false })
})

test('the webcams and the viewpoints never give way: their zoom levels keep them apart', () => {
  expect(overlaps(true)).not.toHaveProperty('webcams')
  expect(overlaps(true)).not.toHaveProperty('place-viewpoints')
})

test('in 3D the stops give way only from afar: close up the base map\'s own stop labels hid them', () => {
  const fromZoom12 = ['step', ['zoom'], false, 12, true]
  expect(overlaps(true)).toMatchObject({ stops: fromZoom12, 'stops-major': fromZoom12 })
  expect(overlaps(false)).toMatchObject({ stops: true, 'stops-major': true })
})
