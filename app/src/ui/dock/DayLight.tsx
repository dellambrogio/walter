import { useEffect, useRef, useState } from 'react'
import { hhmm } from '../../data_providers/sbb/clock'
import { lightAt } from '../../layers/sunLight'
import { sunPosition, sunTimes, SWISS_MIDDLE } from '../shared/sun'

const HOUR = 60 // minutes: the light goes by whole hours
const PLAY_MS = 20_000 // Play: sunrise to sunset in about this long, whatever the day's length (longer when the map is slow)

type Props = {
  day: string
  /** minutes since midnight, a whole hour; null: no time, the plain map ("Daylight") */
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
 * Under the dock's calendar: an hour of the hiking day, and the map takes its light (the sun's shading, warm at
 * sunrise and sunset, dark at night), and the fog layer that hour's forecast when it has one. A strip of hours from
 * before sunrise to after sunset, each coloured like its light, every third hour's number under it; sunrise and sunset
 * above, and below Play, the hour picked (nothing for no time) and Daylight. ‹ › for the hour before or after
 * (any hour of the day); Daylight puts the plain map back (no time). Play steps from sunrise to sunset, each hour once
 * the map has drawn it, and stops there; Pause, an hour or Daylight stop it.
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
        <span>{times && `Sunrise ${hhmm(times.rise)}`}</span>
        <span>{times && `Sunset ${hhmm(times.set)}`}</span>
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
                onClick={() => pick(h)}
              />
              <span className="day-light-tick">{h % 3 === 0 ? h : ''}</span>
            </div>
          ))}
        </div>
        <button type="button" className="day-light-step" onClick={() => step(1)} disabled={hour === 23} aria-label="An hour later" title="An hour later">
          ›
        </button>
      </div>
      <div className="day-light-foot">
        {times ? (
            <button type="button" onClick={playing ? () => setPlaying(false) : play} aria-pressed={playing} title={playing ? 'Stop the light here' : 'Play the light from sunrise to sunset, hour by hour'}>
              {playing ? '❚❚ Pause' : '▶ Play'}
            </button>
          ) : (
            <span />
          )}
        <strong aria-live="polite">{value !== null && hhmm(hour! * HOUR)}</strong>
        <button type="button" onClick={() => pick(null)} aria-pressed={value === null} title="No time: the plain map">
          Daylight
        </button>
      </div>
    </div>
  )
}
