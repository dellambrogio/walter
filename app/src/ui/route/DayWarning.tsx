// The warning at the top of a hike's panel, and its line on the folded card: why the day picked isn't a good one for
// it (dayCheck.ts).

import { BULLETIN_PAGE } from '../../data_providers/slf/api'
import { formatHours } from '../shared/format'
import { DAYLIGHT_CAUTION, span, type DayCheck, type DayFix, type DayReason, type Unchecked } from './dayCheck'

const verdict = (check: DayCheck) => (check.bad ? 'Not advised' : 'Take care')
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).replace(',', '')

const UNCHECKED: Record<Unchecked, string> = {
  closures: 'Trail closures couldn’t be checked: the federal map service can’t be reached.',
  avalanches: 'Avalanche danger couldn’t be checked: the SLF’s bulletin can’t be reached.',
}
const unchecked = (check: DayCheck) => check.unchecked.map((u) => UNCHECKED[u]).join(' ')
const MOST = 3 // closures said one by one

const Sign = () => (
  <svg className="day-warning-sign" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.5L22 20.5H2z" />
    <path d="M12 10v5M12 17.6v.2" />
  </svg>
)

export function DayWarning({ check }: { check: DayCheck | null }) {
  if (!check) return null
  if (!check.reasons.length) return <p className="day-unchecked muted">{unchecked(check)}</p>
  const closures = check.reasons.filter((r) => r.closure).sort((a, b) => Number(b.bad) - Number(a.bad))
  const more = closures.length - MOST
  return (
    <div className={`day-warning${check.bad ? ' bad' : ''}`} role="note">
      <p className="day-warning-title">
        <Sign /> {verdict(check)} on {dayName(check.day)}
      </p>
      <ul>
        {closures.slice(0, MOST).map((r) => <li key={r.text}><Closed reason={r} /></li>)}
        {more > 0 && <li>{more} more {more === 1 ? 'closure' : 'closures'} on the way</li>}
        {check.reasons.filter((r) => !r.closure).map((r) => <li key={r.text}>{r.avalanche ? <Avalanche reason={r} /> : r.text}</li>)}
      </ul>
      {check.unchecked.length > 0 && <p className="day-warning-note">{unchecked(check)}</p>}
      {check.fix && <Fix fix={check.fix} />}
    </div>
  )
}

/** A closure or detour: a click unfolds what the canton says and its links, the hike staying open */
function Closed({ reason: { text, closure: c } }: { reason: DayReason }) {
  if (!c || !(c.description || c.url || c.file)) return text
  return (
    <details>
      <summary>{text}</summary>
      {c.description && <p>{c.description}</p>}
      {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer">More information ↗</a>}{' '}
      {c.file && <a href={c.file} target="_blank" rel="noopener noreferrer">Document ↗</a>}
    </details>
  )
}

/** The avalanche danger: a click unfolds the region's problems, what the bulletin is about and the whole of it */
function Avalanche({ reason: { text, avalanche: d } }: { reason: DayReason }) {
  return (
    <details>
      <summary>{text}</summary>
      {d?.problems.map((p) => <p key={p}>{p}</p>)}
      <p>The bulletin is for open terrain in the whole region, not for this trail: ask locally whether it’s open and safe.</p>
      <a href={BULLETIN_PAGE} target="_blank" rel="noopener noreferrer">Avalanche bulletin: SLF ↗</a>
    </details>
  )
}

/** What to do about an end too late: the earlier connection, picked with a click, or that there's none */
function Fix({ fix }: { fix: DayFix }) {
  if (fix.depart === null) {
    return (
      <p className="day-warning-fix">
        No earlier connection ends it in good daylight.
        {fix.fits !== null && ` With this one, a hike of up to ${formatHours(fix.fits / 60)} ends ${span(DAYLIGHT_CAUTION)} before sunset.`}
      </p>
    )
  }
  return (
    <p className="day-warning-fix">
      <button type="button" onClick={fix.take}>Leave at {fix.depart} instead</button> to finish {span(fix.left)} before sunset
    </p>
  )
}

export function DayWarningLine({ check }: { check: DayCheck | null }) {
  if (!check?.reasons.length) return null
  return (
    <span className={`sheet-line day-warning-line${check.bad ? ' bad' : ''}`}>
      <Sign /> {verdict(check)}: {[...new Set(check.reasons.map((r) => r.short))].join(' · ')}
    </span>
  )
}
