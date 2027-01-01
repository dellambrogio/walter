// A hike, ride or ski trail in a few lines: its name, what it is, where in Switzerland, and its figures. A row of the list of Hikes, and under the map of
// a card there and in Plan (ListedCard.tsx). The page needs WhereOutline once

import type { ReactNode } from 'react'
import { WhereMap } from '../mobile/WhereMap'
import { CANTONS } from '../search/cantons'
import { travelText } from '../search/travel'
import { CheckIcon } from '../shared/CheckIcon'
import { levelLabel, WINTER } from '../shared/levels'
import { whole, type Fact } from './figures'
import { outingColor, type Outing } from './outing'

export const Figures = ({ of, className = '' }: { of: Fact[]; className?: string }) => <span className={`m-row-facts ${className}`}>{of.map(([what, value]) => <span key={what}><b>{whole(value)}</b> <span>{what}</span></span>)}</span>

/** canton: said, but for a list of one canton's; from: the start station, for about how long the way there takes; children: more lines under what it is; foot: a line under its figures */
export function OutingRow({ hike: s, done = false, canton = true, from, figures, children, foot }: { hike: Outing; done?: boolean; canton?: boolean; from: string | null; figures: Fact[]; children?: ReactNode; foot?: ReactNode }) {
  const loop = s.from_name === s.to_name
  const told = !!s.sport || !!s.drawn // by what it is, in words: how hard is known of some only
  const ratings: Fact[] = told ? (s.ratings ?? []) : [['technique', s.technique], ['fitness', s.fitness]]
  return (
    <>
      <span className="swatch" style={{ background: outingColor(s) }} />
      <span>
        <strong>{told || loop ? s.route_name : `${s.from_name} → ${s.to_name}`}{done && <CheckIcon filled size={14} />}</strong>
        <span className="muted">
          {told ? s.what : WINTER.includes(s.level) && `${levelLabel(s.level)} · `}
          {!told && (loop ? `Round trip from ${s.from_name}` : s.route_name)}
          {s.canton && canton && ` · ${CANTONS[s.canton]}`}
        </span>
        {children}
      </span>
      <WhereMap bbox={s.bbox} color={outingColor(s)} />
      <Figures of={[...figures, ...(from && s.station_km !== null ? [['travel', travelText(s.station_km)] as Fact] : []), ...ratings]} />
      {foot}
    </>
  )
}
