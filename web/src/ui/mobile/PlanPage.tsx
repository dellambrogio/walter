// The phone's Plan: where to, the day, the way there and back, and what speaks against it with the day ready to go. Four steps, the same for a hike, ride
// or ski trail; only the tabs and Back and Next go from one to another, and a hike picked in Where, on to Day. Without a hike yet, only the first two.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { LookButton } from '../suggest/OutingList'
import { X } from 'lucide-react'
import { hhmm } from '../../data_providers/sbb/clock'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { dayHours, type Weather } from '../../data_providers/meteoswiss/api'
import { dayFor, icon, temp } from '../../data_providers/meteoswiss/weather'
import { readyMap, type SharePicture } from '../../sharing/picture'
import { formatDayText, pictureFigures, shareLink } from '../../sharing/share'
import { MonthCalendar } from './MonthCalendar'
import { StationHint } from '../route/RoutePanel'
import { DayWarning, warningText } from '../route/DayWarning'
import { ShareIcon } from '../route/toolbarIcons'
import { useDayCheck, type DaySnow } from '../route/dayCheck'
import { useHours } from '../sections/useHours'
import { dayName, todayIso } from '../shared/dates'
import { formatHours } from '../shared/format'
import { sunPlace } from '../shared/sun'
import { useStopPicks } from '../shared/useStopPicks'
import { byTransit, dayDoing, type DayPlan } from '../trip/dayPlan'
import { CalendarButton } from '../trip/CalendarButton'
import { useOpenPlan } from '../trip/openPlan'
import { SbbLogo } from '../trip/SbbLogo'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { useNoTransit } from '../trip/useNoTransit'
import { CountryDays, useCountryWeather } from './CountryWeather'
import { GoWeather } from './GoWeather'
import { SwapButton } from './SwapButton'
import { WayPicture } from './WayPicture'
import type { SelectedTravel } from '../../selection/useSelectedTravel'
import { wayPicture, type PlannedWay } from '../../selection/plannedWay'
import type { PlanStep } from '../../selection/useSelectedHike'
import { useWayWeather } from './useWayWeather'
import { notify } from '../notification/notifications'

const STEPS = ['Where', 'Day', 'Travel', 'Go?'] as const
const LAST = STEPS.length - 1

type Props = {
  shown: boolean // the Plan's tab is open; else it's only kept, with the connections picked
  way: PlannedWay | null
  step: PlanStep
  onStep: (step: PlanStep) => void
  travel: SelectedTravel
  onDrop: () => void // nothing planned any more, the day kept
  onSwap: () => void // the other way round, the same day and step
  day: string // the hiking day; '' none
  onDay: (day: string) => void
  weather: Weather | null
  originName: string | null
  onSettings: () => void
  daySnow: DaySnow | 'none' | null
  onTrack: (track: TripTrack | null) => void
  onAll: () => void // to the whole list
  onSaved: () => void // to those saved
  savedCount: number
  many: string // hikes, rides, ski trails
  menu: ReactNode // the logo
  good: ReactNode // the suggested hikes
}

/** Travel and Go? are for a hike on a day */
const canOpen = (step: number, { way, day }: Pick<Props, 'way' | 'day'>) => step < 2 || (!!way && !!day)

export function PlanPage(props: Props) {
  const page = useRef<HTMLElement>(null)
  const shareRef = useRef<(() => void) | null>(null) // the day as Steps has it, for the button at the bottom
  const p = { ...props, step: props.way || props.step < 2 ? props.step : 0 }
  const { step, way } = p
  const key = way?.key
  useLayoutEffect(() => { page.current?.scrollTo(0, 0) }, [step, key]) // not as far down as the step before was
  return (
    <section ref={page} className="m-page m-plan" aria-label="Plan" hidden={!p.shown}>
      {way ? <Steps key={way.key} {...p} way={way} shareRef={shareRef} /> : <NoWay {...p} />}
      {/* only while it's seen: it loads the hikes' ways. Outside Steps, so that it stays as it is when one is picked */}
      {p.shown && step === 0 && <Where {...p} />}
      <div className="m-foot">
        <button type="button" className="m-second" disabled={step === 0} onClick={() => p.onStep((step - 1) as PlanStep)}>Back</button>
        {step === LAST
          ? <button key="share" type="button" className="m-main" onClick={() => shareRef.current?.()}><ShareIcon />Share the day</button>
          : <button key="next" type="button" className="m-main" disabled={!canOpen(step + 1, p)} onClick={() => p.onStep((step + 1) as PlanStep)}>Next</button>}
      </div>
    </section>
  )
}

