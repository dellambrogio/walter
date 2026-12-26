import { Section } from '../sections/Section'
import { dayHours, type StageWeather } from '../../data_providers/meteoswiss/api'
import { useHours } from '../sections/useHours'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { loadLunch, LUNCH_OPTIONS, onLunchChange } from '../../storage/store'
import { formatHours } from '../shared/format'
import { laterTrips, ticketLink, TimetableError, type Connections, type Stop, type Trip } from '../../data_providers/sbb/api'
import { fetchTripTrack, hasTrackKey, type TripTrack } from '../../data_providers/opentransportdata/api'
import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { PlanCalendar } from './PlanCalendar'
import { isPhone } from '../shared/platform'
import { TripChoices } from './TripChoices'
import { TripLegs } from './TripLegs'
import { hoursBetween, time, tripKey } from './legs'
import type { DayPlan } from './calendar'
import { CalendarButton } from './CalendarButton'
import { publishPlan } from './openPlan'
import { SbbLogo } from './SbbLogo'
import { LoadFailed, TimetableDown } from './TimetableDown'

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The coming Saturday (today if it is one) */
function nextSaturday(): string {
  const d = new Date()
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7))
  return iso(d)
}

/** What the day is planned around: a SchweizMobil stage or one of My Hikes */
export type PlanHike = { from_name: string; to_name: string; km: number; ascent: number; descent: number; time_h: number; name?: string; activity?: string } // name: one of My Hikes'; activity: Hiking unless said
export type FetchConnections = (date: string, pauseMin: number, backAfter: string | null, signal: AbortSignal) => Promise<Connections>

type Props = {
  planKey: string // e.g. "stage:1.05", or one of My Hikes' start, end and time
  stopsKey?: string // the stops picked at its ends: another one starts from the defaults again, as another day does
  hike: PlanHike
  fetchConnections: FetchConnections
  date: string
  originName: string
  onConnections?: (data: Connections | null) => void // e.g. to show the stops on the map
  onTrack?: (track: TripTrack | null) => void // the picked connections' line there and back, for the map
  weather?: StageWeather | null // the hike's forecast: its hours show in the plan
  calendar?: boolean // Add to calendar on the Plan's title row; false where the panel's mini dock has it
}

/**
 * Live connections for a date (the weather day if one is picked, else next Saturday), and the day they
 * make: pick a connection there and one back, the plan overview shows trip, hike and trip home.
 * Picking a later connection there searches the way back again from the new finish time.
 */
export function TripPlanner({ planKey, stopsKey = '', hike, fetchConnections, date, originName, onConnections, onTrack, weather = null, calendar = true }: Props) {
  // On a touch screen the SBB logo opens the SBB Mobile app (or a page that offers it), elsewhere sbb.ch
  const phone = isPhone()
  const [saturday] = useState(nextSaturday)
  // The hiking day (the dock's), else the coming Saturday
  const day = date || saturday
  // Choices are kept per plan and day, so moving on to another one starts from the defaults again
  const [choice, setChoice] = useState<{ for: string; out?: string; back?: string; backAfter?: string }>({ for: '' })
  const [result, setResult] = useState<{ key: string; data: Connections | null; error: Error | null } | null>(null)
  const [attempt, setAttempt] = useState(0) // Try again asks once more
  // The lunch break from the settings, unless another one is picked here for this plan
  const defaultLunch = useSyncExternalStore(onLunchChange, loadLunch)
  const [pickedLunch, setLunch] = useState<{ for: number; minutes: number } | null>(null)
  const lunch = pickedLunch?.for === defaultLunch ? pickedLunch.minutes : defaultLunch

  const scope = `${planKey}/${day}/${stopsKey}`
  const picked = choice.for === scope ? choice : { for: scope }
  const key = `${scope}/${lunch}/${picked.backAfter ?? ''}`
  useEffect(() => {
    const controller = new AbortController()
    fetchConnections(day, lunch, picked.backAfter ?? null, controller.signal)
      .then((data) => setResult({ key, data, error: null }))
      .catch((e: Error) => e.name !== 'AbortError' && setResult({ key, data: null, error: e }))
    return () => controller.abort()
  }, [fetchConnections, day, lunch, picked.backAfter, key, attempt])
  const retry = () => {
    setResult(null)
    setAttempt((n) => n + 1)
  }

  // While the way back is searched again, keep showing this plan and day's last answer
  const current = result?.key.startsWith(`${scope}/`) ? result : null
  const first = current?.data ?? null
  // The later connections asked for, by the search they go on from (its link has the stops, day and time), so those
  // there outlast the new ways back a picked one asks for
  const [later, setLater] = useState<Record<string, { trips: Trip[]; done: boolean }>>({})
  const data = useMemo<Connections | null>(() => {
    if (!first) return null
    const more = (search: string | null) => (search ? later[search]?.trips : null) ?? []
    return { ...first, out: [...first.out, ...more(first.sbb_out)], back: [...first.back, ...more(first.sbb_back)] }
  }, [first, later])
  const askLater = (way: 'out' | 'back') => {
    const search = way === 'out' ? data?.sbb_out : data?.sbb_back
    if (!data || !search || later[search]?.done) return null
    return async () => {
      const trips = await laterTrips(data, way)
      setLater((l) => ({ ...l, [search]: { trips: [...(l[search]?.trips ?? []), ...trips], done: !trips.length } }))
    }
  }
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
  const track = useTripTrack(out, back, data?.start_stop ?? null, data?.end_stop ?? null, onTrack)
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
            tickets: {
              out: { app: ticketLink(data, 'out', out, true), web: ticketLink(data, 'out', out, false) },
              back: { app: ticketLink(data, 'back', back, true), web: ticketLink(data, 'back', back, false) },
            },
            stops: { start: data.start_stop ?? null, end: data.end_stop ?? null },
          }
        : null,
    // the hike's values, not the object: My Hikes makes a new one each render
    [data, out, back, hikeStart, hikeEnd, day, hikeName, fromName, toName, hikeH, originName, lunch, endWalk, href],
  )
  // The open route's day, for Preview (only the route panel's planner draws on the map, so only it publishes)
  useEffect(() => {
    if (!onTrack) return
    publishPlan({ key: planKey, plan, track })
  }, [onTrack, planKey, plan, track])
  useEffect(() => () => void (onTrack && publishPlan(null)), [onTrack])
  // The hike's hours that day, also those over: the plan is of the whole day
  const file = useHours(weather?.point_key ?? null)
  const hours = useMemo(() => (file && weather ? dayHours(file, weather, day, { date: '', hour: 0 }) : []), [file, weather, day])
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
              search={data.sbb_out ?? ''}
              onLater={askLater('out')}
              sbb={ticketLink(data, 'out', out, phone)}
              missing={data.start_stop ? 'No connection that morning' : 'No stop near the start'}
              lift={data.start_stop?.lift}
              liftNote="to the start"
            />
            <Direction
              from={data.end_stop?.name ?? 'end'}
              to={originName}
              trips={data.back}
              selected={back}
              onPick={pickBack}
              search={data.sbb_back ?? ''}
              onLater={askLater('back')}
              sbb={ticketLink(data, 'back', back, phone)}
              missing={data.end_stop ? 'No connection back after the hike' : 'No stop near the end'}
              lift={data.end_stop?.lift}
              liftNote="from the end"
            />
          </>
        )}
      </Section>

      <Section className="plan" title="Plan" extra={calendar && <CalendarButton plan={plan} />}>
        <div className="plan-grid">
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
        {current?.error &&
          (current.error instanceof TimetableError ? (
            <TimetableDown onRetry={retry} />
          ) : (
            <LoadFailed text="Could not load connections." onRetry={retry} />
          ))}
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
                title: `${hike.activity ?? 'Hiking'} ${hike.from_name} → ${hike.to_name}`,
                detail: formatHours(hike.time_h),
              }}
              readyAt={hikeEnd + endWalk}
              origin={originName}
              startStop={data.start_stop?.name ?? hike.from_name}
              endStop={data.end_stop?.name ?? hike.to_name}
              hours={hours}
              place={sunPlace(data.start_stop, data.end_stop)}
            />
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

