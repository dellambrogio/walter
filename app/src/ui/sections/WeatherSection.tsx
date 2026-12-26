import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { dayHours, daySummary, fetchHours, type HoursFile, type StageWeather } from '../../data_providers/meteoswiss/api'
import { Section } from './Section'
import { WeatherHours } from './WeatherHours'
import { todayIso } from '../shared/dates'
import { useScrollFade } from '../shared/useScrollFade'
import { icon, temp } from '../../data_providers/meteoswiss/weather'

const DAYS = 7
const swissHour = () => Number(new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hour12: false }).slice(0, 2)) % 24

let hoursOpen = false // kept from one hike to the next, until the page is reloaded

/** MeteoSwiss forecast for the next 7 days at the stage's nearest forecast point. On a phone the days scroll
 *  sideways, 5 in view, the hiking day scrolled into it. A click on a day makes it the hiking day (`onDay`)
 *  and unfolds its hours, when the bundle has them; `time` (the dock's, in minutes) marks its hour there, null the day. */
export function WeatherSection({ weather, dates, highlight, onDay, time }: { weather: StageWeather; dates: string[]; highlight: string; onDay?: (day: string) => void; time: number | null }) {
  const ref = useRef<HTMLOListElement>(null)
  useScrollFade(ref) // on a phone the row fades at an edge with more days beyond it, like the filter chips
  useLayoutEffect(() => {
    const list = ref.current
    const day = list?.querySelector<HTMLElement>('li.selected')
    if (!list || !day || list.scrollWidth <= list.clientWidth) return
    // the row only, not the panel (scrollIntoView would scroll that too)
    const left = day.offsetLeft - list.offsetLeft
    if (left < list.scrollLeft || left + day.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollLeft = left - (list.clientWidth - day.offsetWidth) / 2
  }, [highlight])
  const [open, setOpen] = useState(hoursOpen)
  const unfold = (to: boolean) => setOpen((hoursOpen = to))
  const [file, setFile] = useState<{ point: string; hours: HoursFile | null } | null>(null)
  useEffect(() => {
    let live = true
    fetchHours(weather.point_key).then((hours) => live && setFile({ point: weather.point_key, hours }))
    return () => {
      live = false
    }
  }, [weather.point_key])
  const shown = highlight || dates[0] // no day picked: today
  const hours = useMemo(
    () => (file?.hours && file.point === weather.point_key ? dayHours(file.hours, weather, shown, { date: todayIso(), hour: swissHour() }) : []),
    [file, weather, shown],
  )
  const day = useMemo(() => (file?.hours && hours.length ? daySummary(dayHours(file.hours, weather, shown, { date: '', hour: 0 })) : null), [file, hours, weather, shown])
  return (
    <Section className="weather" title="Weather">
      <ol className="weather-days" ref={ref}>
        {dates.slice(0, DAYS).map((date, i) => {
          const d = weather.days[i]
          const at = new Date(`${date}T12:00`)
          const name = at.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
          return (
            <li key={date} className={date === highlight ? 'selected' : undefined}>
              <button type="button" className="weather-pick" disabled={!onDay} aria-pressed={date === highlight}
                aria-label={`Hiking day: ${name}`} title={onDay && date !== highlight ? `Make ${name} the hiking day` : undefined} onClick={() => { unfold(true); onDay?.(date) }}>
              <span className="weather-day">
                {at.toLocaleDateString('en-GB', { weekday: 'short' })} <b>{at.getDate()}</b>
              </span>
              {d ? (
                <>
                  <span className="weather-icon">{icon(d)}</span>
                  <span className="weather-temp">
                    {d.tmax !== null ? `${temp(d.tmax)}°` : '–'}
                    <small>{d.tmin !== null ? `${temp(d.tmin)}°` : ''}</small>
                  </span>
                  <span className="weather-rain">{d.precip_mm === null ? '' : `${d.precip_mm < 0.1 ? 0 : d.precip_mm.toFixed(1)} mm`}</span>
                </>
              ) : (
                <span className="muted">–</span>
              )}
              </button>
            </li>
          )
        })}
      </ol>
      {hours.length > 0 && (
        <>
          <button type="button" className="weather-unfold" aria-expanded={open} onClick={() => unfold(!open)}>
            <span className="fold-chevron" aria-hidden>▸</span>
            Hour by hour, {new Date(`${shown}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric' })}
          </button>
          {open && day && (
            <WeatherHours hours={hours} day={day} symbol={weather.days[dates.indexOf(shown)]?.symbol ?? null} hour={time === null ? null : Math.floor(time / 60)} at={weather} />
          )}
        </>
      )}
    </Section>
  )
}
