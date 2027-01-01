// The day and the hour of the tab Weather: always there, above a phone's tabs (a hike's card stands on it) or at the bottom of a
// wide window's map. Over them, what there's no forecast for.

import { Pause, Play, X } from 'lucide-react'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { hhmm } from '../../data_providers/sbb/clock'
import { BULLETIN_PAGE } from '../../data_providers/slf/api'
import { itemTile } from '../dock/tiles'
import { dayName, todayIso } from '../shared/dates'
import { sunTimes, SWISS_MIDDLE } from '../shared/sun'
import { DAY_HOURS, NAMES, nearestHour, shortDay, weatherDays, type MapWeather, type MapWeatherChoice } from './mapWeather'

const PLAY_MS = 1400 // an hour's time on the map

type Props = { value: MapWeatherChoice; selected: string; onChange: (value: MapWeatherChoice) => void; onDay: (day: string) => void; shown: MapWeather } // selected: the selected day, '' none: the map shows today, and none is marked; onDay: one tapped, the selected day from then on, '' (tapped again, or ×) none any more, and all of them are shown at a glance

export function WeatherTime({ value, selected, onChange, onDay, shown }: Props) {
  const { hour, hours } = shown
  // The one picked, when what's shown isn't one of these: nothing on goes by the hour (the snow, the avalanches: greyed out), or the forecast has others that day
  const time = hour !== null && DAY_HOURS.includes(hour) ? hour : nearestHour(DAY_HOURS, value.minutes)
  const today = todayIso()
  // Play: the day hour by hour, each once it's there, to the last one
  const [playing, setPlaying] = useState(false)
  const next = hour === null ? undefined : hours.find((h) => h > hour)
  if (playing && next === undefined) setPlaying(false)
  const step = useEffectEvent(() => next !== undefined && onChange({ ...value, minutes: next * 60 }))
  useEffect(() => {
    if (!playing || shown.fetching) return
    const timer = window.setTimeout(step, PLAY_MS)
    return () => window.clearTimeout(timer)
  }, [playing, hour, shown.fetching])
  const play = () => {
    if (!playing && next === undefined) onChange({ ...value, minutes: hours[0] * 60 }) // at the end: again from the start
    setPlaying(!playing)
  }
  // Its height, for what stands above it (mobile.css, wide.css)
  const bar = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const root = document.documentElement
    const watch = new ResizeObserver(() => bar.current && root.style.setProperty('--m-time-h', `${bar.current.offsetHeight}px`))
    watch.observe(bar.current!)
    return () => {
      watch.disconnect()
      root.style.removeProperty('--m-time-h')
    }
  }, [])
  return (
    <section ref={bar} className="m-weather-time" aria-label="Day and hour of the weather">
      <Missing value={value} selected={selected} shown={shown} />
      <div className="m-weather-row">
        <button type="button" className="round" aria-label="No day: all the days at a glance" title="All the days at a glance" aria-haspopup="dialog" onClick={() => { setPlaying(false); onDay('') }}><X size={20} aria-hidden="true" /></button>
        <div className="m-weather-track days" role="group" aria-label="Day">
          {weatherDays(today).map((d) => {
            const [weekday, date] = shortDay(d).split(' ')
            return <button key={d} type="button" aria-pressed={d === selected} aria-label={d === today ? 'Today' : dayName(d)} onClick={() => onDay(d === selected ? '' : d)}><small>{d === today ? 'Today' : weekday}</small>{date}</button>
          })}
        </div>
      </div>
      <div className="m-weather-row">
        <button type="button" className="round" disabled={hours.length < 2} aria-label={playing ? 'Pause' : 'Play the day'} title={playing ? 'Pause' : 'Play the day'} onClick={play}>
          {playing ? <Pause size={18} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
        </button>
        <div className="m-weather-track" role="group" aria-label="Hour">
          {DAY_HOURS.map((h) => <button key={h} type="button" disabled={hour === null} aria-pressed={h === time} onClick={() => { setPlaying(false); onChange({ ...value, minutes: h * 60 }) }}>{hhmm(h * 60)}</button>)}
        </div>
      </div>
    </section>
  )
}

function Missing({ selected, value: { conditions, shadow, day }, shown: { missing, until } }: Pick<Props, 'value' | 'selected' | 'shown'>) {
  const sun = shadow && !conditions.length && sunTimes(day, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
  const late = missing.filter((id) => id !== 'avalanches')
  return (
    <div className="m-weather-key">
      {day !== selected && <p>{selected ? `The map shows today: ${dayName(selected)} is too far ahead` : 'No day selected: the map shows today'}</p>}
      {late.length > 0 && <p>{late.map((id) => NAMES[id] ?? itemTile(id).label).join(', ')}: {until && until < day ? `no forecast yet, until ${dayName(until)}` : 'no forecast for this day'}</p>}
      {missing.includes('avalanches') && <p>Avalanches: no bulletin for this day yet. <a href={BULLETIN_PAGE} target="_blank" rel="noreferrer">SLF ↗</a></p>}
      {!conditions.length && <p>{sun ? `Sunrise ${hhmm(sun.rise)}, sunset ${hhmm(sun.set)}` : 'No weather layer is on'}</p>}
    </div>
  )
}
