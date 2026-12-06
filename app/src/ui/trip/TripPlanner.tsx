import { Section } from '../sections/Section'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { loadLunch, LUNCH_OPTIONS, onLunchChange } from '../../storage/store'
import { formatHours } from '../shared/format'
import type { Connections, Stop, Trip } from '../../data_providers/sbb/api'
import { fetchTripTrack, hasTrackKey, type TripTrack } from '../../data_providers/opentransportdata/api'
import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { PlanCalendar } from './PlanCalendar'
import { isPhone } from '../shared/platform'
import { TripLegs } from './TripLegs'
import { downloadIcs, googleCalendarLink, googleTip, icsTip, type DayPlan } from './calendar'

const time = (iso: string) => iso.slice(11, 16) // the API sends Swiss local time
const hoursBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 3_600_000
const changes = (n: number) => (n === 0 ? 'direct' : n === 1 ? '1 change' : `${n} changes`)
const tripKey = (t: Trip) => `${t.depart}/${t.arrive}`
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The coming Saturday (today if it is one) */
function nextSaturday(): string {
  const d = new Date()
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7))
  return iso(d)
}

/** What the day is planned around: a SchweizMobil stage or one of My Hikes */
export type PlanHike = { from_name: string; to_name: string; km: number; ascent: number; descent: number; time_h: number; name?: string } // name: one of My Hikes'
export type FetchConnections = (date: string, pauseMin: number, backAfter: string | null, signal: AbortSignal) => Promise<Connections>

type Props = {
  planKey: string // e.g. "stage:1.05", or one of My Hikes' start, end and time
  hike: PlanHike
  fetchConnections: FetchConnections
  date: string
  originName: string
  onConnections?: (data: Connections | null) => void // e.g. to show the stops on the map
  onDate?: (day: string) => void // the date picked here becomes the hiking day everywhere; without it, it holds only here
  onTrack?: (track: TripTrack | null) => void // the picked connections' line there and back, for the map
  onPlan?: (plan: DayPlan | null) => void // the day for the calendar, to put it in elsewhere (the stage panel's toolbar); without it, the Plan has its own buttons
}

/**
 * Live connections for a date (the weather day if one is picked, else next Saturday), and the day they
 * make: pick a connection there and one back, the plan overview shows trip, hike and trip home.
 * Picking a later connection there searches the way back again from the new finish time.
 */
