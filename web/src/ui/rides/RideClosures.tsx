import { useState } from 'react'
import { Closed, Sign } from '../route/DayWarning'
import { closuresCount, type RideClosure } from './closedRide'

type Closures = RideClosure[] | null | 'failed' // null: still asked

const MOST = 3 // said at first
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).replace(',', '')

/** What's closed on the route on the day picked, like the warning on a hike; or that nothing is, or isn't known */
export function RideClosures({ closures, day }: { closures: Closures; day: string }) {
  const [all, setAll] = useState(false)
  if (closures === null) return <div className="day-status"><p>Checking closures…</p></div>
  if (closures === 'failed') return <div className="day-status"><p><strong>Not checked:</strong> closures (the federal map service can’t be reached)</p></div>
  if (!closures.length) return <div className="day-status"><p>{dayName(day)}: no closures found</p></div>
  const more = closures.length - MOST
  return (
    <div className={`day-warning${closures.some((c) => c.bad) ? ' bad' : ''}`} role="note">
      <p className="day-warning-title"><Sign /> {dayName(day)}: {closuresCount(closures)}</p>
      <ul>
        {(all ? closures : closures.slice(0, MOST)).map((c) => <li key={c.text}><Closed reason={c} /></li>)}
      </ul>
      {more > 0 && !all && <p className="day-warning-fix"><button type="button" onClick={() => setAll(true)}>Show {more} more</button></p>}
    </div>
  )
}

/** The folded card's line */
export function RideClosuresLine({ closures }: { closures: Closures }) {
  if (closures === 'failed') return <span className="sheet-line muted">Not checked: closures</span>
  if (!closures?.length) return null
  return <span className={`sheet-line day-warning-line${closures.some((c) => c.bad) ? ' bad' : ''}`}><Sign /> {closuresCount(closures)}</span>
}
