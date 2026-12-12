import type * as maplibregl from 'maplibre-gl'

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

/**
 * Resolves once the map has drawn what was just asked of it: two frames for React to commit and the map to start on
 * it, then once the map has its style, sources and tiles and isn't moving, and `busy` (data still being fetched
 * for the map, such as the wind's grid) is false. At most `maxMs`, so a source that never comes doesn't hold it.
 */
export async function whenRendered(map: maplibregl.Map | null, busy: () => boolean = () => false, maxMs = 4000): Promise<void> {
  const until = performance.now() + maxMs
  await frame()
  await frame()
  while (performance.now() < until) {
    if (!busy() && (!map || (map.loaded() && map.areTilesLoaded() && !map.isMoving()))) return
    await frame()
  }
}
