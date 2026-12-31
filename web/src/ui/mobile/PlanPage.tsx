// The phone's Plan: the day, the way there and back, what speaks against it, and the day ready to go. Four steps for a hike, ride or ski trail picked on
// the map or in its list, the same for each; without one, the day first, then the good ones for it.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { LookButton } from '../suggest/OutingList'
import { ChevronDown, ChevronRight, Map as MapIcon } from 'lucide-react'
import { hhmm } from '../../data_providers/sbb/clock'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { dayHours, type Weather } from '../../data_providers/meteoswiss/api'
import { dayFor, icon, temp } from '../../data_providers/meteoswiss/weather'
import { readyMap, type SharePicture } from '../../sharing/picture'
import { pictureFigures, shareLink } from '../../sharing/share'
import { MonthCalendar } from '../dock/MonthCalendar'
import { StationHint } from '../route/RoutePanel'
import { DayWarning, Sign, warningText } from '../route/DayWarning'
import { ShareIcon } from '../route/toolbarIcons'
import { useDayCheck, type DaySnow } from '../route/dayCheck'
import { useHours } from '../sections/useHours'
import { dayName, todayIso } from '../shared/dates'
import { formatHours } from '../shared/format'
import { sunPlace } from '../shared/sun'
import { useStopPicks } from '../shared/useStopPicks'
import { byTransit, dayDoing, type DayPlan } from '../trip/calendar'
import { useOpenPlan } from '../trip/openPlan'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { useNoTransit } from '../trip/useNoTransit'
import { CountryWeather, useCountryWeather } from './CountryWeather'
import { DayButtons } from './DayButtons'
import { SwapButton } from './SwapButton'
import { WayWeather } from './WayWeather'
import { wayPicture, type PlannedWay } from './plannedWay'
import type { PlanStep } from './usePlannedWay'
import { useWayWeather } from './useWayWeather'
import { notify } from '../notification/notifications'

const STEPS = ['Day', 'Travel', 'Check', 'Ready'] as const

type Props = {
  shown: boolean // the Plan's tab is open; else it's only kept, with the connections picked
  way: PlannedWay | null
  step: PlanStep
  onStep: (step: PlanStep) => void
  onDrop: () => void
  onSwap: () => void // the other way round, the same day and step
  day: string // the hiking day; '' none
  onDay: (day: string) => void
  weather: Weather | null
  originName: string | null
  onSettings: () => void
  daySnow: DaySnow | 'none' | null
  onTrack: (track: TripTrack | null) => void
  onShow: () => void // the hike on the map
  onSaved: () => void // to those saved
  savedCount: number
  many: string // hikes, rides, ski trails
  menu: ReactNode // the logo
  good: ReactNode // the good hikes for the day
}

export function PlanPage(p: Props) {
  const page = useRef<HTMLElement>(null)
  const toTop = useCallback(() => { page.current?.scrollTo(0, 0) }, [])
  return (
    <section ref={page} className="m-page m-plan" aria-label="Plan" hidden={!p.shown}>
      {p.way ? <Steps key={p.way.key} {...p} way={p.way} /> : <Suggest {...p} toTop={toTop} />}
    </section>
  )
}

/** The title and what goes with it. On a phone the row at the top, there while the page scrolls, has Walter's logo (the menu) where Map and Hikes
    have it and the buttons at its right; the title has a line of its own under it. beside: what's right after the title's words */
const Title = ({ menu, title, beside, children }: { menu: ReactNode; title: string; beside?: ReactNode; children?: ReactNode }) => menu ? (
  <>
    <div className="m-plan-bar"><div className="m-search short">{menu}</div>{children}</div>
    <div className="m-plan-title"><h2>{title}</h2>{beside}</div>
  </>
) : <div className="m-list-head m-plan-top"><h2>{title}</h2>{beside}{children}</div>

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
            <button key={d} type="button" className="m-day" aria-pressed={d === day} onClick={() => onPick(d)}>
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
function CountryDays({ weather, day, onPick }: { weather: Weather | null; day: string; onPick: (day: string) => void }) {
  const country = useCountryWeather()
  const days = (weather ?? country)?.dates.filter((d) => d >= todayIso()) ?? []
  const [other, setOther] = useState(false)
  return (
    <>
      <div className="m-country-days">
        {days.map((d) => (
          <button key={d} type="button" className="m-country-day" aria-pressed={d === day} onClick={() => onPick(d)}>
            <strong>{d === todayIso() ? 'Today' : dayName(d)}</strong>
            <CountryWeather weather={country} day={d} />
          </button>
        ))}
      </div>
      {other || !days.length ? <MonthCalendar value={day} onChange={onPick} marked={days} /> : <button type="button" className="m-plain" onClick={() => setOther(true)}>Another day</button>}
    </>
  )
}

