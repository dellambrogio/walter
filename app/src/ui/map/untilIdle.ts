// A map's tiles coming in, in the activity indicator: from a change that sets it loading (its first view, another
// base map, 3D on) until it's next idle (all in and drawn), or it's removed first

import type * as maplibregl from 'maplibre-gl'
import { track } from '../shared/activity'

/** Shows `name` in the indicator until `map` is next idle, or removed */
export function trackUntilIdle(map: maplibregl.Map, name: string) {
  let done = () => {}
  track(name, new Promise<void>((resolve) => { done = resolve }))
  const finish = () => {
    map.off('idle', finish)
    map.off('remove', finish)
    done()
  }
  map.on('idle', finish)
  map.on('remove', finish)
  map.triggerRepaint() // a change that drew nothing new would leave the map idle without telling: one frame tells
}
