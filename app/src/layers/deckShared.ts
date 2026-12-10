// What every deck.gl layer drawn inside the map (MapboxOverlay, interleaved) needs:
// one shared MapboxOverlay per map (deck.gl keeps a single map.__deck instance per WebGL context, so separate
// overlays would overwrite or finalize each other), with NO_POLYGON_OFFSET and the map.transform shim.

import type { Layer } from '@deck.gl/core'
import { MapboxOverlay } from '@deck.gl/mapbox'
import type * as maplibregl from 'maplibre-gl'

/**
 * No polygon offset. deck.gl gives each layer one by default ([0, -100 × its index], against z-fighting) and leaves
 * it set on the WebGL context afterwards; MapLibre never sets it, so its 3D terrain then drew with it in the next
 * frames: tiles in front of or behind each other, as rectangles and stripes across the map (and cutting the fog).
 */
export const NO_POLYGON_OFFSET = (): [number, number] => [0, 0]

/**
 * What deck.gl reads of `map.transform`, which MapLibre 6 no longer has (it was internal): the map's height in CSS
 * pixels (to scale the near and far planes MapLibre hands its layers, which are in pixels) and, with 3D terrain, the
 * ground's height at the centre. deck.gl (9.4 at least) still reads them on every frame, and would throw without
 * them. Called before adding an overlay; does nothing once the map has them (or if MapLibre brings them back).
 */
export function giveDeckTheTransform(map: maplibregl.Map) {
  if ('transform' in map) return
  Object.defineProperty(map, 'transform', {
    value: {
      get height() {
        return map.getCanvas().clientHeight
      },
      get elevation() {
        return map.getCenterElevation()
      },
    },
  })
}

type DeckHost = {
  overlay: MapboxOverlay | null
  slots: Map<string, Layer[]>
}

const hosts = new WeakMap<maplibregl.Map, DeckHost>()

// Draw order of the interleaved deck.gl slots (bottom to top)
const SLOT_ORDER = ['fog', 'lifts', 'vehicles']

/** Sets the deck.gl layers for one named slot on `map` (empty array clears it), sharing a single MapboxOverlay */
export function setDeckLayers(map: maplibregl.Map, slot: string, layers: Layer[]) {
  let host = hosts.get(map)
  if (!host) {
    host = { overlay: null, slots: new Map() }
    hosts.set(map, host)
    map.on('remove', () => {
      host!.overlay = null
      host!.slots.clear()
      hosts.delete(map)
    })
  }
  if (layers.length) host.slots.set(slot, layers)
  else host.slots.delete(slot)

  const combined: Layer[] = []
  for (const key of SLOT_ORDER) {
    const list = host.slots.get(key)
    if (list) combined.push(...list)
  }
  for (const [key, list] of host.slots) {
    if (!SLOT_ORDER.includes(key)) combined.push(...list)
  }

  if (!combined.length) {
    if (host.overlay && map.getStyle()) {
      map.removeControl(host.overlay)
      map.triggerRepaint()
    }
    host.overlay = null
    return
  }

  if (!host.overlay) {
    giveDeckTheTransform(map)
    host.overlay = new MapboxOverlay({
      interleaved: true,
      // Interleaved, deck.gl shares the map's canvas and would set its cursor to a hand on every move: keep the
      // map's own (the layers' pointer, the (+) while drawing a hike)
      getCursor: () => map.getCanvas().style.cursor,
      layers: combined,
    })
    map.addControl(host.overlay)
  } else {
    host.overlay.setProps({ layers: combined })
  }
}
