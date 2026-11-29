import type { StageWeather } from '../data_providers/meteoswiss/api'
import { Section } from './Section'
import { shortDay, summary } from '../data_providers/meteoswiss/weather'

const m = (v: number) => `${v.toLocaleString('de-CH')} m`
const runTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' })

/** MeteoSwiss forecast for the coming days at the stage's nearest forecast point. */
export function WeatherSection({ weather, dates, run, highlight }: { weather: StageWeather; dates: string[]; run: string; highlight: string }) {
  const { top_m, low_m } = weather
  return (
    <Section className="weather" title="Weather">
      <ol>
        {dates.map((date, i) => {
          const d = weather.days[i]
          return (
            <li key={date} className={date === highlight ? 'selected' : undefined}>
              <span className="weather-day">{shortDay(date)}</span>
              <span>
                {d ? summary(d) : <span className="muted">no forecast</span>}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="muted source">
        Forecast for {weather.point} ({m(weather.point_m)}); temperatures from the top ({m(top_m)}) to the lowest
        point ({m(low_m)}), estimated · Source: MeteoSwiss, run {runTime(run)}
      </p>
    </Section>
  )
}
