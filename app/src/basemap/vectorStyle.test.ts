import { describe, expect, it } from 'vitest'
import type { StyleSpecification } from 'maplibre-gl'
import { prefixImages, vectorLayers } from './vectorStyle'

const BASE = { type: 'vector', url: 'https://vectortiles.geo.admin.ch/tiles/ch.swisstopo.base.vt/v1.0.0/tiles.json' } as const

describe('vector style', () => {
  it('points image names at its own sprite', () => {
    expect(prefixImages('mountain', 'winter')).toBe('winter:mountain')
    expect(prefixImages('', 'winter')).toBe('')
    expect(prefixImages(['match', ['get', 'class'], ['alpine_peak', 'peak'], 'mountain', 'hill', 'hill', ''], 'w')).toEqual(
      ['match', ['get', 'class'], ['alpine_peak', 'peak'], 'w:mountain', 'hill', 'w:hill', ''],
    )
    expect(prefixImages(['case', ['has', 'depth'], 'arrow_blue', 'dot'], 'w')).toEqual(['case', ['has', 'depth'], 'w:arrow_blue', 'w:dot'])
    expect(prefixImages(['match', ['get', 'a'], 'x', ['case', ['has', 'b'], 'y', ''], 'z'], 'w')).toEqual(
      ['match', ['get', 'a'], 'x', ['case', ['has', 'b'], 'w:y', ''], 'w:z'],
    )
    expect(prefixImages(['step', ['zoom'], 'small', 12, 'big'], 'w')).toEqual(['step', ['zoom'], 'w:small', 12, 'w:big'])
    expect(prefixImages(['get', 'icon'], 'w')).toEqual(['get', 'icon']) // unknown: as it is
  })

  it('gives its layers their own ids and images, and shares the tiles the map already has', () => {
    const style: StyleSpecification = {
      version: 8,
      sprite: 'https://example.ch/winter/sprite',
      sources: { base_v1: BASE, other: { type: 'vector', url: 'https://example.ch/other.json' } },
      layers: [
        { id: 'background', type: 'background', paint: { 'background-color': '#fff' } },
        { id: 'scree', type: 'fill', source: 'base_v1', 'source-layer': 'landcover', paint: { 'fill-pattern': ['match', ['get', 'weight'], 15, 'scree_1', ''] } },
        { id: 'peaks', type: 'symbol', source: 'other', 'source-layer': 'peaks', layout: { 'icon-image': 'mountain', 'text-field': ['get', 'name'] } },
      ],
    }
    const { sources, layers, sprite } = vectorLayers(style, 'winter', { base_v1: { ...BASE, attribution: 'x' } as never })
    expect(sprite).toBe('https://example.ch/winter/sprite')
    expect(Object.keys(sources)).toEqual(['winter/other']) // base_v1 is the same tiles: shared
    expect(layers.map((l) => l.id)).toEqual(['winter/background', 'winter/scree', 'winter/peaks'])
    expect(layers.map((l) => ('source' in l ? l.source : null))).toEqual([null, 'base_v1', 'winter/other'])
    expect((layers[1] as { paint: Record<string, unknown> }).paint['fill-pattern']).toEqual(['match', ['get', 'weight'], 15, 'winter:scree_1', ''])
    expect((layers[2] as { layout: Record<string, unknown> }).layout).toEqual({ 'icon-image': 'winter:mountain', 'text-field': ['get', 'name'] })
    expect(style.layers[2]).toMatchObject({ id: 'peaks', layout: { 'icon-image': 'mountain' } }) // the fetched style left as it was
  })

  it('takes the default sprite of several', () => {
    const style = { version: 8, sources: {}, layers: [], sprite: [{ id: 'other', url: 'a' }, { id: 'default', url: 'b' }] } as StyleSpecification
    expect(vectorLayers(style, 'w', {}).sprite).toBe('b')
  })
})
