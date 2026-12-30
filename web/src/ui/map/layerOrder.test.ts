import type * as maplibregl from 'maplibre-gl'
import { describe, expect, it } from 'vitest'
import { BASE_MAPS } from '../../basemap/basemaps'
import { OVERLAYS } from '../../layers/overlays'
import { PLACES } from '../../layers/places'
import { addLayer, LABELS, LAYER_ORDER, TOWN_NAMES } from './layerOrder'

/** Just enough of a MapLibre map: a style of layers, added and moved before others */
function fakeMap(style: { id: string; type: string }[]) {
  const layers = [...style]
  const insert = (layer: { id: string; type: string }, before?: string) => {
    const at = before ? layers.findIndex((l) => l.id === before) : layers.length
    layers.splice(at < 0 ? layers.length : at, 0, layer)
  }
  const map = {
    getLayersOrder: () => layers.map((l) => l.id),
    getLayer: (id: string) => layers.find((l) => l.id === id),
    addLayer: (layer: { id: string; type: string }, before?: string) => insert(layer, before),
    moveLayer: (id: string, before?: string) => {
      const [layer] = layers.splice(layers.findIndex((l) => l.id === id), 1)
      insert(layer, before)
    },
  }
  return { map: map as unknown as maplibregl.Map, ids: () => layers.map((l) => l.id) }
}
const baseMap = () => fakeMap([{ id: 'background', type: 'background' }, { id: 'roads', type: 'line' }, { id: 'peaks', type: 'symbol' }, { id: 'place_town_village', type: 'symbol' }])
const line = (id: string) => ({ id, type: 'line', source: 's' }) as maplibregl.AddLayerObject

describe('layer order', () => {
  it('lists every raster base map, overlay and place', () => {
    const ids = [
      ...BASE_MAPS.filter((b) => b.tiles).map((b) => `base-${b.id}`),
      ...OVERLAYS.filter((o) => o.tiles).map((o) => `overlay-${o.id}`),
      ...PLACES.map((p) => `place-${p.id}`),
    ]
    expect(ids.filter((id) => !(LAYER_ORDER as readonly string[]).includes(id))).toEqual([])
  })

  it('puts My Hikes above the stages, under the labels, and the drawn hike above the towns’ names', () => {
    const at = (id: string) => (LAYER_ORDER as readonly string[]).indexOf(id)
    expect(at('my-hikes-casing')).toBeGreaterThan(at('stages-hit'))
    expect(at(LABELS)).toBeGreaterThan(at('my-hikes-hit'))
    expect(at('draft')).toBeGreaterThan(at(TOWN_NAMES))
  })

  it('puts the 3D buildings over the areas and canton borders, under the trails and the labels', () => {
    const at = (id: string) => (LAYER_ORDER as readonly string[]).indexOf(id)
    expect(at('buildings-3d')).toBeGreaterThan(at('overlay-cantons'))
    expect(at('buildings-3d')).toBeLessThan(at('trails-casing'))
    expect(at('buildings-3d')).toBeLessThan(at(LABELS))
  })

  it('puts points over lines and minor names, the towns’ names over them, and what moves over the flat symbols', () => {
    const at = (id: string) => (LAYER_ORDER as readonly string[]).indexOf(id)
    for (const point of ['stops', 'webcams', 'huts', 'place-viewpoints', 'lift-stations', 'trip-change'])
      for (const line of ['stages', 'selected', 'my-hikes', 'trip', 'lifts']) expect(at(point)).toBeGreaterThan(at(line))
    for (const point of ['lift-stations', 'stops', 'place-hotels', 'route-numbers', 'favourite-numbers']) {
      expect(at(point)).toBeGreaterThan(at(LABELS))
      expect(at(point)).toBeLessThan(at(TOWN_NAMES))
    }
    expect(at('trip-vehicles')).toBeGreaterThan(at('weather'))
    expect(at('trip-vehicles')).toBeGreaterThan(at('snow'))
  })

  it('puts the more important signs over the others, which give way to them, and the open one over all', () => {
    const at = (id: string) => (LAYER_ORDER as readonly string[]).indexOf(id)
    const signs = ['place-toilets', 'place-hotels', 'stops', 'webcams', 'place-viewpoints', 'stops-major', 'huts', 'open-sign'].map(at)
    expect(signs).toEqual([...signs].sort((a, b) => a - b))
  })

  it('places each layer by the list, whatever order they are added in', () => {
    const { map, ids } = baseMap()
    for (const id of ['draft', 'my-hikes', 'stages', 'trip', 'weather', 'stops', 'lifts']) addLayer(map, line(id))
    expect(ids()).toEqual(['background', 'roads', 'lifts', 'stages', 'my-hikes', 'trip', 'peaks', 'stops', 'place_town_village', 'draft', 'weather'])
  })

  it('refuses a layer that is not in the list', () => {
    expect(() => addLayer(baseMap().map, line('mystery'))).toThrow('Layer mystery is not in LAYER_ORDER')
  })
})
