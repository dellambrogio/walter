// What every deck.gl layer drawn inside the map (MapboxOverlay, interleaved) needs.

/**
 * No polygon offset. deck.gl gives each layer one by default ([0, -100 × its index], against z-fighting) and leaves
 * it set on the WebGL context afterwards; MapLibre never sets it, so its 3D terrain then drew with it in the next
 * frames: tiles in front of or behind each other, as rectangles and stripes across the map (and cutting the fog).
 */
export const NO_POLYGON_OFFSET = (): [number, number] => [0, 0]
