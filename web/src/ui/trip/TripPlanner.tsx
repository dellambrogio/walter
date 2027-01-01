import { dayHours, type StageWeather } from '../../data_providers/meteoswiss/api'
import { useHours } from '../sections/useHours'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { loadLunch, onLunchChange } from '../../storage/store'
import { siteLink } from '../shared/deeplink'
import { formatHours } from '../shared/format'
import { ticketLink } from '../../xlinks/sbb'
import { firstBack, firstThere, laterTrips, TimetableError, type Connections, type Stop, type Trip } from '../../data_providers/sbb/api'
import { fetchTripTrack, hasTrackKey, type TripTrack } from '../../data_providers/opentransportdata/api'
import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { DayCards } from '../mobile/DayCards'
import { isPhone } from '../shared/platform'
import { sunPlace } from '../shared/sun'
import { tripKey } from './legs'
import { START } from '../search/bestForDay'
import { dayDoing, dayWord, type DayKind, type DayPlan } from './dayPlan'
import { DayButtons } from '../mobile/DayButtons'
import { travelScope, withPicked, type SelectedTravel, type Travel } from '../../selection/useSelectedTravel'
import { dropPlan, publishPlan } from './openPlan'
import { useNoTransit } from './useNoTransit'
import { TicketLink } from './TicketLink'
import { LoadFailed, TimetableDown } from './TimetableDown'

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The coming Saturday (today if it is one) */
function nextSaturday(): string {
  const d = new Date()
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7))
  return iso(d)
}

/** What the day is planned around: a SchweizMobil stage or one of My Hikes */
export type PlanHike = { from_name: string; to_name: string; km: number; ascent: number; descent: number; time_h: number; name?: string; activity?: string; kind?: DayKind } // name: one of My Hikes', or a ski trail's; activity: Hiking unless said
export type FetchConnections = (date: string, pauseMin: number, backAfter: string | null, signal: AbortSignal) => Promise<Connections>

type Props = {
  travel: SelectedTravel // the connections and the lunch break picked
  planKey: string // e.g. "stage:1.05", or one of My Hikes' start, end and time
  stopsKey?: string // the stops picked at its ends: another one starts from the defaults again, as another day does
  hike: PlanHike
  color: string // the hike's line on the map: its side in the plan
  fetchConnections: FetchConnections
  date: string
  originName: string | null // null: no start station, so only without public transport
  onConnections?: (data: Connections | null) => void // e.g. to show the stops on the map
  onTrack?: (track: TripTrack | null) => void // the picked connections' line there and back, for the map
  cards?: { strip: HTMLElement | null } // Plan's: strip is where the day at a glance goes, and the tickets are in its last step
  weather?: StageWeather | null // the hike's forecast: its hours show in the plan
}

/**
 * Live connections for a date (the weather day if one is picked, else next Saturday), and the day they
 * make, as cards (DayCards): trip, hike and trip home; each trip opens the other connections, to pick one.
 * Picking a later connection there searches the way back again from the new finish time.
 */
