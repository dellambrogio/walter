// Plan's suggested hikes: a few of the day's best (pickHikes.ts), in the list of Hikes (OutingList.tsx) with the day's weather. On a day without a good one the first item is a warning, the others the best of the rest

import { useEffect, useMemo, useState } from 'react'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { dayFor, icon, temp } from '../../data_providers/meteoswiss/weather'
import type { RideKind, TrailKind } from '../../data_providers/openstreetmap/api'
import { BULLETIN_PAGE } from '../../data_providers/slf/api'
import { CHECKED } from '../route/dayCheck'
import { todayIso } from '../shared/dates'
import { Sign } from '../route/DayWarning'
import { FOGGY, type DayFit } from '../search/bestForDay'
import { useDayFits } from '../search/useDayFits'
import type { ListedTrail } from '../trails/trailText'
import { WINTER } from '../shared/levels'
import { WhereOutline } from '../mobile/WhereMap'
import type { Fact } from './figures'
import { useAsCards } from './asCards'
import { OutingList } from './OutingList'
import { Figures } from './OutingRow'
import { against, pickHikes, pickOpen } from './pickHikes'
import { activityWord, sportFit, STRONG_GUST, suggestWords, type Outing, type Suggests } from './outing'
import { useOutings } from './useOutings'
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
  origin: { name: string; lon: number; lat: number } | null // the start station
  numbers: Record<string, string> | null // the winter trails' numbers, to ask whether they're open
  weather: Weather | null
  day: string
  onSelect: (picked: Outing) => void
  onHover: (id: string | null) => void
}

/** What the day is like there, a card's last line: the weather's sign, its lowest and highest temperature, the snow on the ground and strong gusts, each with its word as the figures above */
function DayFigures({ wx, fit, snowCm, gust }: { wx: ReturnType<typeof dayFor>; fit?: DayFit; snowCm: number | null | undefined; gust?: number }) {
  const foggy = fit?.sky === FOGGY
  const figures: Fact[] = [
    [foggy ? 'fog' : fit?.sky || (wx ? 'weather' : 'no forecast'), (foggy ? '🌫️' : wx && icon(wx)) || '–'], // no sun beside the fog
    ...(wx && wx.tmin !== null ? [['temp min', `${temp(wx.tmin)}°`] as Fact] : []),
    ...(wx && wx.tmax !== null ? [['temp max', `${temp(wx.tmax)}°`] as Fact] : []),
    ...(typeof snowCm === 'number' ? [['snow', `${Math.round(snowCm)} cm`] as Fact] : []),
    ...(gust !== undefined && gust >= STRONG_GUST ? [['gusts', `${Math.round(gust)} km/h`] as Fact] : []),
  ]
  return <Figures className="suggest-weather" of={figures} />
}

/** The reasons that aren't among the figures already */
const otherReasons = (why: string) => why.split(' · ').filter((w) => !/^(no snow|\d+ cm snow|gusts .*)$/.test(w)).join(' · ')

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
  const missing = tests.missing?.filter((m) => m !== 'snow' || picked?.some((s) => !!s.sport || !WINTER.includes(s.level))) ?? []
  const reasons = useMemo(() => (found?.bad && hikes && fits ? against(hikes, fits) : []), [found, hikes, fits])
  const unchecked = missing.filter((m) => m !== 'avalanches')
  const now = day === todayIso() ? 'today' : 'now' // the resorts say it only for today
  const asCards = useAsCards('plan')
  const { many, one } = suggestWords(suggests, trailKinds)

  return (
    <>
      <WhereOutline />
      {!!picked?.length && missing.includes('avalanches') && (
        <p className="suggest-avalanche"><strong>Avalanche danger not known yet for this day.</strong> Check the <a href={BULLETIN_PAGE} target="_blank" rel="noopener noreferrer">SLF bulletin</a> before you go.</p>
      )}
      {failed ? (
        <p className="muted">The {many} couldn’t be loaded. Try again later, or explore the map.</p>
      ) : picked ? (
        picked.length > 0 ? (
          <OutingList page="plan" outings={picked} ways={ways} from={origin?.name ?? null} onSelect={onSelect} onHover={onHover}
            first={found?.bad && (
              <li className="day-warning suggest-warning">
                <p className="day-warning-title">
                  <Sign /> Not a good day for {activityWord(hikes ?? picked)}
                </p>
                <p>{reasons.length > 0 ? `No really good ${one} that day: ${reasons.join(', ')}.` : `No really good ${one} is open that day.`} These are the best of the rest.</p>
              </li>
            )}
            foot={(s) => <DayFigures wx={dayFor(weather, s.id, day)} fit={fits?.get(s.id)} snowCm={tests.snow?.(s)} gust={s.gust} />}
            lines={(s) => {
              const fit = fits?.get(s.id)
              const open = status?.get(s.id) === 'open'
              const why = otherReasons(fit?.why ?? '')
              return (
                <>
                  {s.traits && <span className="muted">{s.traits}</span>}
                  {open && <span className="trail-status open"><span className="trail-status-dot" aria-hidden="true" /> Open {now}</span>}
                  {WINTER.includes(s.level) && !open && <span className="muted">Not known if open {now}</span>}
                  {!!fit?.warning && <span className="suggest-warned">{fit.warning === 2 ? 'Not advised' : 'Take care'}</span>}
                  {why && <span className="muted suggest-why">{why}</span>}
                </>
              )
            }} />
        ) : (
          <p className="muted">No open {one} of 1 to 6 hours to suggest. Try {suggests === 'rides' ? 'another day' : 'widening a filter or another day'}, or explore the map.</p>
        )
      ) : (
        <ol className={asCards ? 'm-list-cards' : 'm-list-cards suggest-rows'} aria-label={`Looking for good ${many}`} aria-busy="true">
          {Array.from({ length: cards }, (_, i) => <li key={i} className="suggest-empty" />)}
        </ol>
      )}
      {picked && unchecked.length > 0 && <p className="muted suggest-note">Not checked for this day: {unchecked.map((m) => CHECKED[m]).join(', ')}.</p>}
    </>
  )
}