/** Where to reckon sunrise and sunset: a stop by the trail, else the middle of Switzerland (a few minutes off at most) */
function sunPlace(start: Stop | null, end: Stop | null) {
  const stop = [start, end].find((s) => s?.lat != null && s.lon != null)
  return stop ? { lat: stop.lat!, lon: stop.lon! } : { lat: 46.8, lon: 8.23 }
}

// A lift's kind as OJP names its modes, for the map's tooltip and vehicle animation
const LIFT_MODE: Record<string, string> = { cable_car: 'telecabin', gondola: 'gondola', chairlift: 'chairlift', lift: 'lift' }

/** A lift outside the timetable between a stop and the trail: the walk from the stop to it, where to change, its line */
function liftTrack(stop: Stop | null, way: 'out' | 'back'): TripTrack['features'] {
  const lift = stop?.lift
  if (!lift || stop.lon == null || stop.lat == null) return []
  const station = lift.line[0]
  const line = way === 'back' ? [...lift.line].reverse() : lift.line
  const props = { mode: null, line: null, to: null, way, lift: true }
  return [
    { type: 'Feature', properties: { ...props, kind: 'walk' }, geometry: { type: 'LineString', coordinates: [[stop.lon, stop.lat], station] } },
    { type: 'Feature', properties: { ...props, kind: 'pt', mode: LIFT_MODE[lift.kind] ?? 'telecabin', line: lift.name }, geometry: { type: 'LineString', coordinates: line } },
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
  return data
}

type DirectionProps = {
  from: string
  to: string
  trips: Trip[]
  selected: Trip | null
  onPick: (trip: Trip) => void
  search: string // TripChoices
  onLater: (() => Promise<void>) | null
  sbb: string | null
  missing: string
  lift?: Stop['lift'] // between the stop and the trail end
  liftNote?: string // where it goes: "to the start", "from the end"
}

function Direction({ from, to, trips, selected, onPick, search, onLater, sbb, missing, lift, liftNote }: DirectionProps) {
  return (
    <div className="direction">
      <div className="trip-head">
        <p>
          <span className="muted">From:</span> <strong>{from}</strong>
          <br />
          <span className="muted">To:</span> <strong>{to}</strong>
        </p>
        {sbb && (
          <a className="link-button sbb-link" href={sbb} target="_blank" rel="noreferrer" aria-label={isPhone() ? 'Open this search in the SBB app' : 'Open this search on sbb.ch'} title={isPhone() ? 'Open this search in the SBB app' : 'Open this search on sbb.ch, to buy a ticket'}>
            <SbbLogo />
            Tickets ↗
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
        <TripChoices label={`From ${from} to ${to}`} trips={trips} selected={selected} onPick={onPick} search={search} onLater={onLater} />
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
