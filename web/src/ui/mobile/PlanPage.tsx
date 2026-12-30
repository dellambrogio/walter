// The phone's Plan: the day, the way there and back, what speaks against it, and the day ready to go. Four steps for a hike picked in Map or
// Hikes; without one, the day first, then the good hikes for it.

import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { fetchLineConnections } from '../../data_providers/sbb/api'
import { hhmm } from '../../data_providers/sbb/clock'
import { stageKey, type StageDetail, type StageSummary } from '../../data_providers/swissmobility/api'
import { toWgs84 } from '../../data_providers/swisstopo/geo'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { dayFor, icon, temp } from '../../data_providers/meteoswiss/weather'
import { shareLink } from '../../sharing/share'
import { stageEnds } from '../../storage/stopPicks'
import { MonthCalendar } from '../dock/MonthCalendar'
import { StationHint } from '../route/RoutePanel'
import { DayWarning } from '../route/DayWarning'
import { useDayCheck, type DaySnow } from '../route/dayCheck'
import { WeatherSection } from '../sections/WeatherSection'
import { CloseIcon } from '../shared/CloseIcon'
import { dayName, todayIso } from '../shared/dates'
import { hikeLink } from './hikeLink'
import { formatHours } from '../shared/format'
import { levelColor, WINTER } from '../shared/levels'
import { useStopPicks } from '../shared/useStopPicks'
import { CalendarButton } from '../trip/CalendarButton'
import type { DayPlan } from '../trip/calendar'
import { useOpenPlan } from '../trip/openPlan'
import { TicketLink } from '../trip/TicketLink'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { useNoTransit } from '../trip/useNoTransit'
import { SwapButton } from './SwapButton'
import type { PlanStep } from './usePlannedHike'

const STEPS = ['Day', 'Travel', 'Check', 'Ready'] as const

type Props = {
  shown: boolean // the Plan's tab is open; else it's only kept, with the connections picked
  stage: StageDetail | null
  step: PlanStep
  onStep: (step: PlanStep) => void
  onDrop: () => void
  onSwap: () => void // the other way round, the same day and step
  day: string // the hiking day; '' none
  onDay: (day: string) => void
  weather: Weather | null
  stages: StageSummary[] | null
  originName: string | null
  onSettings: () => void
  daySnow: DaySnow | 'none' | null
  onTrack: (track: TripTrack | null) => void
  onShow: () => void // the hike on the map
  onSaved: () => void // to those saved
  savedCount: number
  many: string // hikes, rides, ski trails
  good: (count: number) => ReactNode // the good hikes for the day
}

export function PlanPage(p: Props) {
  return (
    <section className="m-page m-plan" aria-label="Plan" hidden={!p.shown}>
      {p.stage ? <Steps key={stageKey(p.stage)} {...p} stage={p.stage} /> : <Suggest {...p} />}
    </section>
  )
}

/** The forecast's days, each with its weather at a hike; another day from the calendar */
function Days({ id, weather, day, onPick }: { id: string | null; weather: Weather | null; day: string; onPick: (day: string) => void }) {
  const days = weather?.dates.filter((d) => d >= todayIso()) ?? []
  const [other, setOther] = useState(false)
  return (
    <>
      {days.map((d) => {
        const wx = id ? dayFor(weather, id, d) : null
        return (
          <button key={d} type="button" className="m-day" aria-pressed={d === day} onClick={() => onPick(d)}>
            {wx && <span className="m-day-icon" aria-hidden="true">{icon(wx)}</span>}
            <span><strong>{d === todayIso() ? 'Today' : dayName(d)}</strong>{wx && <span className="muted">{[wx.precip_mm !== null && (wx.precip_mm < 0.1 ? 'dry' : `${wx.precip_mm.toFixed(1)} mm`), wx.tmin !== null && wx.tmax !== null && `${temp(wx.tmin)}…${temp(wx.tmax)} °C`].filter(Boolean).join(' · ')}</span>}</span>
          </button>
        )
      })}
      {other || !days.length ? <MonthCalendar value={day} onChange={onPick} marked={days} /> : <button type="button" className="m-plain" onClick={() => setOther(true)}>Another day</button>}
    </>
  )
}

