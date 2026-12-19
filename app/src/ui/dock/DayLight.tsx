import { hhmm } from '../../data_providers/sbb/clock'
import { lightAt } from '../../layers/sunLight'
import { sunPosition, sunTimes, SWISS_MIDDLE } from '../shared/sun'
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

/**
 * In the dock's Time popover: an hour of the hiking day, for the weather layers (the fog's, wind's and clouds' forecast
 * at that hour) and, with the base map folder's Shadow on, the map's light (the sun's shading, warm at sunrise and
 * sunset, dark at night). On top the hour picked, large ("Any time" for none, × to clear it), the day under it, and
 * Play; then a strip of hours from before sunrise to after sunset, each coloured like its light, every third hour's
 * number under it; sunrise and sunset under its ends. ‹ › for the hour before or after (any hour of the
 * day). The hour picked, clicked again: no time. Play (useLightPlay) steps from sunrise to sunset and closes the popover;
 * Pause or an hour stop it.
 */
export function DayLight({ day, value, onChange, play }: Props) {
  const times = sunTimes(day, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
  const rise = times?.rise ?? null
  const set = times?.set ?? null
  const hour = value === null ? null : Math.floor(value / HOUR)

  // The hours shown: an hour before sunrise to an hour after sunset (06-20 without them), and the one picked
  const hours = (() => {
    let first = rise === null ? 6 : Math.max(0, Math.floor(rise / HOUR) - 1)
    let last = set === null ? 20 : Math.min(23, Math.ceil(set / HOUR))
    if (hour !== null) {
      first = Math.min(first, hour)
      last = Math.max(last, hour)
    }
    return Array.from({ length: last - first + 1 }, (_, i) => first + i)
  })()
  const colours = new Map(hours.map((h) => [h, hourColour(day, h)]))

  const playing = play.playing
  const pick = (h: number | null) => {
    play.stop()
    onChange(h === null ? null : Math.min(23, Math.max(0, h)) * HOUR)
  }
  // ‹ ›: an hour before or after; from no time, noon
  const step = (by: number) => pick(hour === null ? 12 : hour + by)

  const longDay = new Date(`${day}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="day-light">
      {/* The hour picked, large, the day under it; Play on the right */}
      <div className="day-light-head">
        <div className="day-light-now">
          <strong aria-live="polite">{value !== null ? hhmm(hour! * HOUR) : 'Any time'}</strong>
          <span>{longDay}</span>
        </div>
        {value !== null && (
          <button type="button" className="day-light-clear" onClick={() => pick(null)} aria-label="No time" title="No time: the map's plain daylight">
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
      <div className="day-light-row">
        <button type="button" className="day-light-step" onClick={() => step(-1)} disabled={hour === 0} aria-label="An hour earlier" title="An hour earlier">
          ‹
        </button>
        <div className="day-light-hours" role="group" aria-label="Hour of the day for the map's light">
          {hours.map((h) => (
            <div key={h} className="day-light-col">
              <button
                type="button"
                className="day-light-hour"
                style={{ background: colours.get(h) }}
                aria-pressed={h === hour}
                aria-label={`${String(h).padStart(2, '0')}:00`}
                title={`${String(h).padStart(2, '0')}:00`}
                onClick={() => pick(h === hour ? null : h)} // the hour picked again: no time
              />
              <span className="day-light-tick">{h % 3 === 0 ? h : ''}</span>
            </div>
          ))}
        </div>
        <button type="button" className="day-light-step" onClick={() => step(1)} disabled={hour === 23} aria-label="An hour later" title="An hour later">
          ›
        </button>
      </div>
      {/* Under the strip's ends: sunrise and sunset */}
      {times && (
        <div className="day-light-sun">
          <span className="day-light-rise" title={`Sunrise ${hhmm(times.rise)}`} aria-label={`Sunrise ${hhmm(times.rise)}`}><SunriseIcon up />{hhmm(times.rise)}</span>
          <span className="day-light-set" title={`Sunset ${hhmm(times.set)}`} aria-label={`Sunset ${hhmm(times.set)}`}><SunriseIcon />{hhmm(times.set)}</span>
        </div>
      )}
    </div>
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
