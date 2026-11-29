import type { StageWeather } from '../data_providers/meteoswiss/api'
import { Section } from './Section'
import { icon, temp } from '../data_providers/meteoswiss/weather'

const m = (v: number) => `${v.toLocaleString('de-CH')} m`
const runTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' })

/** MeteoSwiss forecast for the coming days at the stage's nearest forecast point. */
export function WeatherSection({ weather, dates, run, highlight }: { weather: StageWeather; dates: string[]; run: string; highlight: string }) {
  const { top_m, low_m } = weather
  return (
    <Section className="weather" title="Weather">
      <ol className="weather-days">
        {dates.map((date, i) => {
          const d = weather.days[i]
          const at = new Date(`${date}T12:00`)
          return (
            <li key={date} className={date === highlight ? 'selected' : undefined}>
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
