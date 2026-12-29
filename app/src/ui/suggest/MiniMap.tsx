// Switzerland's outline in the corner of a hike's picture, with a dot where the hike is

import type { StageSummary } from '../../data_providers/swissmobility/api'
import { BORDER, onMinimap, SIZE } from '../panels/switzerland'

export function MiniMap({ hike }: { hike: StageSummary }) {
  const [w, s, e, n] = hike.bbox
  const [x, y] = onMinimap([(w + e) / 2, (s + n) / 2])
  return (
    <svg className="hike-where" viewBox={`-8 -8 ${SIZE.width + 16} ${SIZE.height + 16}`}>
      <path d={BORDER} />
      <circle cx={x} cy={y} r="19" />
    </svg>
  )
}
