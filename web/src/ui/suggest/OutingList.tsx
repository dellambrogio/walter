// Hikes, rides or ski trails one under the other, as rows or as cards (the row with a map on top). The one list for Hikes and for Plan's suggested ones

import { LayoutGrid, List } from 'lucide-react'
import type { ReactNode } from 'react'
import type { WaysFile } from '../../data_providers/ways'
import { allFigures } from './figures'
import { ListedCard } from './ListedCard'
import type { Outing } from './outing'
import { OutingRow } from './OutingRow'
import { showAsCards, useAsCards, type ListPage } from './asCards'

/** The button to change between the two */
export function LookButton({ page }: { page: ListPage }) {
  const cards = useAsCards(page)
  const label = cards ? 'Show as a list' : 'Show as cards'
  const Icon = cards ? List : LayoutGrid
  return <button type="button" className="m-icon" aria-label={label} title={label} onClick={() => showAsCards(page, !cards)}><Icon size={20} aria-hidden="true" /></button>
}

/** Said of the selected one, in the lists */
export const InPlan = () => <span className="m-in-plan">In your plan</span>

type Props = {
  page: ListPage
  outings: Outing[]
  ways: WaysFile | null | undefined // their rough lines, for the cards' maps
  from: string | null // the start station
  canton?: boolean // said in each row
  done?: ReadonlySet<string>
  lines?: (s: Outing) => ReactNode // more under what it is
  foot?: (s: Outing) => ReactNode // a line under its figures
  first?: ReactNode // an item before them all
  planned?: string | null // the selected one, Plan's: said
  bare?: string | null // one without its picture among the cards: it's over the list already
  open?: string | null // the one whose details are beside the list
  onSelect: (picked: Outing) => void
  onHover: (id: string | null) => void
}

export function OutingList({ page, outings, ways, from, canton, done, lines, foot, first, planned, bare, open, onSelect, onHover }: Props) {
  const cards = useAsCards(page)
  return (
    <ol className={cards ? 'm-list-cards' : 'm-list'}>
      {first}
      {outings.map((s) => {
        const row = <OutingRow hike={s} done={done?.has(s.id)} canton={canton} from={from} figures={allFigures(s)} foot={foot?.(s)}>{planned === s.id && <InPlan />}{lines?.(s)}</OutingRow>
        const press = { 'aria-current': open === s.id || undefined, onClick: () => onSelect(s), onMouseEnter: () => onHover(s.id), onMouseLeave: () => onHover(null), onFocus: () => onHover(s.id), onBlur: () => onHover(null) }
        return cards && bare === s.id
          ? <li key={s.id} className="m-card-item"><button type="button" className="m-mapped" {...press}><span className="m-hike">{row}</span></button></li>
          : cards
          ? <ListedCard key={s.id} hike={s} way={ways?.stages[s.id]} press={press}>{row}</ListedCard>
          : <li key={s.id}><button type="button" className="m-hike" {...press}>{row}</button></li>
      })}
    </ol>
  )
}
