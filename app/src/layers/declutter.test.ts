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
  expect(overlaps(true)).toMatchObject({ huts: false, stops: false })
})

test('the webcams never give way: their zoom levels keep them apart', () => {
  expect(overlaps(true)).not.toHaveProperty('webcams')
})