const StepTabs = (p: Props) => (
  <ol className="m-steps">
    {STEPS.map((label, i) => (
      <li key={label}><button type="button" aria-current={i === p.step ? 'step' : undefined} className={i < p.step ? 'done' : undefined} disabled={!canOpen(i, p)} onClick={() => p.onStep(i as PlanStep)}>{label}</button></li>
    ))}
  </ol>
)

/** The title and what goes with it. On a phone the row at the top, there while the page scrolls, has Walter's logo (the menu) where Map and Hikes
    have it, and the title at its right. beside: what's right after the title's words */
const Title = ({ menu, title, beside }: { menu: ReactNode; title: string; beside?: ReactNode }) => menu ? (
  <div className="m-plan-bar"><div className="m-search short">{menu}</div><h2 title={title}>{title}</h2>{beside}</div>
) : <div className="m-list-head m-plan-top"><h2 title={title}>{title}</h2>{beside}</div>

/** The forecast's days, each with its weather at a hike; another day from the calendar */
function Days({ id, weather, day, onPick }: { id: string; weather: Weather | null; day: string; onPick: (day: string) => void }) {
  const days = weather?.dates.filter((d) => d >= todayIso()) ?? []
  const [other, setOther] = useState(false)
  return (
    <>
      <div className="m-days">
        {days.map((d) => {
          const wx = dayFor(weather, id, d)
          const [weekday, ...date] = dayName(d).split(' ')
          return (
            <button key={d} type="button" className="m-day" aria-pressed={d === day} onClick={() => onPick(d === day ? '' : d)}>
              <strong>{d === todayIso() ? 'Today' : weekday}</strong> <span>{date.join(' ')}</span>
              {wx && <span className="m-day-icon" aria-hidden="true">{icon(wx)}</span>}
              {wx && wx.tmin !== null && wx.tmax !== null && <b>{temp(wx.tmin)}…{temp(wx.tmax)}°</b>}
              {wx && wx.precip_mm !== null && <span>{wx.precip_mm < 0.1 ? 'dry' : `${wx.precip_mm.toFixed(1)} mm`}</span>}
            </button>
          )
        })}
      </div>
      {other || !days.length ? <MonthCalendar value={day} onChange={onPick} marked={days} /> : <button type="button" className="m-plain" onClick={() => setOther(true)}>Another day</button>}
    </>
  )
}

/** The forecast's days, each with a small map of the weather over Switzerland: where to go is still open */
function AnyDay({ weather, day, onPick }: { weather: Weather | null; day: string; onPick: (day: string) => void }) {
  const country = useCountryWeather()
  const days = (weather ?? country)?.dates.filter((d) => d >= todayIso()) ?? []
  const [other, setOther] = useState(false)
  return (
    <>
      <CountryDays weather={country} days={days} day={day} onPick={(d) => onPick(d === day ? '' : d)} />
      {other || !days.length ? <MonthCalendar value={day} onChange={onPick} marked={days} /> : <button type="button" className="m-plain" onClick={() => setOther(true)}>Another day</button>}
    </>
  )
}

/** Where to: three to choose from, whatever the day, or the whole list. One picked is what's planned, and Day comes next */
function Where({ good, onAll, onSaved, savedCount, many }: Props) {
  return (
    <>
      <div className="m-lists">
        <button type="button" className="m-second" onClick={onAll}>All {many}</button>
        {savedCount > 0 && <button type="button" className="m-second" onClick={onSaved}>Favourites</button>}
      </div>
      <div className="m-list-head m-suggested"><h3>Suggested {many}</h3><LookButton page="plan" /></div>
      {good}
    </>
  )
}

/** Without a hike yet: where to, or the day first */
function NoWay(p: Props) {
  return (
    <>
      <Title menu={p.menu} title={p.step === 1 ? 'When do you want to go?' : 'Where do you want to go?'} />
      <StepTabs {...p} />
      {p.step === 1 && (
        <>
          <p className="muted">The weather over Switzerland. Where you go, you pick in Where.</p>
          <AnyDay weather={p.weather} day={p.day} onPick={p.onDay} />
        </>
      )}
    </>
  )
}

const PICTURE_WORD = { hike: 'Hike', ride: 'Ride', ski: 'Skiing', sledge: 'Sledging' }
const NO_ENDS = { start: '', end: '' } // no stop is picked by hand there

