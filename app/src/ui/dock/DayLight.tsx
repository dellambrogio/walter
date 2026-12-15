import { useEffect, useRef, useState } from 'react'
import { hhmm } from '../../data_providers/sbb/clock'
import { lightAt } from '../../layers/sunLight'
import { sunPosition, sunTimes, SWISS_MIDDLE } from '../shared/sun'

const HOUR = 60 // minutes: the light goes by whole hours
const PLAY_MS = 20_000 // Play: sunrise to sunset in about this long, whatever the day's length (longer when the map is slow)

type Props = {
  day: string
  /** minutes since midnight, a whole hour; null: no time (the hour picked, clicked again) */
  value: number | null
  onChange: (minutes: number | null) => void
  /** resolves once the map has drawn the hour just picked: Play waits for it before the next (none: no wait) */
  rendered?: () => Promise<void>
}

/** The hour's colour: the map's light at that hour, as the old slider's track */
function hourColour(day: string, hour: number): string {
  const { tint, strength } = lightAt(sunPosition(day, hour * HOUR + 30, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon).altitude)
  return `color-mix(in srgb, ${tint} ${Math.round(Math.min(1, strength * 1.6) * 100)}%, #ffe9a8)`
}

/**
 * Under the dock's calendar: an hour of the hiking day, for the weather layers (the fog's, wind's and clouds' forecast
 * at that hour) and, with the base map folder's Shadow on, the map's light (the sun's shading, warm at sunrise and
 * sunset, dark at night). A strip of hours from
 * before sunrise to after sunset, each coloured like its light, every third hour's number under it; sunrise and sunset
 * above, with Play and the hour picked (nothing for no time) between them. ‹ › for the hour before or after (any hour of the
 * day). The hour picked, clicked again: no time. Play steps from sunrise to sunset,
 * each hour once the map has drawn it, and stops there; Pause or an hour stop it.
 */
export function DayLight({ day, value, onChange, rendered }: Props) {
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

  const [playing, setPlaying] = useState(false)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const renderedRef = useRef(rendered)
  useEffect(() => {
    valueRef.current = value
    onChangeRef.current = onChange
    renderedRef.current = rendered
  })
  // Play: the first whole hour after sunrise to the last before sunset
  const start = rise === null ? null : Math.ceil(rise / HOUR) * HOUR
  const end = set === null ? null : Math.floor(set / HOUR) * HOUR
  useEffect(() => {
    if (!playing || start === null || end === null) return
    // Each hour stays at least its share of PLAY_MS, and until the map has drawn it; then the next, up to sunset
    const share = PLAY_MS / Math.max(1, (end - start) / HOUR)
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const next = async () => {
      const since = performance.now()
      await (renderedRef.current?.() ?? Promise.resolve())
      await new Promise<void>((resolve) => (timer = setTimeout(resolve, Math.max(0, share - (performance.now() - since)))))
      if (!live) return
      const now = valueRef.current ?? start
      if (now >= end) return setPlaying(false)
      onChangeRef.current(Math.min(now + HOUR, end))
      next()
    }
    next()
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [playing, start, end])
  // No time any more (Shadow turned off): Play stops
  if (playing && value === null) setPlaying(false)
  const play = () => {
    if (start === null) return
    onChange(start) // from sunrise, each time
    setPlaying(true)
  }
  const pick = (h: number | null) => {
    setPlaying(false)
    onChange(h === null ? null : Math.min(23, Math.max(0, h)) * HOUR)
  }
  // ‹ ›: an hour before or after; from no time, noon
  const step = (by: number) => pick(hour === null ? 12 : hour + by)

  return (
    <div className="day-light">
      <div className="day-light-sun">
        <span className="day-light-rise" title={times ? `Sunrise ${hhmm(times.rise)}` : undefined} aria-label={times ? `Sunrise ${hhmm(times.rise)}` : undefined}>{times && <><SunriseIcon up />{hhmm(times.rise)}</>}</span>
        <span className="day-light-now">
          {times && (
            <button
              type="button"
              className="day-light-play"
              onClick={playing ? () => setPlaying(false) : play}
              aria-pressed={playing}
              aria-label={playing ? 'Pause' : 'Play'}
              title={playing ? 'Stop the light here' : 'Play the light from sunrise to sunset, hour by hour'}
            >
              <PlayIcon playing={playing} />
            </button>
          )}
          <strong aria-live="polite">{value !== null && hhmm(hour! * HOUR)}</strong>
        </span>
        <span className="day-light-set" title={times ? `Sunset ${hhmm(times.set)}` : undefined} aria-label={times ? `Sunset ${hhmm(times.set)}` : undefined}>{times && <><SunriseIcon />{hhmm(times.set)}</>}</span>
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