/** Without a hike yet */
function Suggest({ day, onDay, weather, stages, originName, good, onSaved, savedCount, many }: Props) {
  const [picked, setPicked] = useState(false)
  const [count, setCount] = useState(3)
  // The weather near home, by the hike nearest to the start station
  const near = useMemo(() => (originName && stages ? stages.reduce<StageSummary | null>((a, b) => (b.station_km !== null && (!a || b.station_km < a.station_km!) ? b : a), null) : null), [stages, originName])
  if (!picked)
    return (
      <>
        <h2>When do you want to go?</h2>
        <p className="muted">Pick a day, and Walter suggests {many} for it.{near && ` The weather is ${originName}’s.`}</p>
        <Days id={near?.id ?? null} weather={weather} day={day} onPick={(d) => { onDay(d); setPicked(true); setCount(3) }} />
        {savedCount > 0 && <button type="button" className="m-plain" onClick={onSaved}>Or start from a favourite</button>}
      </>
    )
  return (
    <>
      <div className="m-list-head"><h2>Good {many} for {dayName(day || todayIso())}</h2><button type="button" className="m-plain" onClick={() => setPicked(false)}>Change day</button></div>
      {good(count)}
      {count < 9 && <button type="button" className="m-second" onClick={() => setCount(count + 3)}>Show more</button>}
    </>
  )
}

function Steps({ stage, step, onStep, onDrop, onSwap, day, onDay, weather, originName, onSettings, daySnow, onTrack, onShow }: Props & { stage: StageDetail }) {
  const noTransit = useNoTransit()
  const key = stageKey(stage)
  const { start, end } = useStopPicks(stageEnds(stage.id, !!stage.swapped))
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) => fetchLineConnections(stage.start, stage.end, stage.time_h, date, pauseMin, backAfter, signal, { picks: { start, end } }),
    [stage.start, stage.end, stage.time_h, start, end],
  )
  const line = useMemo(() => stage.line.map(toWgs84), [stage.line])
  const { check } = useDayCheck({ planKey: key, wxDay: day, line, elevations: stage.profile.elevations, snow: daySnow, onSnow: WINTER.includes(stage.route.level) })
  const open = useOpenPlan()
  const plan = open?.key === key ? open.plan : null
  const wx = weather?.stages[stage.id]
  const name = stage.from_name === stage.to_name ? stage.route.name : `${stage.from_name} → ${stage.to_name}`
  const next = (label: string) => (
    <div className="m-foot">
      <button type="button" className="m-second" onClick={() => onStep((step - 1) as PlanStep)}>Back</button>
      <button type="button" className="m-main" onClick={() => onStep((step + 1) as PlanStep)}>{label}</button>
    </div>
  )
  return (
    <>
      <div className="m-list-head"><h2>{name}</h2>{step === 1 && <SwapButton stage={stage} onSwap={onSwap} />}<button type="button" className="close pill" aria-label="Drop this plan" onClick={onDrop}><CloseIcon /></button></div>
      <p className="muted">{formatHours(stage.time_h)} · {stage.km} km · ↑ {stage.ascent.toLocaleString('de-CH')} m</p>
      <ol className="m-steps">
        {STEPS.map((label, i) => (
          <li key={label}><button type="button" aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : undefined} disabled={i > 0 && step === 0} onClick={() => onStep(i as PlanStep)}>{label}</button></li>
        ))}
      </ol>
      {step === 0 && (
        <>
          <h3>Which day?</h3>
          <Days id={stage.id} weather={weather} day={day} onPick={(d) => { onDay(d); onStep(1) }} />
        </>
      )}
      {/* kept through the steps after the day: it holds the connections picked, and the day they make */}
      {step > 0 && (
        <div className="m-travel" hidden={step !== 1}>
          <p className="m-when">{dayName(day || todayIso())}{originName && !noTransit && ` · from ${originName}`} <button type="button" className="m-plain" onClick={onSettings}>Change</button></p>
          {!originName && !noTransit && <StationHint onSettings={onSettings} />}
          {(originName || noTransit) && (
            <TripPlanner planKey={key} stopsKey={`${start ?? ''}~${end ?? ''}`} hike={stage} color={levelColor(stage.route.level)} fetchConnections={connections} date={day} originName={originName} onTrack={onTrack} weather={wx} />
          )}
          {next('Next')}
        </div>
      )}
      {step === 2 && (
        <>
          <DayWarning check={check} />
          {wx && weather && <WeatherSection weather={wx} dates={weather.dates} highlight={day} onDay={onDay} time={null} />}
          {!wx && <p className="muted">No forecast for this hike yet.</p>}
          {next(check?.reasons.length ? 'Go on anyway' : 'Next')}
        </>
      )}
      {step === 3 && (
        <>
          <Ready plan={plan} stage={stage} name={name} day={day || todayIso()} loading={!!open?.loading} warned={!!check?.reasons.length} onCheck={() => onStep(2)} />
          <button type="button" className="m-plain" onClick={onShow}>See the hike on the map</button>
        </>
      )}
    </>
  )
}

