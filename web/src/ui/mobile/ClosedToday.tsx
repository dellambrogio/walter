import { Closed } from '../route/DayWarning'
import type { useClosedToday } from './useClosedToday'

export const ClosedToday = ({ closed }: Pick<ReturnType<typeof useClosedToday>, 'closed'>) => closed.length > 0 && (
  <div className={`day-warning${closed.some((c) => c.bad) ? ' bad' : ''}`} role="note">
    <p className="day-warning-title">On the way today</p>
    <ul>{closed.map((c) => <li key={c.text}><Closed reason={c} /></li>)}</ul>
  </div>
)