/** The day's weather in a line */
const dayWeather = (wx: ReturnType<typeof dayFor>) => (!wx ? 'No forecast for this day yet' : [
  `${icon(wx)}${wx.tmin !== null && wx.tmax !== null ? ` ${temp(wx.tmin)}…${temp(wx.tmax)}°` : ''}`,
  wx.precip_mm !== null && (wx.precip_mm < 0.1 ? 'dry' : `${wx.precip_mm.toFixed(1)} mm`),
].filter(Boolean).join(' · '))

const clock = (iso: string) => iso.slice(11, 16)

function Steps(props: Props & { way: PlannedWay; shareRef: RefObject<(() => void) | null> }) {
  const { menu, way, step, travel, onDrop, onSwap, day, onDay, weather: hikesWeather, originName, onSettings, daySnow, onTrack, shareRef } = props
  const noTransit = useNoTransit()
  const { key, name, outing } = way
  const { start, end } = useStopPicks(way.ends ?? NO_ENDS)
  const connections = useCallback<FetchConnections>((date, pauseMin, backAfter, signal) => way.connections(date, pauseMin, backAfter, signal, { start, end }), [way, start, end])
  const weather = useWayWeather(way, hikesWeather)
  const wx = weather?.stages[way.id]
  const { check } = useDayCheck({
    planKey: key, wxDay: day, line: way.line, elevations: way.elevations, range: way.range, snow: daySnow, weather: wx ?? null, onSnow: way.onSnow, kind: way.kind, closuresLayer: way.closures,
  })
  const open = useOpenPlan(key)
  const [strip, setStrip] = useState<HTMLElement | null>(null)
  const plan = open?.plan ?? null
  const figures = `${way.kind === 'ride' ? '~' : ''}${formatHours(outing.time_h)} · ${outing.km} km${outing.ascent || way.elevations ? ` · ↑ ${outing.ascent.toLocaleString('de-CH')} m` : ''}`
  const date = dayName(day || todayIso())
  const dated = step > 1 || !!day
  const from = originName && !noTransit && !(plan && !byTransit(plan)) ? `from ${originName}` : null
  // From leaving home to being back; the hike's own times without trains
  const times = plan && `${plan.out ? clock(plan.out.depart) : hhmm(plan.hike.start)} – ${plan.back ? clock(plan.back.arrive) : hhmm(plan.hike.end)}`
  const file = useHours(wx?.point_key ?? null)
  const hours = file && wx && plan ? dayHours(file, wx, plan.day, { date: '', hour: 0 }) : [] // the whole day's, also those over
  const place = sunPlace(plan?.stops?.start ?? null, plan?.stops?.end ?? null)
  const inShort = dayWeather(wx ? dayFor(weather, way.id, day || todayIso()) : null)
  // What's over the steps, for the picture Share sends
  const warning = check && warningText(check)
  const picture: SharePicture = {
    ...wayPicture(way), ...pictureFigures({ km: outing.km, ...(outing.ascent || way.elevations ? { ascent: outing.ascent, descent: outing.descent } : {}) }), figures,
    day: plan ? {
      what: PICTURE_WORD[way.kind], warning: warning ? { bad: check.bad, text: warning } : null,
      date, times: times ?? '', from,
      day: plan.day, rides: [plan.out, plan.back], hours,
      hike: { start: plan.hike.start, end: plan.hike.end, lunch: { start: plan.hike.start + Math.floor(plan.hike.time_h * 30), minutes: plan.hike.lunch } },
      place,
    } : undefined, // without its times yet (no start station): the hike alone, the day in words beside it
  }
  useEffect(() => {
    shareRef.current = async () => {
      const done = await shareLink(`${name} · Walter`, way.link(window.location.href, day || todayIso()), formatDayText({ title: name, figures, date, times, from, warning }), picture)
      if (done === 'shared') return
      notify(done === 'copied' ? 'Link copied' : 'Couldn’t copy the link')
    }
  })
  // its map, ahead of the tap on Share
  useEffect(() => {
    if (step === LAST) void readyMap(wayPicture(way))
  }, [step, way])
  return (
    <>
      <Title menu={menu} title={name} beside={
        <>
          {step === 2 && way.swap && <SwapButton stage={{ ...outing, swapped: way.back }} onSwap={onSwap} />}
          <button type="button" className="m-icon m-plan-drop" aria-label={`Remove this ${way.what} from the plan`} title={`Remove this ${way.what}`} onClick={onDrop}><X size={20} aria-hidden="true" /></button>
        </>
      } />
      {/* in every step: the hike, its day and that day's weather, and the picture Share sends; Travel's planner draws the day by the hour in it (DayCards) */}
      <section className="m-summary m-overview" aria-label="Overview">
        <WayPicture key={key} way={way} />
        <div><strong>{dated ? date : 'No day yet'}</strong>{times && <strong>{times}</strong>}</div>
        {/* the strip has the weather by the hour, where there is one */}
        <div><span>{figures}</span>{dated && !hours.length && <span>{inShort}</span>}</div>
        <div className={dated && !plan && (originName || noTransit) && (!open || open.loading) ? 'm-strip-slot asking' : 'm-strip-slot'} ref={setStrip} />
      </section>
      <StepTabs {...props} />
      {step === 1 && (
        <>
          <h3>Which day?</h3>
          <Days id={way.id} weather={weather} day={day} onPick={onDay} />
        </>
      )}
      {/* kept through all the steps once there's a day: it holds the connections picked, and the day they make */}
      {dated && (
        <div className="m-travel" hidden={step !== 2}>
          {!originName && !noTransit && <StationHint onSettings={onSettings} />}
          {(originName || noTransit) && (
            <TripPlanner travel={travel} cards={{ strip }} planKey={key} stopsKey={`${start ?? ''}~${end ?? ''}`} hike={outing} color={way.color} fetchConnections={connections} date={day} originName={originName} onTrack={onTrack} weather={wx} />
          )}
        </div>
      )}
      {step === LAST && (
        <>
          <Ready plan={plan} way={way} loading={!!open?.loading} />
          {check && (
            <section className="m-go" aria-labelledby="go-check">
              <h3 id="go-check">Check</h3>
              <DayWarning check={check} list />
            </section>
          )}
          <GoWeather plan={plan} hours={hours} day={inShort} place={place} page={wx?.page ?? null} />
        </>
      )}
    </>
  )
}

