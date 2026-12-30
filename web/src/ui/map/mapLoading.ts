// The map's own downloads in the loading indicator: a change's tiles until they're in (its first view, another base
// map, 3D on), and the tiles of our layers (the hikes, the overlays) whenever some are asked for, also as the map moves

import type * as maplibregl from 'maplibre-gl'
import { track } from '../shared/loading'
import { alive } from '../../layers/common'

/** Puts `name` in the indicator; returns what takes it out */
function begin(name: string): () => void {
  let done = () => {}
  void track(name, new Promise<void>((resolve) => { done = resolve }))
  return done
}

/** Whether the tiles in view are all in, of every source but our own data's (GeoJSON): the vehicles' (trip.ts) is set
 *  anew many times a second, so with Animate map on the map is never idle */
function tilesIn(map: maplibregl.Map): boolean {
  if (!alive(map)) return false
  const sources = new Set(map.getLayersOrder().map((id) => map.getLayer(id)?.source))
  sources.add(map.getTerrain()?.source)
  sources.delete(undefined)
  return sources.size > 0 && [...sources].every((id) => {
    const type = map.getSource(id!)?.type
    return !type || type === 'geojson' || type === 'image' || map.isSourceLoaded(id!)
  })
}

/** Calls `then` once, when `map` has its view's tiles (or is idle, or removed); returns what stops waiting */
export function whenDrawn(map: maplibregl.Map, then: () => void): () => void {
  const stop = () => {
    map.off('idle', finish)
    map.off('remove', finish)
    map.off('render', check)
  }
  const finish = () => {
    stop()
    then()
  }
  const check = () => {
    if (!map.isMoving() && tilesIn(map)) finish()
  }
  map.on('idle', finish)
  map.on('remove', finish)
  map.on('render', check)
  map.triggerRepaint() // a change that drew nothing new would leave the map idle without telling: one frame tells
  return stop
}

/** Shows `name` in the indicator until `map` has its view's tiles (or is idle, or removed) */
export function trackUntilLoaded(map: maplibregl.Map, name: string) {
  whenDrawn(map, begin(name))
}

/** From now on, each of these sources (id → its name in the indicator) shows there while it waits for tiles */
export function trackSources(map: maplibregl.Map, names: Record<string, string>) {
  const waiting = new Map<string, () => void>()
  const check = () => {
    for (const [id, done] of waiting) {
      if (alive(map) && map.getSource(id) && !map.isSourceLoaded(id)) continue
      waiting.delete(id)
      done()
    }
  }
  map.on('sourcedataloading', ({ sourceId }) => {
    if (sourceId in names && !waiting.has(sourceId)) waiting.set(sourceId, begin(names[sourceId]))
  })
  // a tile that's in, or a layer switched off, draws a frame; one that failed or was dropped may not
  for (const event of ['render', 'error', 'sourcedataabort'] as const) map.on(event, check)
  map.on('remove', () => {
    for (const done of waiting.values()) done()
    waiting.clear()
  })
}
