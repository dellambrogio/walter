import type { BBox } from '../../data_providers/swisstopo/types'
import { BORDER, onMinimap, SIZE } from '../panels/switzerland'

const OUTLINE = 'm-switzerland'
const BOX = `0 0 ${SIZE.width} ${SIZE.height}`

/** Switzerland's border, once on the page: each result's map only points to it */
export const WhereOutline = () => (
  <svg width="0" height="0" className="m-outline" aria-hidden="true">
    <symbol id={OUTLINE} viewBox={BOX}><path d={BORDER} /></symbol>
  </svg>
)

/** Where in Switzerland a result is: a dot in its colour, in the middle of it. For the eye only: its canton is in words beside it */
export function WhereMap({ bbox: [w, s, e, n], color }: { bbox: BBox; color: string }) {
  const [x, y] = onMinimap([(w + e) / 2, (s + n) / 2])
  return (
    <svg className="m-where" viewBox={BOX} aria-hidden="true">
      <use href={`#${OUTLINE}`} width={SIZE.width} height={SIZE.height} />
      <circle cx={x} cy={y} r={20} fill={color} />
    </svg>
  )
}
