// The region the map starts on: round the start station, wide enough for at least one of the listed hikes, rides or ski trails, whole

import type { BBox } from '../../data_providers/swisstopo/api'

type Place = { lon: number; lat: number }

/** Round the station, whatever there is */
export const regionBox = ({ lon, lat }: Place): BBox => [lon - 0.25, lat - 0.15, lon + 0.25, lat + 0.15]

const MARGIN = 0.02 // degrees round the one it's widened for

/** The region, as it is when one of the boxes is in it; else widened as little as it takes for one */
export function regionWithOne(origin: Place, boxes: BBox[]): BBox {
  const region = regionBox(origin)
  const size = ([w, s, e, n]: BBox) => (e - w) * (n - s)
  let best: BBox | null = null
  for (const [w, s, e, n] of boxes) {
    if (w >= region[0] && s >= region[1] && e <= region[2] && n <= region[3]) return region
    const wider: BBox = [Math.min(region[0], w - MARGIN), Math.min(region[1], s - MARGIN), Math.max(region[2], e + MARGIN), Math.max(region[3], n + MARGIN)]
    if (!best || size(wider) < size(best)) best = wider
  }
  return best ?? region
}