export function TripPlanner({ planKey, hike, fetchConnections, date, originName, onConnections, onDate, onTrack, onPlan }: Props) {
  // On a touch screen the SBB logo opens the SBB Mobile app (or a page that offers it), elsewhere sbb.ch
  const phone = isPhone()
  const [today] = useState(() => iso(new Date()))
  const [saturday] = useState(nextSaturday)
  // A date typed here holds until the weather day changes
  const [typed, setTyped] = useState<{ for: string; day: string } | null>(null)
  const day = typed?.for === date ? typed.day : date || saturday
  // Choices are kept per plan and day, so moving on to another one starts from the defaults again
  const [choice, setChoice] = useState<{ for: string; out?: string; back?: string; backAfter?: string }>({ for: '' })
  const [result, setResult] = useState<{ key: string; data: Connections | null; error: string | null } | null>(null)
  // The lunch break from the settings, unless another one is picked here for this plan
  const defaultLunch = useSyncExternalStore(onLunchChange, loadLunch)
  const [pickedLunch, setLunch] = useState<{ for: number; minutes: number } | null>(null)
  const lunch = pickedLunch?.for === defaultLunch ? pickedLunch.minutes : defaultLunch

  const scope = `${planKey}/${day}`
  const picked = choice.for === scope ? choice : { for: scope }
  const key = `${scope}/${lunch}/${picked.backAfter ?? ''}`
  useEffect(() => {
    const controller = new AbortController()
    fetchConnections(day, lunch, picked.backAfter ?? null, controller.signal)
      .then((data) => setResult({ key, data, error: null }))
      .catch((e: Error) => e.name !== 'AbortError' && setResult({ key, data: null, error: e.message }))
    return () => controller.abort()
  }, [fetchConnections, day, lunch, picked.backAfter, key])

  // While the way back is searched again, keep showing this plan and day's last answer
  const current = result?.key.startsWith(`${scope}/`) ? result : null
  const data = current?.data ?? null
  useEffect(() => onConnections?.(data), [onConnections, data])
  const out = data?.out.find((t) => tripKey(t) === picked.out) ?? data?.out[0] ?? null
  // Same sum as the server's default (connections.finish_time): walk to the start, hike, walk to the stop
  const startWalk = data?.start_stop?.walk_min ?? 0
  const endWalk = data?.end_stop?.walk_min ?? 0
  const hikeMinutes = Math.floor(hike.time_h * 60)
  const hikeStart = out ? minutesOf(out.arrive, day) + startWalk : null
  const hikeEnd = hikeStart === null ? null : hikeStart + hikeMinutes + lunch
  const back = data?.back.find((t) => tripKey(t) === picked.back) ?? data?.back[0] ?? null

  // Another connection there, or another lunch break, moves the finish: the ways back are searched again
  const readyAfter = (t: Trip, pause: number) => hhmm(minutesOf(t.arrive, day) + startWalk + hikeMinutes + pause + endWalk)
  const pickOut = (t: Trip) => setChoice({ for: scope, out: tripKey(t), backAfter: readyAfter(t, lunch) })
  const changeLunch = (minutes: number) => {
    setLunch({ for: defaultLunch, minutes })
    // Without a picked connection there, the server works out the finish from the first one itself
    if (picked.out && out) setChoice({ for: scope, out: picked.out, backAfter: readyAfter(out, minutes) })
  }
  const pickBack = (t: Trip) => setChoice({ ...picked, back: tripKey(t) })
  useTripTrack(out, back, data?.start_stop ?? null, data?.end_stop ?? null, onTrack)
  const href = typeof location === 'undefined' ? '' : location.href
  const { name: hikeName, from_name: fromName, to_name: toName, time_h: hikeH } = hike
  const plan = useMemo<DayPlan | null>(
    () =>
      data && out && hikeStart !== null && hikeEnd !== null
        ? {
            day,
            title: `Hike: ${hikeName || `${fromName} → ${toName}`}`,
            origin: originName,
            startStop: data.start_stop?.name ?? fromName,
            endStop: data.end_stop?.name ?? toName,
            out,
            back,
            hike: { start: hikeStart, end: hikeEnd, lunch, time_h: hikeH },
            readyAt: hikeEnd + endWalk,
            url: href,
          }
        : null,
    // the hike's values, not the object: My Hikes makes a new one each render
    [data, out, back, hikeStart, hikeEnd, day, hikeName, fromName, toName, hikeH, originName, lunch, endWalk, href],
  )
  useEffect(() => onPlan?.(plan), [onPlan, plan])
  useEffect(() => () => onPlan?.(null), [onPlan]) // no plan once the panel is gone
  return (
    <>
      <Section className="travel connections" title="Connections">
        {data && (
          <>
            <Direction
              from={originName}
              to={data.start_stop?.name ?? 'start'}
              trips={data.out}
              selected={out}
              onPick={pickOut}
              sbb={phone ? data.sbb_app_out : data.sbb_out}
              missing={data.start_stop ? 'No connection that morning' : 'No stop within 1.5 km of the start'}
              lift={data.start_stop?.lift}
              liftNote="to the start"
            />
            <Direction
              from={data.end_stop?.name ?? 'end'}
              to={originName}
              trips={data.back}
              selected={back}
              onPick={pickBack}
              sbb={phone ? data.sbb_app_back : data.sbb_back}
              missing={data.end_stop ? 'No connection back after the hike' : 'No stop within 1.5 km of the end'}
              lift={data.end_stop?.lift}
              liftNote="from the end"
            />
          </>
        )}
      </Section>

      <Section
        className="plan"
        title="Plan"
      >
        <div className="plan-grid">
          <label>
            Date{' '}
            <input type="date" value={day} min={today} onChange={(e) => e.target.value && (onDate ? onDate(e.target.value) : setTyped({ for: date, day: e.target.value }))} />
          </label>
          <label>
            Lunch{' '}
            <select value={lunch} onChange={(e) => changeLunch(Number(e.target.value))}>
              {LUNCH_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </label>
        </div>
        {!data && !current?.error && <p className="muted">Asking the timetable…</p>}
        {current?.error && <p className="err">Could not load connections ({current.error}).</p>}
        {data && !out && <p className="muted">No connection there that morning.</p>}
        {data && out && hikeStart !== null && hikeEnd !== null && (
          <>
            <PlanCalendar
              day={day}
              out={out}
              back={back}
              hike={{
                start: hikeStart,
                end: hikeEnd,
                lunch: lunch ? { start: hikeStart + Math.floor(hikeMinutes / 2), minutes: lunch } : null, // halfway
                title: `Hiking ${hike.from_name} → ${hike.to_name}`,
                detail: formatHours(hike.time_h),
              }}
              readyAt={hikeEnd + endWalk}
              origin={originName}
              startStop={data.start_stop?.name ?? hike.from_name}
              endStop={data.end_stop?.name ?? hike.to_name}
            />
            {plan && !onPlan && <CalendarActions plan={plan} />}
            {!back && <p className="err plan-note">No connection back after the hike.</p>}
            {back && minutesOf(back.depart, day) < hikeEnd + endWalk && (
              <p className="err plan-note">
                The way back leaves {formatHours((hikeEnd + endWalk - minutesOf(back.depart, day)) / 60)} before the
                official hiking time is up.
              </p>
            )}
          </>
        )}
      </Section>
    </>
  )
}

/** The planned day into the calendar: an .ics file (any calendar app), or Google Calendar's own page */
function CalendarActions({ plan }: { plan: DayPlan }) {
  return (
    <div className="actions plan-actions">
      <button type="button" onClick={() => downloadIcs(plan)} title={icsTip()}>
        📅 Add to calendar
      </button>
      <a href={googleCalendarLink(plan)} target="_blank" rel="noreferrer" title={googleTip()}>
        Google Calendar ↗
      </a>
    </div>
  )
}

// A lift's kind as OJP names its modes, for the map's tooltip
const LIFT_MODE: Record<string, string> = { cable_car: 'telecabin', gondola: 'telecabin', chairlift: 'chairlift', lift: 'lift' }

/** A lift outside the timetable between a stop and the trail: the walk from the stop to it, where to change, its line */
function liftTrack(stop: Stop | null, way: 'out' | 'back'): TripTrack['features'] {
  const lift = stop?.lift
  if (!lift || stop.lon == null || stop.lat == null) return []
  const station = lift.line[0]
  const props = { mode: null, line: null, to: null, way }
  return [
    { type: 'Feature', properties: { ...props, kind: 'walk' }, geometry: { type: 'LineString', coordinates: [[stop.lon, stop.lat], station] } },
    { type: 'Feature', properties: { ...props, kind: 'pt', mode: LIFT_MODE[lift.kind] ?? 'telecabin', line: lift.name }, geometry: { type: 'LineString', coordinates: lift.line } },
    { type: 'Feature', properties: { ...props, kind: 'change', to: `the lift ${lift.name}` }, geometry: { type: 'Point', coordinates: station } },
  ]
}

/** The line of the picked connections there and back, as each one is asked, and the lifts outside the timetable to
 *  and from the trail; null while there's none */
function useTripTrack(out: Trip | null, back: Trip | null, startStop: Stop | null, endStop: Stop | null, onTrack?: (track: TripTrack | null) => void) {
  const [track, setTrack] = useState<{ key: string; data: TripTrack | null }>({ key: '', data: null })
  const key = `${out ? tripKey(out) : ''}|${back ? tripKey(back) : ''}|${startStop?.lift?.name ?? ''}|${endStop?.lift?.name ?? ''}`
  useEffect(() => {
    if (!onTrack) return
    const controller = new AbortController()
    const ask = (t: Trip | null, way: 'out' | 'back') =>
      hasTrackKey() && t?.from_id && t.to_id
        ? fetchTripTrack(t, t.from_id, t.to_id, controller.signal)
            .then((track) => (track?.features ?? []).map((f) => ({ ...f, properties: { ...f.properties, way } })))
            .catch(() => []) // no line: the connections are still there
        : Promise.resolve([])
    Promise.all([ask(out, 'out'), ask(back, 'back')]).then(([there, home]) => {
      const features = [...there, ...liftTrack(startStop, 'out'), ...home, ...liftTrack(endStop, 'back')]
      if (!controller.signal.aborted) setTrack({ key, data: features.length ? { type: 'FeatureCollection', features } : null })
    })
    return () => controller.abort()
  }, [key, out, back, startStop, endStop, onTrack])
  const data = track.key === key ? track.data : null
  useEffect(() => onTrack?.(data), [onTrack, data])
  useEffect(() => () => onTrack?.(null), [onTrack]) // the line leaves the map with the panel
}

type DirectionProps = {
  from: string
  to: string
  trips: Trip[]
  selected: Trip | null
  onPick: (trip: Trip) => void
  sbb: string | null
  missing: string
  lift?: Stop['lift'] // between the stop and the trail end
  liftNote?: string // where it goes: "to the start", "from the end"
}

/** The SBB logo: the white double arrow on red */
const SbbLogo = () => (
  <svg viewBox="0 0 80 50" width="29" height="18" aria-hidden="true">
    <rect width="80" height="50" fill="#eb0000" />
    <path fill="#fff" d="M37 8.5h6V22h19.5L49 8.5h8.5L74 25 57.5 41.5H49L62.5 28H43v13.5h-6V28H17.5L31 41.5h-8.5L6 25 22.5 8.5H31L17.5 22H37z" />
  </svg>
)

function Direction({ from, to, trips, selected, onPick, sbb, missing, lift, liftNote }: DirectionProps) {
  return (
    <div className="direction">
      <div className="trip-head">
        <p>
          <span className="muted">From:</span> <strong>{from}</strong>
          <br />
          <span className="muted">To:</span> <strong>{to}</strong>
        </p>
        {sbb && (
          <a className="sbb-link" href={sbb} target="_blank" rel="noreferrer" aria-label={isPhone() ? 'Open this search in the SBB app' : 'Open this search on sbb.ch'} title={isPhone() ? 'Open this search in the SBB app' : 'Open this search on sbb.ch, to buy a ticket'}>
            <SbbLogo />
          </a>
        )}
      </div>
      {lift && (
        <p className="trip-lift">
          🚡 {liftNote === 'from the end' ? 'First' : 'Then'} the lift <strong>{lift.name}</strong> {liftNote}, about {lift.ride_min} min with the
          wait (not in the timetable{lift.website ? ': check it runs' : ''})
          {lift.website && (
            <>
              {' '}
              <a href={lift.website} target="_blank" rel="noreferrer">
                website ↗
              </a>
            </>
          )}
        </p>
      )}
      {!trips.length && <p className="trip-empty muted">{missing}</p>}
      {trips.length > 0 && (
        <div className="trip-choices" role="radiogroup" aria-label={`From ${from} to ${to}`}>
          {trips.map((t) => (
            <button
              type="button"
              key={tripKey(t)}
              role="radio"
              aria-checked={t === selected}
              className={t === selected ? 'chosen' : undefined}
              onClick={() => onPick(t)}
              title={`${formatHours(hoursBetween(t.depart, t.arrive))} · ${changes(t.transfers)}`}
            >
              <strong>{time(t.depart)}</strong>
              <span>→ {time(t.arrive)}</span>
              <small>{changes(t.transfers)}</small>
            </button>
          ))}
        </div>
      )}
      {selected && (
        <details className="trip-legs">
          <summary className="muted">
            {time(selected.depart)}–{time(selected.arrive)} · {formatHours(hoursBetween(selected.depart, selected.arrive))} · details
          </summary>
          <TripLegs trip={selected} />
        </details>
      )}
    </div>
  )
}
