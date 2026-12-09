// What every deck.gl layer drawn inside the map (MapboxOverlay, interleaved) needs.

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
