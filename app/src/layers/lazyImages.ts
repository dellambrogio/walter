// The icons the layers draw themselves (canvas), drawn the first time the map asks for one (a layer that's shown
// needs it), not all at startup, where they took ~2 s of the first load. A layer names each of its
// icons with provideImage when it's added; what's never shown is never drawn.

import type * as maplibregl from 'maplibre-gl'

type Image = Parameters<maplibregl.Map['addImage']>[1]
type Options = Parameters<maplibregl.Map['addImage']>[2]
type Provided = { draw: () => Image; options: Options }

const provided = new WeakMap<maplibregl.Map, Map<string, Provided>>()

/** Names an icon of `map`'s, drawn (draw()) and added with `options` when a layer first needs it */
export function provideImage(map: maplibregl.Map, id: string, draw: () => Image, options?: Options) {
  let own = provided.get(map)
  if (!own) {
    own = new Map()
    provided.set(map, own)
    // Not on styleimagemissing: it comes too late for the tile that asked, which stayed without its icons
    map.setMissingStyleImageResolver((id) => void drawImage(map, id))
  }
  own.set(id, { draw, options })
}

/** Draws and adds one of `map`'s provided icons now, if it isn't there yet; false if `map` has no such icon */
export function drawImage(map: maplibregl.Map, id: string): boolean {
  if (map.hasImage(id)) return true
  const icon = provided.get(map)?.get(id)
  if (!icon) return false
  map.addImage(id, icon.draw(), icon.options)
  return true
}
