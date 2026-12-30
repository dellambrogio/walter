import { useState, type ReactNode } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}` // m is 0-based
const todayIso = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
/** A forecast's glyph, drawn in currentColor: the sun for the weather, banks of fog, a snowflake for the snow depth */
const GLYPHS: Record<Kind, ReactNode> = {
  weather: (
    <>
      <circle cx="6" cy="6" r="2.3" fill="currentColor" />
      <path d="M6 .8v1.5M6 9.7v1.5M.8 6h1.5M9.7 6h1.5M2.3 2.3l1 1M8.7 8.7l1 1M2.3 9.7l1-1M8.7 3.3l1-1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  fog: <path d="M1.5 3.5h9M3 6h7.5M1.5 8.5h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />,
  snow: <path d="M6 1v10M1.7 3.5l8.6 5M1.7 8.5l8.6-5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />,
}
type Kind = 'weather' | 'fog' | 'snow'
/** The forecasts a day can have, in their icons' order, and their name in the legend under the month */
const KINDS: [Kind, string][] = [
  ['weather', 'Weather'],
  ['fog', 'Fog'],
  ['snow', 'Snow depth'],
]
const Glyph = ({ kind }: { kind: Kind }) => (
  <svg className={`month-cal-glyph ${kind}`} viewBox="0 0 12 12" aria-hidden="true">
    {GLYPHS[kind]}
  </svg>
)
const dm = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
/** The days a forecast covers from today on, as "12–17 Dec" (or "29 Dec – 2 Jan", or one day) */
function span(dates: string[], today: string): string {
  const ahead = dates.filter((d) => d >= today).sort()
  if (!ahead.length) return ''
  const [a, b] = [ahead[0], ahead[ahead.length - 1]]
  if (a === b) return dm(a)
  return a.slice(0, 7) === b.slice(0, 7) ? `${Number(a.slice(8))}–${dm(b)}` : `${dm(a)} – ${dm(b)}`
}

/**
 * A standard month view, weeks starting on Monday: arrows to change month, past days disabled,
 * today ringed, the selected day filled, and under a day's number a short bar for each forecast it has, each in its
 * own place: yellow for the weather, blue for the fog, violet for the snow depth. Under the month a legend on one
 * line: each forecast's icon in its colour and its name (the days it covers on hover).
 */
export function MonthCalendar({ value, onChange, marked = [], fog = [], snow = [] }: { value: string; onChange: (day: string) => void; marked?: string[]; fog?: string[]; snow?: string[] }) {
  const today = todayIso()
  const start = value || today
  const [month, setMonth] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 })
  const { y, m } = month
  const first = (new Date(y, m, 1).getDay() + 6) % 7 // blanks before the 1st, Monday first
  const days = new Date(y, m + 1, 0).getDate()
  const shift = (by: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + by) / 12), m: (((m + by) % 12) + 12) % 12 }))
  const sets: Record<Kind, string[]> = { weather: marked, fog, snow }
  const legend = KINDS.map(([kind, name]) => ({ kind, name, days: span(sets[kind], today) })).filter((l) => l.days)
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
          const has = iso < today ? [] : KINDS.filter(([kind]) => sets[kind].includes(iso))
          const what = has.map(([, name]) => name.toLowerCase()).join(', ')
          return (
            <button type="button" key={iso} className={cls || undefined} disabled={iso < today} aria-pressed={iso === value} title={what ? `Forecast: ${what}` : undefined} aria-label={what ? `${i + 1}, forecast: ${what}` : undefined} onClick={() => onChange(iso)}>
              <span className="month-cal-num">{i + 1}</span>
              <span className="month-cal-bars">
                {KINDS.map(([kind]) => (
                  <i key={kind} className={has.some(([k]) => k === kind) ? kind : undefined} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      {legend.length > 0 && (
        <ul className="month-cal-legend" aria-label="Forecasts">
          {legend.map(({ kind, name, days }) => (
            <li key={kind} title={`${name}: ${days}`}>
              <Glyph kind={kind} />
              {name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
