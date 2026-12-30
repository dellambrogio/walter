import { describe, expect, it } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { loads } from '../shared/loading'
import { trackSources, trackUntilLoaded } from './mapLoading'

const tick = () => new Promise((r) => setTimeout(r))

/** A map with these sources (id → type), as much of one as the indicator asks */
function fakeMap(types: Record<string, string>) {
  const listeners = new Map<string, Set<(e: object) => void>>()
  const loaded = new Set<string>()
  const map = {
    style: {},
    on: (type: string, f: (e: object) => void) => void listeners.set(type, (listeners.get(type) ?? new Set()).add(f)),
    off: (type: string, f: (e: object) => void) => void listeners.get(type)?.delete(f),
    getLayersOrder: () => Object.keys(types),
    getLayer: (id: string) => ({ source: id }),
    getSource: (id: string) => (id in types ? { type: types[id] } : undefined),
    getTerrain: () => null,
    isSourceLoaded: (id: string) => loaded.has(id),
    isMoving: () => false,
    triggerRepaint: () => {},
  }
  const fire = async (type: string, e: object = {}) => {
    for (const f of [...(listeners.get(type) ?? [])]) f(e)
    await tick()
  }
  return { map: map as unknown as maplibregl.Map, loaded, fire }
}

describe('trackUntilLoaded', () => {
  it("ends with the view's tiles, though the vehicles keep the map from ever being idle", async () => {
    const { map, loaded, fire } = fakeMap({ base: 'raster', vehicles: 'geojson' })
    trackUntilLoaded(map, 'Map')
    await fire('render')
    expect(loads()).toEqual(['Map'])
    loaded.add('base')
    await fire('render')
    expect(loads()).toEqual([])
  })
})

describe('trackSources', () => {
  it('shows a source once while it waits for tiles, each time it does', async () => {
    const { map, loaded, fire } = fakeMap({ stages: 'vector', base: 'raster' })
    trackSources(map, { stages: 'Hikes' })
    await fire('sourcedataloading', { sourceId: 'base' })
    expect(loads()).toEqual([])
    for (let i = 0; i < 2; i++) {
      loaded.clear()
      await fire('sourcedataloading', { sourceId: 'stages' })
      await fire('sourcedataloading', { sourceId: 'stages' })
      await fire('render')
      expect(loads()).toEqual(['Hikes'])
      loaded.add('stages')
      await fire('error') // the last tile failed: no frame need follow
      expect(loads()).toEqual([])
    }
  })

  it('leaves nothing turning when the map goes', async () => {
    const { map, fire } = fakeMap({ stages: 'vector' })
    trackSources(map, { stages: 'Hikes' })
    await fire('sourcedataloading', { sourceId: 'stages' })
    await fire('remove')
    expect(loads()).toEqual([])
  })
})