const clock = (iso: string) => iso.slice(11, 16)

function Ready({ plan, stage, name, day, loading, warned, onCheck }: { plan: DayPlan | null; stage: StageDetail; name: string; day: string; loading: boolean; warned: boolean; onCheck: () => void }) {
  const [note, setNote] = useState<string | null>(null)
  const share = async () => {
    const done = await shareLink(`${name} · Walter`, hikeLink(stage, window.location.href, day))
    if (done !== 'shared') setNote(done === 'copied' ? 'Link copied' : 'Couldn’t copy the link')
  }
  const rows: { at: string; what: string; more?: string; kind: 'ride' | 'hike' | 'wait' }[] = plan
    ? [
        ...(plan.out ? [{ at: clock(plan.out.depart), what: `Leave ${plan.origin}`, more: `to ${plan.startStop}, ${clock(plan.out.arrive)}`, kind: 'ride' as const }] : []),
        { at: hhmm(plan.hike.start), what: `Start in ${stage.from_name}`, more: `${formatHours(plan.hike.time_h)}${plan.hike.lunch ? `, and ${plan.hike.lunch} min for lunch` : ''}`, kind: 'hike' },
        { at: hhmm(plan.hike.end), what: `Arrive in ${stage.to_name}`, kind: 'wait' },
        ...(plan.back ? [{ at: clock(plan.back.depart), what: 'Head back', more: `from ${plan.endStop}`, kind: 'ride' as const }, { at: clock(plan.back.arrive), what: 'Home', kind: 'wait' as const }] : []),
      ]
    : []
  return (
    <>
      <h3>{dayName(day)}</h3>
      {warned && <button type="button" className="m-warned" onClick={onCheck}>Something speaks against this day. See Check.</button>}
      {plan ? (
        <ol className="m-timeline">
          {rows.map((r) => <li key={r.what} className={r.kind}><time>{r.at}</time><span><strong>{r.what}</strong>{r.more && <span className="muted">{r.more}</span>}</span></li>)}
        </ol>
      ) : <p className="muted" role="status">{loading ? 'Asking the timetable…' : 'No times yet: pick a connection in Travel.'}</p>}
      <CalendarButton plan={plan} />
      <div className="m-actions">
        {plan?.tickets && <><span className="m-ticket">There <TicketLink href={plan.tickets.out.app} /></span><span className="m-ticket">Back <TicketLink href={plan.tickets.back.app} /></span></>}
        <button type="button" className="m-second" onClick={share}>{note ?? 'Share'}</button>
      </div>
    </>
  )
}
