// One way's connections in a row, to pick one. At its end, Later: a click, or the row dragged (or swiped) on to its
// end, asks for the next ones and adds them.
import { useEffect, useRef, useState } from 'react'
import type { Trip } from '../../data_providers/sbb/api'
import { formatHours } from '../shared/format'
import { changes, hoursBetween, time, tripKey } from './legs'

type Props = {
  label: string
  trips: Trip[]
  selected: Trip | null
  onPick: (trip: Trip) => void
  search: string // which search they answer: another one starts from the row's beginning again
  onLater: (() => Promise<void>) | null // adds the next ones to trips; null: there are none
}

const END = 24 // px from the row's end that count as there
const PULL = 30 // px the mouse drags further once there

export function TripChoices({ label, trips, selected, onPick, search, onLater }: Props) {
  const row = useRef<HTMLDivElement>(null)
  const asked = useRef<string | null>(null) // the search being asked for more: a drag tells of the end many times
  const left = useRef(0)
  const drag = useRef<{ x: number; left: number; moved: boolean; asked: boolean } | null>(null)
  const [state, setState] = useState<{ search: string; is: 'asking' | 'failed' } | null>(null)
  const is = state?.search === search ? state.is : null

  useEffect(() => {
    if (row.current) row.current.scrollLeft = 0
  }, [search])

  const later = () => {
    if (!onLater || asked.current === search) return
    asked.current = search
    setState({ search, is: 'asking' })
    const end = (next: 'failed' | null) => {
      if (asked.current === search) asked.current = null
      setState((s) => (s?.search === search ? next && { search, is: next } : s))
    }
    onLater().then(() => end(null), () => end('failed'))
  }
  const atEnd = (el: HTMLElement) => el.scrollLeft + el.clientWidth >= el.scrollWidth - END
  // Once a drag, however far it goes; after a failure only the button asks again, not every move at the end
  const drawnOn = () => {
    if (is === 'failed' || drag.current?.asked) return
    if (drag.current) drag.current.asked = true
    later()
  }

  return (
    <div
      className="trip-choices"
      ref={row}
      onScroll={(e) => {
        const el = e.currentTarget
        const onward = el.scrollLeft > left.current
        left.current = el.scrollLeft
        if (onward && atEnd(el)) drawnOn()
      }}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button === 0) drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, moved: false, asked: false }
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        if (!e.buttons) return void (drag.current = null) // let go outside the row
        const by = d.x - e.clientX
        if (!d.moved && Math.abs(by) < 5) return
        if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId) // only once it's a drag: a click stays the button's
        d.moved = true
        e.currentTarget.scrollLeft = d.left + by
        if (by > PULL && atEnd(e.currentTarget)) drawnOn() // also a row that fits, which doesn't scroll
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <div role="radiogroup" aria-label={label}>
        {trips.map((t) => (
          <button
            type="button"
            key={tripKey(t)}
            role="radio"
            aria-checked={t === selected}
            className={t === selected ? 'chosen' : undefined}
            onClick={() => onPick(t)}
            title={`${formatHours(hoursBetween(t.depart, t.arrive))} · ${changes(t.transfers)}`}
          >
            <strong>{time(t.depart)}</strong>
            <span>→ {time(t.arrive)}</span>
            <small>{changes(t.transfers)}</small>
          </button>
        ))}
      </div>
      {onLater ? (
        <button type="button" className="trip-later" aria-busy={is === 'asking'} onClick={later}
          title={is === 'failed' ? "The timetable service can't be reached right now" : 'Later connections'}>
          {is === 'asking' ? 'Asking…' : is === 'failed' ? 'Try again' : 'Later ›'}
        </button>
      ) : (
        <span className="trip-last muted">No later ones</span>
      )}
    </div>
  )
}