/** Without a hike yet */
function Suggest({ menu, day, onDay, weather, good, onSaved, savedCount, many, toTop }: Props & { toTop: () => void }) {
  const [picked, setPicked] = useState(false)
  useLayoutEffect(toTop, [picked, toTop]) // not as far down as the days were
  const date = dayName(day || todayIso())
  if (!picked)
    return (
      <>
        <Title menu={menu} title="When do you want to go?" />
        <p className="muted">Pick a day, and Walter suggests {many} for it.</p>
        <CountryDays weather={weather} day={day} onPick={(d) => { onDay(d); setPicked(true) }} />
        {savedCount > 0 && <button type="button" className="m-plain" onClick={onSaved}>Or start from a favourite</button>}
      </>
    )
  return (
    <>
      <Title menu={menu} title={`Suggested ${many}`}><LookButton page="plan" /><button type="button" className="m-second m-plan-day" aria-label={`${date}: change the day`} onClick={() => setPicked(false)}>{date}<ChevronDown size={18} aria-hidden="true" /></button></Title>
      {good}
    </>
  )
}

const PICTURE_WORD = { hike: 'Hike', ride: 'Ride', ski: 'Skiing', sledge: 'Sledging' }
const NO_ENDS = { start: '', end: '' } // no stop is picked by hand there

const clock = (iso: string) => iso.slice(11, 16)

function Steps({ menu, way, step, onStep, onDrop, onSwap, day, onDay, weather: hikesWeather, originName, onSettings, daySnow, onTrack, onShow }: Props & { way: PlannedWay }) {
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
  const dated = step > 0 || !!day
  const from = originName && !noTransit && !(plan && !byTransit(plan)) ? `from ${originName}` : null
  // From leaving home to being back; the hike's own times without trains
  const times = plan && `${plan.out ? clock(plan.out.depart) : hhmm(plan.hike.start)} – ${plan.back ? clock(plan.back.arrive) : hhmm(plan.hike.end)}`
  const file = useHours(wx?.point_key ?? null)
  const hours = file && wx && plan ? dayHours(file, wx, plan.day, { date: '', hour: 0 }) : [] // the whole day's, also those over
  // What's over the steps, for the picture Share sends
  const warning = check && warningText(check)
  const picture: SharePicture | null = plan && {
    ...wayPicture(way), ...pictureFigures({ km: outing.km, ...(outing.ascent || way.elevations ? { ascent: outing.ascent, descent: outing.descent } : {}) }), figures,
    day: {
      what: PICTURE_WORD[way.kind], warning: warning ? { bad: check.bad, text: warning } : null,
      date, times: times ?? '', from,
      day: plan.day, rides: [plan.out, plan.back], hours,
      hike: { start: plan.hike.start, end: plan.hike.end, lunch: { start: plan.hike.start + Math.floor(plan.hike.time_h * 30), minutes: plan.hike.lunch } },
      place: sunPlace(plan.stops?.start ?? null, plan.stops?.end ?? null),
    },
  }
  // its map, ahead of the tap on Share
  useEffect(() => {
    if (step === 3) void readyMap(wayPicture(way))
  }, [step, way])
  const next = (label: string) => (
    <div className="m-foot">
      <button type="button" className="m-second" onClick={() => onStep((step - 1) as PlanStep)}>Back</button>
      <button type="button" className="m-main" onClick={() => onStep((step + 1) as PlanStep)}>{label}</button>
    </div>
  )
  return (
    <>
      <Title menu={menu} title={name} beside={step === 1 && way.swap && <SwapButton stage={{ ...outing, swapped: way.back }} onSwap={onSwap} />}>
        <button type="button" className="m-second m-plan-change" onClick={onDrop}>Change {way.kind === 'hike' || way.kind === 'ride' ? way.kind : 'trail'}</button>
      </Title>
      {!dated ? <p className="muted">{figures}</p> : (
        // the day in short, through all the steps once there's a day, and the picture Share sends; Travel's planner draws the overview in it (DayCards)
        <section className="m-summary" aria-label="Your day">
          <div><strong>{date}</strong>{times && <strong>{times}</strong>}</div>
          <div><span>{figures}</span>{from && <span>{from}</span>}</div>
          <div className={!plan && (originName || noTransit) && (!open || open.loading) ? 'm-strip-slot asking' : 'm-strip-slot'} ref={setStrip} />
        </section>
      )}
      <ol className="m-steps">
        {STEPS.map((label, i) => (
          <li key={label}><button type="button" aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : undefined} disabled={i > 0 && !day} onClick={() => onStep(i as PlanStep)}>{label}</button></li>
        ))}
      </ol>
      {step === 0 && (
        <>
          <h3>Which day?</h3>
          <Days id={way.id} weather={weather} day={day} onPick={(d) => { onDay(d); onStep(1) }} />
        </>
      )}
      {/* kept through all the steps once there's a day: it holds the connections picked, and the day they make */}
      {dated && (
        <div className="m-travel" hidden={step !== 1}>
          {!originName && !noTransit && <StationHint onSettings={onSettings} />}
          {(originName || noTransit) && (
            <TripPlanner cards={{ strip }} planKey={key} stopsKey={`${start ?? ''}~${end ?? ''}`} hike={outing} color={way.color} fetchConnections={connections} date={day} originName={originName} onTrack={onTrack} weather={wx} />
          )}
          {next('Next')}
        </div>
      )}
      {step === 2 && (
        <>
          <DayWarning check={check} list />
          <WayWeather hours={plan ? hours.filter((h) => (h.hour + 1) * 60 > plan.hike.start && h.hour * 60 < plan.hike.end) : []} day={wx?.days[weather?.dates.indexOf(day || todayIso()) ?? -1]} />
          {next(check?.reasons.length ? 'Go on anyway' : 'Next')}
        </>
      )}
      {step === 3 && (
        <>
          <Ready plan={plan} picture={picture} way={way} day={day || todayIso()} loading={!!open?.loading} warned={!!check?.reasons.length} onCheck={() => onStep(2)} onShow={onShow} />
        </>
      )}
    </>
  )
}

