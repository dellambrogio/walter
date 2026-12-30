// Switzerland's outline in the corner of a hike's picture, with a dot where the hike is

import { BORDER, onMinimap, SIZE } from '../panels/switzerland'
import type { Outing } from './outing'

export function MiniMap({ hike }: { hike: Outing }) {
  const [w, s, e, n] = hike.bbox
  const [x, y] = onMinimap([(w + e) / 2, (s + n) / 2])
  return (
    <svg className="hike-where" viewBox={`-8 -8 ${SIZE.width + 16} ${SIZE.height + 16}`}>
      <path d={BORDER} />
      <circle cx={x} cy={y} r="19" />
    </svg>
  )
}
