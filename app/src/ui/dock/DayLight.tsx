import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { lightAt } from '../../layers/sunLight'
import { sunPosition, sunTimes, SWISS_MIDDLE } from '../shared/sun'
import { useOpenPlan } from '../trip/openPlan'
import type { DayPlan } from '../trip/calendar'
import type { LightPlay } from './useLightPlay'

const HOUR = 60 // minutes: the light goes by whole hours

type Props = {
  day: string
  /** minutes since midnight, a whole hour; null: no time (the hour picked, clicked again) */
  value: number | null
  onChange: (minutes: number | null) => void
  /** Play, kept by the dock (useLightPlay) so it goes on with the popover closed */
  play: LightPlay
}

/** The hour's colour: the map's light at that hour, as the old slider's track */
function hourColour(day: string, hour: number): string {
  const { tint, strength } = lightAt(sunPosition(day, hour * HOUR + 30, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon).altitude)
  return `color-mix(in srgb, ${tint} ${Math.round(Math.min(1, strength * 1.6) * 100)}%, #ffe9a8)`
}

/** The open hike's day, in minutes since midnight: leaving (null: without public transport), on the trail, back home (null: no plan for this day) */
type Day = { leave: number | null; there: number | null; start: number; end: number; backAt: number | null; home: number | null; plan: DayPlan }

function planDay(plan: DayPlan | null | undefined, day: string): Day | null {
  if (!plan || plan.day !== day) return null
  return {
    leave: plan.out && minutesOf(plan.out.depart, day),
    there: plan.out && minutesOf(plan.out.arrive, day),
    start: plan.hike.start,
    end: plan.hike.end,
    backAt: plan.back ? minutesOf(plan.back.depart, day) : null,
    home: plan.back ? minutesOf(plan.back.arrive, day) : null,
    plan,
  }
}

/**
 * In the dock's Time popover: an hour of the hiking day, for the weather layers (the fog's, wind's and clouds' forecast
 * at that hour) and, with Shadow on, the map's light (the sun's shading, warm at sunrise and sunset, dark at night).
 *
 * On top the hour picked, large, between ‹ and › (an hour before or after; from no time, noon), the day in its place
 * while none is (× clears it), Play on the right. Then the day as a timeline: a bar of hours from before sunrise
 * to after sunset, each coloured like its light, the hours' numbers under their starts, sunrise and sunset flagged
 * above the bar at their minute. With a hike open and planned for this day (its panel's TripPlanner, ./openPlan): a
 * lane under the bar on the same scale (the way there, the hike, the way back) and Leave, Start, End and Home, each
 * picking its hour. The hour picked, clicked again: no time. Play (useLightPlay) steps from sunrise to sunset and
 * closes the popover; Pause or an hour stop it.
 */