function Ready({ plan, way, loading }: { plan: DayPlan | null; way: PlannedWay; loading: boolean }) {
  const onTrail = !!way.outing.name // named after itself, not from where to where
  const rows: { at: string; what: string; more?: string; kind: 'ride' | 'hike' | 'wait'; ticket?: { way: string; url: string | null } }[] = plan
    ? [
        ...(plan.out ? [{ at: clock(plan.out.depart), what: `Leave ${plan.origin}`, more: `to ${plan.startStop}, ${clock(plan.out.arrive)}`, kind: 'ride' as const, ticket: { way: 'there', url: plan.tickets?.out.app ?? null } }] : []),
        { at: hhmm(plan.hike.start), what: onTrail ? `Start ${dayDoing(way)}` : `Start in ${way.outing.from_name}`, more: `${formatHours(plan.hike.time_h)}${plan.hike.lunch ? `, and ${plan.hike.lunch} min for lunch` : ''}`, kind: 'hike' },
        { at: hhmm(plan.hike.end), what: onTrail ? `Finish ${dayDoing(way)}` : `Arrive in ${way.outing.to_name}`, more: plan.home?.end ? `you’re back at ${plan.origin}` : undefined, kind: 'wait' },
        ...(plan.back ? [{ at: clock(plan.back.depart), what: 'Head back', more: `from ${plan.endStop}`, kind: 'ride' as const, ticket: { way: 'back', url: plan.tickets?.back.app ?? null } }, { at: clock(plan.back.arrive), what: 'Home', kind: 'wait' as const }] : []),
      ]
    : []
  return (
    <section className="m-go" aria-labelledby="go-plan">
      <div className="m-go-head"><h3 id="go-plan">Day plan</h3><CalendarButton plan={plan} /></div>
      {plan ? (
        <ol className="m-timeline">
          {rows.map((r) => (
            <li key={r.what} className={r.kind}>
              <time>{r.at}</time>
              <span><strong>{r.what}</strong>{r.more && <span className="muted">{r.more}</span>}</span>
              {r.ticket?.url && <a className="m-ticket" href={r.ticket.url} target="_blank" rel="noreferrer" aria-label={`Ticket ${r.ticket.way}, at the SBB`}><SbbLogo />Ticket ↗</a>}
            </li>
          ))}
        </ol>
      ) : <p className="muted" role="status">{loading ? 'Asking the timetable…' : 'No times yet: pick a connection in Travel.'}</p>}
    </section>
  )
}