function Ready({ plan, picture, way, day, loading, warned, onCheck, onShow }: { plan: DayPlan | null; picture: SharePicture | null; way: PlannedWay; day: string; loading: boolean; warned: boolean; onCheck: () => void; onShow: () => void }) {
  const share = async () => {
    const done = await shareLink(`${way.name} · Walter`, way.link(window.location.href, day), undefined, picture)
    if (done === 'shared') return
    notify(done === 'copied' ? 'Link copied' : 'Couldn’t copy the link')
  }
  const onTrail = !!way.outing.name // named after itself, not from where to where
  const rows: { at: string; what: string; more?: string; kind: 'ride' | 'hike' | 'wait' }[] = plan
    ? [
        ...(plan.out ? [{ at: clock(plan.out.depart), what: `Leave ${plan.origin}`, more: `to ${plan.startStop}, ${clock(plan.out.arrive)}`, kind: 'ride' as const }] : []),
        { at: hhmm(plan.hike.start), what: onTrail ? `Start ${dayDoing(way)}` : `Start in ${way.outing.from_name}`, more: `${formatHours(plan.hike.time_h)}${plan.hike.lunch ? `, and ${plan.hike.lunch} min for lunch` : ''}`, kind: 'hike' },
        { at: hhmm(plan.hike.end), what: onTrail ? `Finish ${dayDoing(way)}` : `Arrive in ${way.outing.to_name}`, more: plan.home?.end ? `you’re back at ${plan.origin}` : undefined, kind: 'wait' },
        ...(plan.back ? [{ at: clock(plan.back.depart), what: 'Head back', more: `from ${plan.endStop}`, kind: 'ride' as const }, { at: clock(plan.back.arrive), what: 'Home', kind: 'wait' as const }] : []),
      ]
    : []
  return (
    <>
      {warned && <button type="button" className="m-warned" onClick={onCheck}><Sign /><span>Take care that day: see Check</span><ChevronRight size={20} aria-hidden="true" /></button>}
      {plan ? (
        <ol className="m-timeline">
          {rows.map((r) => <li key={r.what} className={r.kind}><time>{r.at}</time><span><strong>{r.what}</strong>{r.more && <span className="muted">{r.more}</span>}</span></li>)}
        </ol>
      ) : <p className="muted" role="status">{loading ? 'Asking the timetable…' : 'No times yet: pick a connection in Travel.'}</p>}
      <DayButtons plan={plan}>
        <button type="button" className="m-second" onClick={onShow}><MapIcon size={18} aria-hidden="true" />Show on the map</button>
        <button type="button" className="m-main" onClick={share}><ShareIcon />Share the day</button>
      </DayButtons>
    </>
  )
}
