// A hike, ride or ski trail as a card: its small map, what it is and its figures. In Plan's suggested ones (SuggestCards.tsx) and in the list of Hikes, shown as cards

import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import type { StageWay } from '../../data_providers/ways'
import { rideOf } from '../rides/rideText'
import { CheckIcon } from '../shared/CheckIcon'
import { formatHours } from '../shared/format'
import { levelLabel, WINTER } from '../shared/levels'
import { HikeMap } from './HikeMap'
import { outingColor, type Outing } from './outing'
import { usePieces } from './useOutings'

type Fact = [what: string, value: string]

/** A number never parted from its unit at a line's end */
const whole = (text: string) => text.replaceAll(' ', '\u00a0')
const metres = (m: number) => `${m.toLocaleString('de-CH')} m`

type Props = {
  hike: Outing
  way: StageWay | undefined
  pieces?: LonLat[][]
  view?: string
  waiting?: boolean
  done?: boolean
  facts: Fact[] // after its time, length and climb
  children?: ReactNode // under its name and what it is
  onSelect: (picked: Outing) => void
  onHover: (id: string | null) => void
}

export function OutingCard({ hike: s, way, pieces, view, waiting = false, done, facts, children, onSelect, onHover }: Props) {
  const all: Fact[] = [
    [rideOf(s.id) ? 'about' : 'time', formatHours(s.time_h)],
    ['long', `${s.km} km`],
    ...(s.sport && !s.ascent ? [] : [['up', metres(s.ascent)] as Fact]),
    ...facts,
  ]
  return (
    <button type="button" onClick={() => onSelect(s)} onMouseEnter={() => onHover(s.id)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(s.id)} onBlur={() => onHover(null)}>
      <HikeMap hike={s} way={way} pieces={pieces} view={view} waiting={waiting} />
      <span className="suggest-text">
        <strong>
          <span className="swatch" style={{ background: outingColor(s) }} />
          {s.route_name}{done && <> <CheckIcon filled size={14} /></>}
        </strong>
        <span className="suggest-ends">{s.traits ?? (s.from_name === s.to_name ? `Round trip from ${s.from_name}` : `${s.from_name} → ${s.to_name}`)}</span>
        {(s.what || WINTER.includes(s.level)) && <span className="muted">{s.what ?? levelLabel(s.level)}</span>}
        {children}
      </span>
      <span className="suggest-facts">{all.map(([what, value]) => <span key={what}><b>{whole(value)}</b> <span>{what}</span></span>)}</span>
    </button>
  )
}

/** One of a long list: its own line is asked for only once it's near the screen. By what it is, not by a day: no weather */
export function ListedCard({ note, ...card }: Pick<Props, 'hike' | 'way' | 'done' | 'onSelect' | 'onHover'> & { note?: string }) {
  const { hike } = card
  const item = useRef<HTMLLIElement>(null)
  const [near, setNear] = useState<Outing[] | null>(null)
  useEffect(() => {
    if (!hike.sport || !item.current) return
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setNear([hike])
      watch.disconnect()
    }, { rootMargin: '300px' })
    watch.observe(item.current)
    return () => watch.disconnect()
  }, [hike])
  const pieces = usePieces(near)
  return (
    <li ref={item}>
      <OutingCard {...card} pieces={pieces.get(hike.id)} facts={hike.sport && !hike.descent ? [] : [['down', metres(hike.descent)]]}>
        {note && <span className="muted">{note}</span>}
      </OutingCard>
    </li>
  )
}
