import { useCallback, useMemo, useRef, useState } from 'react'
import { dayHours, daySummary, type DayWeather, type StageWeather } from '../../data_providers/meteoswiss/api'
import { Section } from './Section'
import { useHours } from './useHours'
import { WeatherHours } from './WeatherHours'
import { todayIso } from '../shared/dates'
import { CalMenu, Chevron } from '../trip/CalMenu'
import { icon, temp } from '../../data_providers/meteoswiss/weather'

const DAYS = 7
const swissHour = () => Number(new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hour12: false }).slice(0, 2)) % 24

let hoursOpen = false // kept from one hike to the next, until the page is reloaded

/** A day's forecast on one line: "Sat 2 Jan", its symbol, its highest and lowest temperature, its rain */
function DayRow({ date, day }: { date: string; day: DayWeather | null | undefined }) {
  return (
    <span className="weather-row">
      <span>{new Date(`${date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
      {day ? (
        <>
          <span className="weather-icon">{icon(day)}</span>
          <span className="weather-temp">
            {day.tmax !== null ? `${temp(day.tmax)}°` : '–'} <small>{day.tmin !== null ? `${temp(day.tmin)}°` : ''}</small>
          </span>
          <span className="weather-rain">{day.precip_mm === null ? '' : `${day.precip_mm < 0.1 ? 0 : day.precip_mm.toFixed(1)} mm`}</span>
        </>
      ) : (
        <span className="muted weather-none">no forecast</span>
      )}
    </span>
  )
}

/** MeteoSwiss forecast at the stage's nearest forecast point: a drop-down field with the hiking day's (today's without
 *  one), as the stops' and the Plan's, that pulls down the next 7 days. A day picked there becomes the hiking day (`onDay`)
 *  and unfolds its hours, when the bundle has them; `time` (the dock's, in minutes) marks its hour there, null the day. */
export function WeatherSection({ weather, dates, highlight, onDay, time }: { weather: StageWeather; dates: string[]; highlight: string; onDay?: (day: string) => void; time: number | null }) {
  const [listed, setListed] = useState(false) // the days, pulled down
  const field = useRef<HTMLButtonElement>(null)
  const close = useCallback((refocus: boolean) => {
    if (refocus) field.current?.focus()
    setListed(false)
  }, [])
  const [open, setOpen] = useState(hoursOpen)
  const unfold = (to: boolean) => setOpen((hoursOpen = to))
  const file = useHours(weather.point_key)
  const shown = highlight || dates[0] // no day picked: today
  const hours = useMemo(
    () => (file ? dayHours(file, weather, shown, { date: todayIso(), hour: swissHour() }) : []),
    [file, weather, shown],
  )
  const day = useMemo(() => (file && hours.length ? daySummary(dayHours(file, weather, shown, { date: '', hour: 0 })) : null), [file, hours, weather, shown])
  return (
    <Section className="weather" title="Weather">
      <div className="stop-pick weather-pick">
        <button type="button" ref={field} className="stop-field cal-pick" aria-expanded={listed} title="The next days' forecast: choose the hiking day" onClick={() => setListed(!listed)}>
          <DayRow date={shown} day={weather.days[dates.indexOf(shown)]} />
          <Chevron />
        </button>
        {listed && (
          <CalMenu className="stops days" label="Weather by day" onClose={close}>
            <ul>
              {dates.slice(0, DAYS).map((date, i) => {
                const name = new Date(`${date}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
                return (
                  <li key={date}>
                    <button type="button" disabled={!onDay} aria-pressed={date === highlight} title={onDay && date !== highlight ? `Make ${name} the hiking day` : undefined}
                      onClick={() => {
                        close(true)
                        unfold(true)
                        onDay?.(date)
                      }}>
                      <DayRow date={date} day={weather.days[i]} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </CalMenu>
        )}
      </div>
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
