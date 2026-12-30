// The panel Good hikes: a few of the day's best (pickHikes.ts), each a card with its small map, for whoever opens Walter without knowing
// where to go. Six on a wide screen (3 × 2), three on a phone, one below the other. On a day without a good one the first card is a
// warning, the others the best of the rest. Open or closed: it doesn't fold. In Cycling the same with rides, in Cross-country skiing
// with ski trails (useOutings.ts).

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { dayFor } from '../../data_providers/meteoswiss/weather'
import type { RideKind, TrailKind } from '../../data_providers/openstreetmap/api'
import { CHECKED } from '../route/dayCheck'
import { Sign } from '../route/DayWarning'
import { rideOf } from '../rides/rideText'
import { dayLine } from '../search/bestForDay'
import { useDayFits } from '../search/useDayFits'
import { todayIso } from '../shared/dates'
import { formatHours } from '../shared/format'
import type { ListedTrail } from '../trails/trailText'
import { levelLabel, WINTER } from '../shared/levels'
import { CloseIcon } from '../shared/CloseIcon'
import { sheetLayout } from '../shared/useSheet'
import { HikeMap, SIZES } from './HikeMap'
import { use3d } from './use3d'
import { against, pickHikes, pickOpen } from './pickHikes'
import { activityWord, outingColor, sportFit, suggestWords, type Outing, type Suggests } from './outing'
import { useOutings, usePieces } from './useOutings'
import { useStatuses } from './useStatuses'

/** So many are asked whether they're open */
const CANDIDATES = 48
/** …and so many of the rest, for when none of those is open */
const OTHERS = 16
/** ms to wait for the forecast: without it the hikes go by the rest */
const FORECAST_MS = 6000

const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).replace(',', '')

type Props = {
  suggests: Suggests // what the activity has to suggest
  hikes: StageSummary[] | null // those of the activity and the filters; null while loading
  trails: ListedTrail[] | null // likewise
  trailKinds: TrailKind[] // the kinds the activity has
  rideKinds: RideKind[] // the routes on the map
  origin: { lon: number; lat: number } | null // the start station
  numbers: Record<string, string> | null // the winter trails' numbers, to ask whether they're open
  weather: Weather | null
  day: string
  onDay: (day: string) => void // another hiking day
  onSelect: (picked: Outing) => void
  onHover: (id: string | null) => void
  onClose: () => void
}

/** A number never parted from its unit at a line's end */
const whole = (text: string) => text.replaceAll(' ', '\u00a0')

/** A ride's time is our estimate */
const figures = (s: Outing) => [`${s.km} km`, `${rideOf(s.id) ? '~' : ''}${formatHours(s.time_h)}`, ...(s.sport && !s.ascent ? [] : [`↑${s.ascent.toLocaleString('de-CH')} m`])].map(whole).join(' · ')

export function SuggestPanel({ suggests, hikes: stages, trails, trailKinds, rideKinds, origin, numbers, weather: stageWeather, day, onDay, onSelect, onHover, onClose }: Props) {
  const { outings: hikes, ways, own, weather, failed } = useOutings({ suggests, hikes: stages, trails, rideKinds, weather: stageWeather, origin })
  const { fits: dayFits, tests } = useDayFits(true, hikes, { weather, day, ways: own })
  const fits = useMemo(() => dayFits && hikes && new Map(hikes.flatMap((s) => { const fit = dayFits.get(s.id); return fit ? [[s.id, sportFit(s, fit, tests.snow?.(s))] as const] : [] })), [dayFits, hikes, tests])
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), FORECAST_MS)
    return () => clearTimeout(timer)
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
  const { views, waiting } = use3d(sheetLayout() ? null : picked, ways, SIZES.wide)
  const missing = tests.missing?.filter((m) => m !== 'snow' || picked?.some((s) => !!s.sport || !WINTER.includes(s.level))) ?? []
  const reasons = useMemo(() => (found?.bad && hikes && fits ? against(hikes, fits) : []), [found, hikes, fits])
  const pieces = usePieces(picked)
  // The forecast's days before and after, from today on
  const days = stageWeather?.dates.filter((d) => d >= todayIso()) ?? []
  const [before, after] = [days.findLast((d) => d < day), days.find((d) => d > day)]
  const { many, one } = suggestWords(suggests, trailKinds)
  const title = `Good ${many} for ${dayName(day)}`

  return (
    <>
      {/* over the rest of the app: a click beside the panel closes it (from the keyboard: Escape, ×) */}
      <div className="suggest-backdrop" aria-hidden="true" onClick={onClose} />
      <aside className="panel suggest-panel sheet sheet-full" aria-label={title}>
        <header className="suggest-head">
          <h3>{title}</h3>
          <button type="button" className="close pill" onClick={onClose} aria-label={`Close the good ${many}`} title="Close">
            <CloseIcon />
          </button>
        </header>
        <div className="suggest-body">
          {failed ? (
            <p className="muted">The {many} couldn’t be loaded. Try again later, or explore the map.</p>
          ) : picked ? (
            picked.length > 0 ? (
              <ol className="suggest-cards">
                {found?.bad && (
                  <li className="day-warning suggest-warning">
                    <p className="day-warning-title">
                      <Sign /> Not a good day for {activityWord(hikes ?? picked)}
                    </p>
                    <p>{reasons.length > 0 ? `No really good ${one} that day: ${reasons.join(', ')}.` : `No really good ${one} is open that day.`} These are the best of the rest: look at each one’s weather and warnings, or try another day.</p>
                  </li>
                )}
                {picked.map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => onSelect(s)} onMouseEnter={() => onHover(s.id)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(s.id)} onBlur={() => onHover(null)}>
                      <HikeMap hike={s} way={ways?.stages[s.id]} pieces={pieces.get(s.id)} view={views.get(s.id)} waiting={waiting.has(s.id)} />
                      <span className="suggest-text">
                        <strong>
                          <span className="swatch" style={{ background: outingColor(s) }} />
                          {s.route_name}
                        </strong>
                        <span className="suggest-ends">{s.traits ?? (s.from_name === s.to_name ? `Round trip from ${s.from_name}` : `${s.from_name} → ${s.to_name}`)}</span>
                        <span className="muted">
                          {s.what ? `${s.what} · ` : WINTER.includes(s.level) && `${levelLabel(s.level)} · `}
                          {figures(s)}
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
              <p className="muted">No open {one} of 1 to 6 hours to suggest. Try {suggests === 'rides' ? 'another day' : 'widening a filter or another day'}, or explore the map.</p>
            )
          ) : (
            <ol className="suggest-cards" aria-label={`Looking for good ${many}`} aria-busy="true">
              {Array.from({ length: count }, (_, i) => <li key={i} className="suggest-empty" />)}
            </ol>
          )}
          {picked && missing.length > 0 && <p className="muted suggest-note">Not checked for this day: {missing.map((m) => CHECKED[m]).join(', ')}.</p>}
          <p className="suggest-foot">
            <button type="button" className="suggest-day" disabled={!before} onClick={() => before && onDay(before)} title={before && dayName(before)}><ChevronLeft size={16} aria-hidden="true" />Previous day</button>
            <button type="button" className="suggest-day" disabled={!after} onClick={() => after && onDay(after)} title={after && dayName(after)}>Next day<ChevronRight size={16} aria-hidden="true" /></button>
            <button type="button" className="suggest-explore" onClick={onClose} title="Close, and explore the map">Explore</button>
          </p>
        </div>
      </aside>
    </>
  )
}
