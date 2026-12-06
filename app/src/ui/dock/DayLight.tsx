import { useEffect, useMemo, useRef, useState } from 'react'
import { hhmm } from '../../data_providers/sbb/clock'
import { lightAt } from '../../layers/sunLight'
import { sunPosition, sunTimes, SWISS_MIDDLE } from '../shared/sun'

const STEP = 10 // minutes
const PLAY_MS = 10_000 // Play: sunrise to sunset in about this long, whatever the day's length

/**
 * Under the dock's calendar: a time of the hiking day, and the map takes its light (the sun's shading, warm at
 * sunrise and sunset, dark at night). The track is coloured like the day's light; Daylight puts the plain map back.
 * Play runs the light from sunrise to sunset and stops there; Pause, the slider or Daylight stop it.
 */
export function DayLight({ day, value, onChange }: { day: string; value: number | null; onChange: (minutes: number | null) => void }) {
  const times = sunTimes(day, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
  const track = useMemo(() => {
    const stops = Array.from({ length: 25 }, (_, h) => {
      const { tint, strength } = lightAt(sunPosition(day, h * 60, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon).altitude)
      return `color-mix(in srgb, ${tint} ${Math.round(Math.min(1, strength * 1.6) * 100)}%, #ffe9a8) ${(h / 24) * 100}%`
    })
    return `linear-gradient(to right, ${stops.join(', ')})`
  }, [day])

  const [playing, setPlaying] = useState(false)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    valueRef.current = value
    onChangeRef.current = onChange
  })
  const rise = times?.rise ?? null
  const set = times?.set ?? null
  useEffect(() => {
    if (!playing || rise === null || set === null) return
    const timer = setInterval(() => {
      const next = (valueRef.current ?? rise) + STEP
      if (next >= set) setPlaying(false)
      onChangeRef.current(Math.min(next, set))
    }, PLAY_MS / Math.max(1, (set - rise) / STEP))
    return () => clearInterval(timer)
  }, [playing, rise, set])
  const play = () => {
    if (rise === null) return
    onChange(rise) // from sunrise, each time
    setPlaying(true)
  }
  const pick = (minutes: number | null) => {
    setPlaying(false)
    onChange(minutes)
  }

  return (
    <div className="day-light">
      <div className="day-light-head">
        <span>
          Light at <strong>{value === null ? 'any time' : hhmm(value)}</strong>
        </span>
        <span className="day-light-buttons">
          {times && (
            <button type="button" onClick={playing ? () => setPlaying(false) : play} aria-pressed={playing} title={playing ? 'Stop the light here' : 'Play the light from sunrise to sunset'}>
              {playing ? '❚❚ Pause' : '▶ Play'}
            </button>
          )}
          {value !== null && (
            <button type="button" onClick={() => pick(null)} title="Back to the plain map">
              Daylight
            </button>
          )}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={1440 - STEP}
        step={STEP}
        value={value ?? 12 * 60}
        onChange={(e) => pick(Number(e.target.value))}
        style={{ background: track }}
        aria-label="Time of day for the map's light"
        aria-valuetext={value === null ? 'Daylight' : hhmm(value)}
      />
      {times && (
        <div className="day-light-sun">
          <span>☀↑ {hhmm(times.rise)}</span>
          <span>☀↓ {hhmm(times.set)}</span>
        </div>
      )}
    </div>
  )
}
