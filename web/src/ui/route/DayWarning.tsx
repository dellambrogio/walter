// The warning at the top of a hike's panel, and its line on the folded card: why the day picked isn't a good one for
// it (dayCheck.ts).

import { CircleCheck, CircleDashed, CircleQuestionMark } from 'lucide-react'
import { BULLETIN_PAGE } from '../../data_providers/slf/api'
import { formatHours } from '../shared/format'
import { CHECKED, DAYLIGHT_CAUTION, span, type DayCheck, type DayFix, type DayReason, type DayStatus } from './dayCheck'

const verdict = (check: DayCheck) => (check.bad ? 'Not advised' : 'Take care')
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).replace(',', '')

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const MOST = 3 // closures said one by one

export const Sign = () => (
  <svg className="day-warning-sign" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.5L22 20.5H2z" />
    <path d="M12 10v5M12 17.6v.2" />
  </svg>
)

/** list: what was looked at as a list with checkmarks (Plan's Check), under the warning and not in it */
export function DayWarning({ check, list = false }: { check: DayCheck | null; list?: boolean }) {
  if (!check) return null
  if (list) return <>{check.reasons.length > 0 && <DayWarning check={{ ...check, status: NOTHING }} />}<CheckList status={check.status} /></>
  if (!check.reasons.length) return <Status status={check.status} className="day-status" day={check.day} />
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
      <Status status={check.status} className="day-warning-note" />
      {check.fix && <Fix fix={check.fix} />}
    </div>
  )
}

const NOTHING: DayStatus = { found: [], asking: [], unchecked: [] }

/** A green checkmark only for what was looked at and speaks for the day; a grey sign for what isn't known */
function CheckList({ status: { found, asking, unchecked } }: { status: DayStatus }) {
  if (!found.length && !asking.length && !unchecked.length) return null
  return (
    <ul className="day-checks" aria-label="Looked at">
      {found.map((text) => <li key={text} className="ok"><CircleCheck size={22} aria-hidden="true" /><span>{capital(text)}</span></li>)}
      {asking.map((a) => <li key={a}><CircleDashed size={22} aria-hidden="true" /><span>Checking {CHECKED[a]}…</span></li>)}
      {unchecked.map((u) => <li key={u.what}><CircleQuestionMark size={22} aria-hidden="true" /><span>{capital(CHECKED[u.what])} not checked<small>{capital(u.why)}</small></span></li>)}
    </ul>
  )
}

/** What was looked at besides the warning, and what couldn't be: nothing found is told from not checked */
function Status({ status: { found, asking, unchecked }, className, day }: { status: DayStatus; className: string; day?: string }) {
  const known = [...found, ...(asking.length ? [`checking ${asking.map((a) => CHECKED[a]).join(', ')}…`] : [])].join(' · ')
  if (!known && !unchecked.length) return null
  return (
    <div className={className}>
      {known && <p>{day ? `${dayName(day)}: ${known}` : capital(known)}</p>}
      {unchecked.length > 0 && <p><strong>Not checked:</strong> {unchecked.map((u) => `${CHECKED[u.what]} (${u.why})`).join(', ')}</p>}
    </div>
  )
}

/** A closure or detour: a click unfolds what the canton says and its links, the hike staying open */
export function Closed({ reason: { text, closure: c } }: { reason: Pick<DayReason, 'text' | 'closure'> }) {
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
        {fix.fits !== null && ` With this one, a ${fix.word ?? 'hike'} of up to ${formatHours(fix.fits / 60)} ends ${span(DAYLIGHT_CAUTION)} before sunset.`}
      </p>
    )
  }
  return (
    <p className="day-warning-fix">
      <button type="button" onClick={fix.take}>Leave at {fix.depart} instead</button> to finish {span(fix.left)} before sunset
    </p>
  )
}

/** The warning in one line: "Not advised: closed · snow"; null without one */
export const warningText = (check: DayCheck) => (check.reasons.length ? `${verdict(check)}: ${[...new Set(check.reasons.map((r) => r.short))].join(' · ')}` : null)

export function DayWarningLine({ check }: { check: DayCheck | null }) {
  if (!check) return null
  if (!check.reasons.length) {
    const { unchecked } = check.status
    return unchecked.length ? <span className="sheet-line muted">Not checked: {unchecked.map((u) => CHECKED[u.what]).join(', ')}</span> : null
  }
  return (
    <span className={`sheet-line day-warning-line${check.bad ? ' bad' : ''}`}>
      <Sign /> {warningText(check)}
    </span>
  )
}
