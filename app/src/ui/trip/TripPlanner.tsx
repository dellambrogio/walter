import { Section } from '../sections/Section'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { loadLunch, LUNCH_OPTIONS, onLunchChange } from '../../storage/store'
import { formatHours } from '../shared/format'
import type { Connections, Trip } from '../../data_providers/sbb/api'
import { fetchTripTrack, hasTrackKey, type TripTrack } from '../../data_providers/opentransportdata/api'
import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { PlanCalendar } from './PlanCalendar'
import { TripLegs } from './TripLegs'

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
export type PlanHike = { from_name: string; to_name: string; km: number; ascent: number; descent: number; time_h: number }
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
}

/**
 * Live connections for a date (the weather day if one is picked, else next Saturday), and the day they
 * make: pick a connection there and one back, the plan overview shows trip, hike and trip home.
 * Picking a later connection there searches the way back again from the new finish time.
 */
export function TripPlanner({ planKey, hike, fetchConnections, date, originName, onConnections, onDate, onTrack }: Props) {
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
  useTripTrack(out, back, onTrack)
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
              sbb={data.sbb_out}
              missing={data.start_stop ? 'No connection that morning' : 'No stop within 1.5 km of the start'}
            />
            <Direction
              from={data.end_stop?.name ?? 'end'}
              to={originName}
              trips={data.back}
              selected={back}
              onPick={pickBack}
              sbb={data.sbb_back}
              missing={data.end_stop ? 'No connection back after the hike' : 'No stop within 1.5 km of the end'}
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

/** The line of the picked connections there and back, as each one is asked; null while there's none */
function useTripTrack(out: Trip | null, back: Trip | null, onTrack?: (track: TripTrack | null) => void) {
  const [track, setTrack] = useState<{ key: string; data: TripTrack | null }>({ key: '', data: null })
  const key = `${out ? tripKey(out) : ''}|${back ? tripKey(back) : ''}`
  useEffect(() => {
    if (!onTrack || !hasTrackKey()) return
    const controller = new AbortController()
    const ask = (t: Trip | null, way: 'out' | 'back') =>
      t?.from_id && t.to_id
        ? fetchTripTrack(t, t.from_id, t.to_id, controller.signal)
            .then((track) => (track?.features ?? []).map((f) => ({ ...f, properties: { ...f.properties, way } })))
            .catch(() => []) // no line: the connections are still there
        : Promise.resolve([])
    Promise.all([ask(out, 'out'), ask(back, 'back')]).then(([there, home]) => {
      const features = [...there, ...home]
      if (!controller.signal.aborted) setTrack({ key, data: features.length ? { type: 'FeatureCollection', features } : null })
    })
    return () => controller.abort()
  }, [key, out, back, onTrack])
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
}

function Direction({ from, to, trips, selected, onPick, sbb, missing }: DirectionProps) {
  return (
    <div className="direction">
      <div className="trip-head">
        <p>
          <span className="muted">From:</span> <strong>{from}</strong>
          <br />
          <span className="muted">To:</span> <strong>{to}</strong>
        </p>
        {sbb && (
          <a href={sbb} target="_blank" rel="noreferrer">
            SBB ↗
          </a>
        )}
      </div>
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