export function TripPlanner({ travel, planKey, stopsKey = '', hike, color, fetchConnections, date, originName, onConnections, onTrack, cards, weather = null }: Props) {
  // On a touch screen the SBB logo opens the SBB Mobile app (or a page that offers it), elsewhere sbb.ch
  const phone = isPhone()
  const [saturday] = useState(nextSaturday)
  // The hiking day (the dock's), else the coming Saturday
  const day = date || saturday
  const [result, setResult] = useState<{ key: string; data: Connections | null; error: Error | null } | null>(null)
  const [attempt, setAttempt] = useState(0) // Try again asks once more
  // The lunch break from the settings, unless another one is picked here for this plan
  const defaultLunch = useSyncExternalStore(onLunchChange, loadLunch)
  const { travels, lunches, selectTravel: setChoice, selectLunch } = travel
  const pickedLunch = lunches.find((l) => l.plan === planKey)
  const noTransit = useNoTransit() // the settings', unless picked here for this plan and day
  const lunch = pickedLunch?.usual === defaultLunch ? pickedLunch.minutes : defaultLunch

  // Picked for this hike and day: another one has its own, or the defaults
  const scope = travelScope(planKey, day, stopsKey, originName)
  const picked: Travel = travels.find((t) => t.for === scope) ?? { for: scope }
  const key = `${scope}/${lunch}/${picked.backAfter ?? ''}`
  useEffect(() => {
    if (!originName) return
    const controller = new AbortController()
    fetchConnections(day, lunch, picked.backAfter ?? null, controller.signal)
      .then((data) => setResult({ key, data, error: null }))
      .catch((e: Error) => e.name !== 'AbortError' && setResult({ key, data: null, error: e }))
    return () => controller.abort()
  }, [fetchConnections, day, lunch, picked.backAfter, key, attempt, originName])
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
  const listed = useMemo<Connections | null>(() => {
    if (!first) return null
    const more = (search: string | null) => (search ? later[search]?.trips : null) ?? []
    return { ...first, out: [...first.out, ...more(first.sbb_out)], back: [...first.back, ...more(first.sbb_back)] }
  }, [first, later])
  // With those picked, when the search didn't give them: an earlier one there, from Go?'s warning (route/earlierTrain.ts), or a later one from before a reload
  const { out: pickedOut, back: pickedBack } = picked
  const data = useMemo<Connections | null>(
    () => listed && { ...listed, out: listed.start_stop ? withPicked(listed.out, pickedOut) : listed.out, back: listed.end_stop ? withPicked(listed.back, pickedBack) : listed.back },
    [listed, pickedOut, pickedBack],
  )
  const askLater = (way: 'out' | 'back') => {
    const search = way === 'out' ? listed?.sbb_out : listed?.sbb_back
    if (!listed || !search || later[search]?.done) return null
    return async () => {
      const trips = await laterTrips(listed, way)
      setLater((l) => ({ ...l, [search]: { trips: [...(l[search]?.trips ?? []), ...trips], done: !trips.length } }))
    }
  }
  useEffect(() => onConnections?.(data), [onConnections, data])
  const none = !originName || (picked.none ?? noTransit) // without public transport: the hike alone, from the start picked, else about when hikes start
  const out = none ? null : data?.out.find((t) => pickedOut && tripKey(t) === tripKey(pickedOut)) ?? (first && firstThere(first.out)) // not the earlier one, unless picked
  // Same sum as the server's default (connections.finish_time): walk to the start, hike, walk to the stop
  const startWalk = data?.start_stop?.walk_min ?? 0
  const endWalk = none ? 0 : (data?.end_stop?.walk_min ?? 0)
  const hikeMinutes = Math.floor(hike.time_h * 60)
  const startsHome = !none && !!data?.starts_home // no way there to pick, but when to start
  const endsHome = !none && !!data?.ends_home
  const hikeStart = none ? (picked.start ?? START) : startsHome ? (picked.start ?? minutesOf(`${day}T${data.starts_home}`, day) + startWalk) : out ? minutesOf(out.arrive, day) + startWalk : null
  const hikeEnd = hikeStart === null ? null : hikeStart + hikeMinutes + lunch
  const back = none ? null : data?.back.find((t) => pickedBack && tripKey(t) === tripKey(pickedBack)) ?? (data && hikeEnd !== null ? firstBack(data.back, hikeEnd + endWalk, day) ?? (current?.key === key ? null : data.back[0]) : null) ?? null // the last answer's meanwhile

  // Another connection there, or another lunch break, moves the finish: the ways back are searched again
  const readyAfter = useCallback((t: Trip, pause: number) => hhmm(minutesOf(t.arrive, day) + startWalk + hikeMinutes + pause + endWalk), [day, startWalk, hikeMinutes, endWalk])
  const pickOut = useCallback((t: Trip) => setChoice({ for: scope, none: false, out: t, backAfter: readyAfter(t, lunch) }), [setChoice, scope, readyAfter, lunch])
  /** From home: when to start, and the ways back after it */
  const startAt = (start: number, pause: number) => setChoice({ for: scope, none: false, start, backAfter: hhmm(start + hikeMinutes + pause + endWalk) })
  const changeLunch = (minutes: number) => {
    selectLunch({ plan: planKey, usual: defaultLunch, minutes })
    // Without a picked connection there, the server works out the finish from the first one itself
    if (picked.out && out) setChoice({ for: scope, none: false, out: picked.out, backAfter: readyAfter(out, minutes) })
    else if (startsHome && picked.start !== undefined) startAt(picked.start, minutes)
  }
  const pickNone = () => setChoice({ for: scope, none: true })
  const pickBack = (t: Trip) => setChoice({ ...picked, none: false, back: t })
  useTripTrack(out, back, none ? null : (data?.start_stop ?? null), none ? null : (data?.end_stop ?? null), onTrack)
  const href = typeof location === 'undefined' ? '' : siteLink(location.href)
  const { name: hikeName, from_name: fromName, to_name: toName, time_h: hikeH, kind = 'hike' } = hike
  const word = dayWord({ kind })
  const plan = useMemo<DayPlan | null>(
    () =>
      hikeStart !== null && hikeEnd !== null
        ? {
            day,
            title: `${word[0].toUpperCase()}${word.slice(1)}: ${hikeName || `${fromName} → ${toName}`}`,
            kind,
            origin: originName ?? '',
            startStop: (!none && data?.start_stop?.name) || fromName,
            endStop: (!none && data?.end_stop?.name) || toName,
            out,
            back,
            home: startsHome || endsHome ? { start: startsHome, end: endsHome } : undefined,
            hike: { start: hikeStart, end: hikeEnd, lunch, time_h: hikeH },
            readyAt: hikeEnd + endWalk,
            url: href,
            tickets: none || !data ? undefined : {
              out: { app: ticketLink(data, 'out', out, true), web: ticketLink(data, 'out', out, false) },
              back: { app: ticketLink(data, 'back', back, true), web: ticketLink(data, 'back', back, false) },
            },
            stops: { start: data?.start_stop ?? null, end: data?.end_stop ?? null },
          }
        : null,
    // the hike's values, not the object: My Hikes makes a new one each render
    [data, none, out, back, startsHome, endsHome, hikeStart, hikeEnd, day, hikeName, fromName, toName, hikeH, kind, word, originName, lunch, endWalk, href],
  )
  // The open route's day, for the Flyover (only the route panel's planner draws on the map, so only it publishes)
  const loading = !none && !data && !current?.error
  useEffect(() => {
    if (!onTrack) return
    publishPlan({ key: planKey, plan, loading, pickOut })
  }, [onTrack, planKey, plan, loading, pickOut])
  useEffect(() => () => dropPlan(planKey), [planKey])
  // The hike's hours that day, also those over: the plan is of the whole day
  const file = useHours(weather?.point_key ?? null)
  const hours = useMemo(() => (file && weather ? dayHours(file, weather, day, { date: '', hour: 0 }) : []), [file, weather, day])
  const content = (
    <>
        {!none && !data && !current?.error && <p className="muted">Asking the timetable…</p>}
        {!none && current?.error &&
          (current.error instanceof TimetableError ? (
            <TimetableDown onRetry={retry} />
          ) : (
            <LoadFailed text="Could not load connections." onRetry={retry} />
          ))}
        {data && !out && !none && !startsHome && (
          <>
            <NoWay text={data.start_stop ? 'No connection there that morning.' : 'No stop near the start.'} search={ticketLink(data, 'out', null, phone)} />
            {!back && !data.end_stop && <NoWay text="No stop near the end." search={null} />}
          </>
        )}
        {hikeStart !== null && hikeEnd !== null && (
          <>
            <DayCards
              strip={cards?.strip}
              day={day}
              out={{
                label: `${originName} → ${data?.start_stop?.name ?? hike.from_name}`,
                trips: data?.out ?? [],
                selected: out,
                onPick: pickOut,
                onLater: askLater('out'),
                tickets: data && ticketLink(data, 'out', out, phone),
                home: startsHome ? originName : null,
                none,
                onNone: pickNone,
              }}
              back={{
                label: `${data?.end_stop?.name ?? hike.to_name} → ${originName}`,
                trips: data?.back ?? [],
                selected: back,
                onPick: pickBack,
                onLater: askLater('back'),
                tickets: data && ticketLink(data, 'back', back, phone),
                home: endsHome ? originName : null,
                none,
                onNone: pickNone,
              }}
              hike={{
                start: hikeStart,
                end: hikeEnd,
                lunch: { start: hikeStart + Math.floor(hikeMinutes / 2), minutes: lunch }, // halfway
                kind,
                title: hike.name ? hike.name : hike.from_name === hike.to_name ? `${hike.activity ?? 'Hiking'} from ${hike.from_name} and back` : `${hike.activity ?? 'Hiking'} ${hike.from_name} → ${hike.to_name}`,
                detail: formatHours(hike.time_h),
                color,
              }}
              onLunch={changeLunch}
              onStart={none ? (start) => setChoice({ for: scope, none: true, start }) : startsHome ? (start) => startAt(start, lunch) : undefined}
              readyAt={hikeEnd + endWalk}
              hours={hours}
              place={sunPlace(data?.start_stop ?? null, data?.end_stop ?? null)}
            />
            {!none && data && <LiftNote stop={data.start_stop} way="out" />}
            {!none && data && <LiftNote stop={data.end_stop} way="back" />}
            {!back && !none && !endsHome && data && <NoWay text={data.end_stop ? `No connection back after the ${dayWord(hike)}.` : 'No stop near the end.'} search={ticketLink(data, 'back', null, phone)} />}
            {back && minutesOf(back.depart, day) < hikeEnd + endWalk && (
              <p className="err plan-note">
                The way back leaves {formatHours((hikeEnd + endWalk - minutesOf(back.depart, day)) / 60)} before the{' '}
                {kind === 'hike' ? 'official' : 'estimated'} {dayDoing({ kind })} time is up.
              </p>
            )}
          </>
        )}
    </>
  )
  return <section className="m-outing">{!cards && <h3>The day there</h3>}{content}{!cards && plan && <DayButtons plan={plan} />}</section>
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

/** A way without a connection: why, and the search at the SBB, to look oneself */
function NoWay({ text, search }: { text: string; search: string | null }) {
  return (
    <div className="plan-missing">
      <p className="err plan-note">{text}</p>
      <TicketLink href={search} />
    </div>
  )
}

/** A lift between a stop and the trail end that the timetable doesn't have */
function LiftNote({ stop, way }: { stop: Stop | null; way: 'out' | 'back' }) {
  const lift = stop?.lift
  if (!lift) return null
  return (
    <p className="plan-note">
      🚡 {way === 'out' ? 'To the start' : 'From the end'}, the lift <strong>{lift.name}</strong>, about {lift.ride_min} min with the wait (not in the
      timetable{lift.website ? ': check it runs' : ''})
      {lift.website && (
        <>
          {' '}
          <a href={lift.website} target="_blank" rel="noreferrer">
            website ↗
          </a>
        </>
      )}
    </p>
  )
}
