// One way's connections, pulled down from its trip in the Plan's timeline: a list to pick one from, with Later at its
// end, then the legs of the one picked.
import { useState } from 'react'
import type { Trip } from '../../data_providers/sbb/api'
import { formatHours } from '../shared/format'
import { CalMenu, type MenuAt } from './CalMenu'
import { changes, hoursBetween, time, tripKey } from './legs'
import { TripLegs } from './TripLegs'

/** One way of the day, there or back, as the pull-down offers it */
export type TripWay = {
  label: string // "Bern → Grindelwald"
  trips: Trip[]
  selected: Trip | null
  onPick: (trip: Trip) => void
  onLater: (() => Promise<void>) | null // adds the next ones to trips; null: there are none
  tickets: string | null // the picked one's search at the SBB
  none: boolean // the day is without public transport
  onNone: () => void // plan it so
}

export function TripMenu({ way, at, onClose }: { way: TripWay; at: MenuAt; onClose: (refocus: boolean) => void }) {
  const { label, trips, selected, onPick, onLater, none, onNone } = way
  const [is, setIs] = useState<'asking' | 'failed' | null>(null)

  const later = () => {
    if (!onLater || is === 'asking') return
    setIs('asking')
    onLater().then(() => setIs(null), () => setIs('failed'))
  }

  return (
    <CalMenu label={`Connections ${label}`} at={at} onClose={onClose}>
      <ul>
        {trips.map((t) => (
          <li key={tripKey(t)}>
            <button type="button" aria-pressed={t === selected}
              onClick={() => {
                onClose(true)
                if (t !== selected) onPick(t)
              }}>
              <strong>
                {time(t.depart)} → {time(t.arrive)}
              </strong>
              <span className="muted">
                {formatHours(hoursBetween(t.depart, t.arrive))} · {changes(t.transfers)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {onLater ? (
        <button type="button" className="cal-later" aria-busy={is === 'asking'} onClick={later}
          title={is === 'failed' ? "The timetable service can't be reached right now" : 'Later connections'}>
          {is === 'asking' ? 'Asking…' : is === 'failed' ? 'Try again' : 'Later ›'}
        </button>
      ) : (
        <p className="cal-later muted">No later ones</p>
      )}
      <button type="button" aria-pressed={none} title="Without connections there and back"
        onClick={() => {
          onClose(true)
          if (!none) onNone()
        }}>
        No public transport
      </button>
      {selected && (
        <div className="cal-picked">
          <TripLegs trip={selected} />
        </div>
      )}
    </CalMenu>
  )
}
