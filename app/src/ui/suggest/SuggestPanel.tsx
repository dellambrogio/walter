// The panel Good hikes: a few of the day's best (pickHikes.ts), each a card with its small map, for whoever opens Walter without knowing
// where to go. Six on a wide screen (3 × 2), three on a phone, one below the other. On a day without a good one the first card is a
// warning, the others the best of the rest. Open or closed: it doesn't fold.

import { useEffect, useMemo, useState } from 'react'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { dayFor } from '../../data_providers/meteoswiss/weather'
import { fetchWays, type WaysFile } from '../../data_providers/ways'
import { CHECKED } from '../route/dayCheck'
import { Sign } from '../route/DayWarning'
import { dayLine } from '../search/bestForDay'
import { useDayFits } from '../search/useDayFits'
import { formatHours } from '../shared/format'
import { levelColor, levelLabel, WINTER } from '../shared/levels'
import { CloseIcon } from '../shared/CloseIcon'
import { sheetLayout } from '../shared/useSheet'
import { HikeMap, SIZES } from './HikeMap'
import { use3d } from './use3d'
import { against, pickHikes, pickOpen } from './pickHikes'
import { useStatuses } from './useStatuses'

/** So many are asked whether they're open */
const CANDIDATES = 48
/** …and so many of the rest, for when none of those is open */
const OTHERS = 16
/** ms to wait for the forecast: without it the hikes go by the rest */
const FORECAST_MS = 6000

const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).replace(',', '')

type Props = {
  hikes: StageSummary[] | null // those of the activity and the filters; null while loading
  numbers: Record<string, string> | null // the winter trails' numbers, to ask whether they're open
  weather: Weather | null
  day: string
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  onClose: () => void
}

/** What the hikes to choose from are, in the warning */
const activityWord = (hikes: StageSummary[]) =>
  hikes.every((s) => s.level === 'snowshoe') ? 'snowshoeing' : hikes.every((s) => WINTER.includes(s.level)) ? 'winter hiking' : 'hiking'

/** A number never parted from its unit at a line's end */
const whole = (text: string) => text.replaceAll(' ', '\u00a0')

export function SuggestPanel({ hikes, numbers, weather, day, onSelect, onHover, onClose }: Props) {
  const { fits, tests } = useDayFits(true, hikes, { weather, day })
  const [ways, setWays] = useState<WaysFile | null>(null)
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    let live = true
    fetchWays().then((file) => live && setWays(file), () => {})
    const timer = setTimeout(() => setWaited(true), FORECAST_MS)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  useEffect(() => () => onHover(null), [onHover])

  const count = sheetLayout() ? 3 : 6
  const ready = !!fits && tests.missing !== undefined && (!!weather || waited)
  const candidates = useMemo(() => (ready && hikes && fits ? pickHikes(hikes, fits, CANDIDATES, OTHERS) : null), [ready, hikes, fits])
  const status = useStatuses(candidates, numbers)
  const found = useMemo(() => (candidates && fits && status ? pickOpen(candidates, fits, status, count) : null), [candidates, fits, status, count])
  const picked = found?.hikes ?? null
  const views = use3d(sheetLayout() ? null : picked, ways, SIZES.wide)
  const missing = tests.missing?.filter((m) => m !== 'snow' || picked?.some((s) => !WINTER.includes(s.level))) ?? []
  const reasons = useMemo(() => (found?.bad && hikes && fits ? against(hikes, fits) : []), [found, hikes, fits])
  const title = `Good hikes for ${dayName(day)}`

  return (
    <>
      {/* over the rest of the app: a click beside the panel closes it (from the keyboard: Escape, ×) */}
      <div className="suggest-backdrop" aria-hidden="true" onClick={onClose} />
      <aside className="panel suggest-panel sheet sheet-full" aria-label={title}>
        <header className="suggest-head">
          <h3>{title}</h3>
          <button type="button" className="close pill" onClick={onClose} aria-label="Close the good hikes" title="Close">
            <CloseIcon />
          </button>
        </header>
        <div className="suggest-body">
          {picked ? (
            picked.length > 0 ? (
              <ol className="suggest-cards">
                {found?.bad && (
                  <li className="day-warning suggest-warning">
                    <p className="day-warning-title">
                      <Sign /> Not a good day for {activityWord(hikes ?? picked)}
                    </p>
                    <p>{reasons.length > 0 ? `No really good hike that day: ${reasons.join(', ')}.` : 'No really good hike is open that day.'} These are the best of the rest: look at each one’s weather and warnings, or try another day.</p>
                  </li>
                )}
                {picked.map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => onSelect(s.id)} onMouseEnter={() => onHover(s.id)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(s.id)} onBlur={() => onHover(null)}>
                      <HikeMap hike={s} way={ways?.stages[s.id]} view={views.get(s.id)} />
                      <span className="suggest-text">
                        <strong>
                          <span className="swatch" style={{ background: levelColor(s.level) }} />
                          {s.route_name}
                        </strong>
                        <span className="suggest-ends">{s.from_name === s.to_name ? `Round trip from ${s.from_name}` : `${s.from_name} → ${s.to_name}`}</span>
                        <span className="muted">
                          {WINTER.includes(s.level) && `${levelLabel(s.level)} · `}
                          {whole(`${s.km} km`)} · {whole(formatHours(s.time_h))} · {whole(`↑${s.ascent.toLocaleString('de-CH')} m`)}
                        </span>
                        {status?.get(s.id) === 'open' && <span className="trail-status open"><span className="trail-status-dot" aria-hidden="true" /> Open today</span>}
                        {WINTER.includes(s.level) && status?.get(s.id) !== 'open' && <span className="muted">Not known if open today</span>}
                        {!!fits?.get(s.id)?.warning && <span className="suggest-warned">{fits.get(s.id)?.warning === 2 ? 'Not advised' : 'Take care'}</span>}
                        <span className="muted">{dayLine(dayFor(weather, s.id, day), fits?.get(s.id))}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">No open hike of 1 to 6 hours to suggest. Try widening a filter or another day, or explore the map.</p>
            )
          ) : (
            <ol className="suggest-cards" aria-label="Looking for good hikes" aria-busy="true">
              {Array.from({ length: count }, (_, i) => <li key={i} className="suggest-empty" />)}
            </ol>
          )}
          {picked && missing.length > 0 && <p className="muted suggest-note">Not checked for this day: {missing.map((m) => CHECKED[m]).join(', ')}.</p>}
          <p className="suggest-foot">
            <button type="button" className="suggest-explore" onClick={onClose} title="Close, and explore the map">Explore</button>
          </p>
        </div>
      </aside>
    </>
  )
}