export function DayLight({ day, value, onChange, play }: Props) {
  const times = sunTimes(day, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
  const rise = times?.rise ?? null
  const set = times?.set ?? null
  const hour = value === null ? null : Math.floor(value / HOUR)
  const trip = planDay(useOpenPlan()?.plan, day)

  // The hours shown: an hour before sunrise to an hour after sunset (06-20 without them), the hike's day, the one picked
  const [first, last] = (() => {
    let a = rise === null ? 6 : Math.max(0, Math.floor(rise / HOUR) - 1)
    let b = set === null ? 20 : Math.min(23, Math.ceil(set / HOUR))
    if (trip) {
      a = Math.min(a, Math.floor((trip.leave ?? trip.start) / HOUR))
      b = Math.max(b, Math.min(23, Math.floor((trip.home ?? trip.end) / HOUR)))
    }
    if (hour !== null) {
      a = Math.min(a, hour)
      b = Math.max(b, hour)
    }
    return [Math.max(0, a), Math.min(23, b)]
  })()
  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const span = hours.length * HOUR
  // a time of day as a share of the bar (clamped to its ends)
  const at = (minutes: number) => `${(Math.min(1, Math.max(0, (minutes - first * HOUR) / span)) * 100).toFixed(2)}%`
  const width = (from: number, to: number) => `${(Math.max(0, Math.min(span, to - first * HOUR) - Math.max(0, from - first * HOUR)) / span * 100).toFixed(2)}%`
  const labelEvery = hours.length > 12 ? 2 : 1

  const playing = play.playing
  const pick = (h: number | null) => {
    play.stop()
    onChange(h === null ? null : Math.min(23, Math.max(0, h)) * HOUR)
  }
  const step = (by: number) => pick(hour === null ? 12 : hour + by)
  // a time of the hike's day: its nearest whole hour
  const pickAt = (minutes: number) => pick(Math.round(minutes / HOUR))

  const longDay = new Date(`${day}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long' }) // "Wed 23 December": fits a phone

  return (
    <div className="day-light">
      <div className="day-light-head">
        <button type="button" className="day-light-step" onClick={() => step(-1)} disabled={hour === 0} aria-label="An hour earlier" title="An hour earlier">
          ‹
        </button>
        <div className="day-light-now">
          {/* the hour picked, else the day */}
          <strong aria-live="polite" className={value === null ? 'none' : undefined}>{value !== null ? hhmm(hour! * HOUR) : longDay}</strong>
        </div>
        <button type="button" className="day-light-step" onClick={() => step(1)} disabled={hour === 23} aria-label="An hour later" title="An hour later">
          ›
        </button>
        {value !== null && (
          <button type="button" className="day-light-clear disc inner" onClick={() => pick(null)} aria-label="No time" title="No time: the map's plain daylight">
            ×
          </button>
        )}
        {times && (
          <button
            type="button"
            className="day-light-play"
            onClick={playing ? play.stop : play.start}
            aria-pressed={playing}
            aria-label={playing ? 'Pause' : 'Play'}
            title={playing ? 'Stop the light here' : 'Play the light from sunrise to sunset, hour by hour'}
          >
            <PlayIcon playing={playing} />
            {playing ? 'Pause' : 'Play'}
          </button>
        )}
      </div>

      <div className="day-light-line">
        {/* Sunrise and sunset, flagged above the bar at their minute */}
        {times && (
          <div className="day-light-sun" aria-hidden="true">
            <span className="day-light-flag" style={{ left: at(times.rise) }} title={`Sunrise ${hhmm(times.rise)}`}><SunriseIcon up />{hhmm(times.rise)}</span>
            <span className="day-light-flag" style={{ left: at(times.set) }} title={`Sunset ${hhmm(times.set)}`}><SunriseIcon />{hhmm(times.set)}</span>
          </div>
        )}
        <div className="day-light-hours" role="group" aria-label="Hour of the day for the map's light">
          {hours.map((h) => (
            <button
              key={h}
              type="button"
              className="day-light-hour"
              style={{ background: hourColour(day, h) }}
              aria-pressed={h === hour}
              aria-label={`${String(h).padStart(2, '0')}:00`}
              title={`${String(h).padStart(2, '0')}:00`}
              onClick={() => pick(h === hour ? null : h)} // the hour picked again: no time
            />
          ))}
          {times && <i className="day-light-mark" style={{ left: at(times.rise) }} aria-hidden="true" />}
          {times && <i className="day-light-mark" style={{ left: at(times.set) }} aria-hidden="true" />}
        </div>
        <div className="day-light-ticks" aria-hidden="true">
          {hours.map((h) => (h % labelEvery === 0 ? <span key={h} style={{ left: at(h * HOUR) }}>{h}</span> : null))}
        </div>
        {/* The open hike's day on the same scale: the way there, the hike, the way back */}
        {trip && (
          <div className="day-light-lane" aria-hidden="true">
            {trip.leave !== null && trip.there !== null && <i className="ride" style={{ left: at(trip.leave), width: width(trip.leave, trip.there) }} title={`${trip.plan.origin} → ${trip.plan.startStop}`} />}
            <i className="walk" style={{ left: at(trip.start), width: width(trip.start, trip.end) }} title={trip.plan.title} />
            {trip.backAt !== null && trip.home !== null && (
              <i className="ride" style={{ left: at(trip.backAt), width: width(trip.backAt, trip.home) }} title={`${trip.plan.endStop} → ${trip.plan.origin}`} />
            )}
          </div>
        )}
      </div>

      {trip && (
        <div className="day-light-trip" role="group" aria-label="The hike's day: pick its hour">
          {trip.leave !== null && <TripTime kind="ride" label="Leave" minutes={trip.leave} hint={`From ${trip.plan.origin}`} hour={hour} onPick={pickAt} />}
          <TripTime kind="walk" label="Start" minutes={trip.start} hint={`On the trail at ${trip.plan.startStop}`} hour={hour} onPick={pickAt} />
          <TripTime kind="walk" label="End" minutes={trip.end} hint={`At ${trip.plan.endStop}, lunch included`} hour={hour} onPick={pickAt} />
          {trip.home !== null ? (
            <TripTime kind="ride" label="Home" minutes={trip.home} hint={`Back in ${trip.plan.origin}`} hour={hour} onPick={pickAt} />
          ) : trip.leave !== null && (
            <span className="day-light-trip-none">No way back</span>
          )}
        </div>
      )}
    </div>
  )
}

/** One time of the hike's day: its name, its time; a click picks its nearest whole hour */
function TripTime({ kind, label, minutes, hint, hour, onPick }: { kind: 'ride' | 'walk'; label: string; minutes: number; hint: string; hour: number | null; onPick: (m: number) => void }) {
  const h = Math.min(23, Math.round(minutes / HOUR))
  return (
    <button type="button" className={`day-light-trip-time ${kind}`} aria-pressed={hour === h} onClick={() => onPick(minutes)} title={`${hint}: the light at ${String(h).padStart(2, '0')}:00`}>
      <span>{label}</span>
      <strong>{hhmm(minutes)}</strong>
    </button>
  )
}

/** A sun half over the horizon, an arrow up (sunrise) or down (sunset) */
function SunriseIcon({ up = false }: { up?: boolean }) {
  return (
    <svg className="day-light-sun-icon" viewBox="0 0 20 16" aria-hidden="true">
      <path d="M5 12a5 5 0 0 1 10 0z" fill="#f5a524" />
      <path d="M2 12.5h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d={up ? 'M10 1v4M8 3l2-2 2 2' : 'M10 1v4M8 3l2 2 2-2'} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PlayIcon({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      {playing ? <path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" /> : <path d="M3.5 1.8v8.4L10 6z" fill="currentColor" />}
    </svg>
  )
}
