// The warning at the top of a hike's panel, and its line on the folded card: why the day picked isn't a good one for
// it (dayCheck.ts).

import { formatHours } from '../shared/format'
import { DAYLIGHT_CAUTION, span, type DayCheck, type DayFix } from './dayCheck'

const verdict = (check: DayCheck) => (check.bad ? 'Not advised' : 'Take care')
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).replace(',', '')

const Sign = () => (
  <svg className="day-warning-sign" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.5L22 20.5H2z" />
    <path d="M12 10v5M12 17.6v.2" />
  </svg>
)

export function DayWarning({ check }: { check: DayCheck | null }) {
  if (!check) return null
  return (
    <div className={`day-warning${check.bad ? ' bad' : ''}`} role="note">
      <p className="day-warning-title">
        <Sign /> {verdict(check)} on {dayName(check.day)}
      </p>
      <ul>
        {check.reasons.map((r) => <li key={r.text}>{r.text}</li>)}
      </ul>
      {check.fix && <Fix fix={check.fix} />}
    </div>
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
  if (!check) return null
  return (
    <span className={`sheet-line day-warning-line${check.bad ? ' bad' : ''}`}>
      <Sign /> {verdict(check)}: {check.reasons.map((r) => r.short).join(' · ')}
    </span>
  )
}
