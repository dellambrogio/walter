// The good hikes' cards: a few of the day's best (pickHikes.ts), each with its small map. In Plan. On a day without a good one the first card is a warning, the others the best of the rest.

import { useEffect, useMemo, useState } from 'react'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { dayFor, icon, temp } from '../../data_providers/meteoswiss/weather'
import type { RideKind, TrailKind } from '../../data_providers/openstreetmap/api'
import { BULLETIN_PAGE } from '../../data_providers/slf/api'
import { CHECKED } from '../route/dayCheck'
import { todayIso } from '../shared/dates'
import { Sign } from '../route/DayWarning'
import { rideOf } from '../rides/rideText'
import { FOGGY, type DayFit } from '../search/bestForDay'
import { useDayFits } from '../search/useDayFits'
import { formatHours } from '../shared/format'
import type { ListedTrail } from '../trails/trailText'
import { levelLabel, WINTER } from '../shared/levels'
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

export type SuggestCardsProps = {
  suggests: Suggests // what the activity has to suggest
  hikes: StageSummary[] | null // those of the activity and the filters; null while loading
  trails: ListedTrail[] | null // likewise
  trailKinds: TrailKind[] // the kinds the activity has
  rideKinds: RideKind[] // the routes on the map
  rideIds: ReadonlySet<string> | null // those the filters keep
  origin: { lon: number; lat: number } | null // the start station
  numbers: Record<string, string> | null // the winter trails' numbers, to ask whether they're open
  weather: Weather | null
  day: string
  onSelect: (picked: Outing) => void
  onHover: (id: string | null) => void
}

/** A number never parted from its unit at a line's end */
const whole = (text: string) => text.replaceAll(' ', '\u00a0')

/** What to choose by, each figure over what it is: the time (a ride's is our estimate), the length, the climb, the day's temperature and its weather */
function Facts({ hike: s, wx, fit }: { hike: Outing; wx: ReturnType<typeof dayFor>; fit?: DayFit }) {
  const mark = fit?.sky === FOGGY ? '🌫️' : wx && icon(wx) // no sun beside the fog
  const temps = wx && wx.tmin !== null && wx.tmax !== null ? `${temp(wx.tmin)}…${temp(wx.tmax)}°` : '–'
  const facts = [
    [rideOf(s.id) ? 'about' : 'time', formatHours(s.time_h)],
    ['long', `${s.km} km`],
    ...(s.sport && !s.ascent ? [] : [['up', `${s.ascent.toLocaleString('de-CH')} m`]]),
    ['temp.', temps],
    [(fit?.sky === FOGGY ? 'fog' : fit?.sky) || (wx ? 'weather' : 'no forecast'), mark || '–'],
  ]
  return <span className="suggest-facts">{facts.map(([what, value]) => <span key={what}><b>{whole(value)}</b> <span>{what}</span></span>)}</span>
}

/** count: how many cards, the warning of a bad day one of them; plusWarning: that one on top, as many hikes all the same */
export function SuggestCards({ suggests, hikes: stages, trails, trailKinds, rideKinds, rideIds, origin, numbers, weather: stageWeather, day, onSelect, onHover, count: cards, plusWarning = false }: SuggestCardsProps & { count: number; plusWarning?: boolean }) {
  const { outings: hikes, ways, own, weather, failed } = useOutings({ suggests, hikes: stages, trails, rideKinds, rideIds, weather: stageWeather, origin })
  const { fits: dayFits, tests } = useDayFits(true, hikes, { weather, day, ways: own })
  const fits = useMemo(() => dayFits && hikes && new Map(hikes.flatMap((s) => { const fit = dayFits.get(s.id); return fit ? [[s.id, sportFit(s, fit, tests.snow?.(s))] as const] : [] })), [dayFits, hikes, tests])
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), FORECAST_MS)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => () => onHover(null), [onHover])

  const ready = !!fits && tests.missing !== undefined && (!!weather || waited)
  const candidates = useMemo(() => (ready && hikes && fits ? pickHikes(hikes, fits, CANDIDATES, OTHERS) : null), [ready, hikes, fits])
  const status = useStatuses(candidates, numbers)
  const found = useMemo(() => {
    if (!candidates || !fits || !status) return null
    const picked = pickOpen(candidates, fits, status, cards)
    return picked.bad && plusWarning ? pickOpen(candidates, fits, status, cards + 1) : picked
  }, [candidates, fits, status, cards, plusWarning])
  const picked = found?.hikes ?? null
  const { views, waiting } = use3d(sheetLayout() ? null : picked, ways, SIZES.wide)
  const missing = tests.missing?.filter((m) => m !== 'snow' || picked?.some((s) => !!s.sport || !WINTER.includes(s.level))) ?? []
  const reasons = useMemo(() => (found?.bad && hikes && fits ? against(hikes, fits) : []), [found, hikes, fits])
  const unchecked = missing.filter((m) => m !== 'avalanches')
  const now = day === todayIso() ? 'today' : 'now' // the resorts say it only for today
  const pieces = usePieces(picked)
  const { many, one } = suggestWords(suggests, trailKinds)

  return (
    <>
      {!!picked?.length && missing.includes('avalanches') && (
        <p className="suggest-avalanche"><strong>Avalanche danger not known yet for this day.</strong> Check the <a href={BULLETIN_PAGE} target="_blank" rel="noopener noreferrer">SLF bulletin</a> before you go.</p>
      )}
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
                <p>{reasons.length > 0 ? `No really good ${one} that day: ${reasons.join(', ')}.` : `No really good ${one} is open that day.`} These are the best of the rest.</p>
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
                    {(s.what || WINTER.includes(s.level)) && <span className="muted">{s.what ?? levelLabel(s.level)}</span>}
                    {status?.get(s.id) === 'open' && <span className="trail-status open"><span className="trail-status-dot" aria-hidden="true" /> Open {now}</span>}
                    {WINTER.includes(s.level) && status?.get(s.id) !== 'open' && <span className="muted">Not known if open {now}</span>}
                    {!!fits?.get(s.id)?.warning && <span className="suggest-warned">{fits.get(s.id)?.warning === 2 ? 'Not advised' : 'Take care'}</span>}
                    {!!fits?.get(s.id)?.why && <span className="muted suggest-why">{fits.get(s.id)?.why}</span>}
                  </span>
                  <Facts hike={s} wx={dayFor(weather, s.id, day)} fit={fits?.get(s.id)} />
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">No open {one} of 1 to 6 hours to suggest. Try {suggests === 'rides' ? 'another day' : 'widening a filter or another day'}, or explore the map.</p>
        )
      ) : (
        <ol className="suggest-cards" aria-label={`Looking for good ${many}`} aria-busy="true">
          {Array.from({ length: cards }, (_, i) => <li key={i} className="suggest-empty" />)}
        </ol>
      )}
      {picked && unchecked.length > 0 && <p className="muted suggest-note">Not checked for this day: {unchecked.map((m) => CHECKED[m]).join(', ')}.</p>}
    </>
  )
}
