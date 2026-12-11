import { useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}` // m is 0-based
const todayIso = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
/** The forecasts a day can have, in their dots' order, and their name in the note under the month */
const DOTS = [
  ['weather', 'weather'],
  ['fog', 'fog'],
  ['snow', 'snow depth'],
] as const

/**
 * A standard month view, weeks starting on Monday: arrows to change month, past days disabled,
 * today ringed, the selected day filled, and under a day's number a dot for each forecast it has: yellow for the
 * weather, blue for the fog, violet for the snow depth.
 */
export function MonthCalendar({ value, onChange, marked = [], fog = [], snow = [] }: { value: string; onChange: (day: string) => void; marked?: string[]; fog?: string[]; snow?: string[] }) {
  const today = todayIso()
  const start = value || today
  const [month, setMonth] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 })
  const { y, m } = month
  const first = (new Date(y, m, 1).getDay() + 6) % 7 // blanks before the 1st, Monday first
  const days = new Date(y, m + 1, 0).getDate()
  const shift = (by: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + by) / 12), m: (((m + by) % 12) + 12) % 12 }))
  const notes = DOTS.filter(([kind]) => ({ weather: marked, fog, snow })[kind].length > 0)
  const thisMonth = isoOf(y, m, 1) <= today.slice(0, 8) + '01'

  return (
    <div className="month-cal">
      <div className="month-cal-head">
        <button type="button" onClick={() => shift(-1)} disabled={thisMonth} aria-label="Previous month">
          ‹
        </button>
        <strong>{new Date(y, m, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</strong>
        <button type="button" onClick={() => shift(1)} aria-label="Next month">
          ›
        </button>
      </div>
      <div className="month-cal-grid" role="grid">
        {WEEKDAYS.map((w) => (
          <span key={w} className="month-cal-wd">
            {w}
          </span>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const iso = isoOf(y, m, i + 1)
          const cls = [iso === value && 'selected', iso === today && 'today'].filter(Boolean).join(' ')
          const dots = DOTS.filter(([kind]) => ({ weather: marked, fog, snow })[kind].includes(iso))
          return (
            <button type="button" key={iso} className={cls || undefined} disabled={iso < today} aria-pressed={iso === value} onClick={() => onChange(iso)}>
              {i + 1}
              {dots.length > 0 && (
                <span className="month-cal-dots">
                  {dots.map(([kind]) => (
                    <i key={kind} className={kind} />
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {notes.length > 0 && (
        <p className="month-cal-note">
          {notes.map(([kind, note]) => (
            <span key={kind} className={kind}>
              <i>•</i> {note}
            </span>
          ))}{' '}
          available
        </p>
      )}
    </div>
  )
}
