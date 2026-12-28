import type * as maplibregl from 'maplibre-gl'
import { expect, test } from 'vitest'
import { declutter } from './declutter'

function overlaps(tilted: boolean) {
  const set: Record<string, unknown> = {}
  const map = { getLayer: () => ({}), setLayoutProperty: (id: string, _: string, value: unknown) => (set[id] = value) }
  declutter(map as unknown as maplibregl.Map, tilted)
  return set
}

test('flat, every kind of sign gives way until close up, where they all show', () => {
  const fromZoom16 = ['step', ['zoom'], false, 16, true]
  const flat = overlaps(false)
  for (const id of ['huts', 'stops', 'stops-major', 'webcams', 'place-viewpoints', 'place-hotels', 'carsharing', 'centres']) expect(flat[id], id).toEqual(fromZoom16)
})

test('in 3D the signs give way at every zoom, but not the webcams and the viewpoints', () => {
  expect(overlaps(true)).toMatchObject({ huts: false, 'place-toilets': false, webcams: true, 'place-viewpoints': true })
})

test('in 3D the stops give way only from afar: close up they all show', () => {
  const fromZoom12 = ['step', ['zoom'], false, 12, true]
  expect(overlaps(true)).toMatchObject({ stops: fromZoom12, 'stops-major': fromZoom12 })
})
