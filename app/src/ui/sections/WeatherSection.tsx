import type { StageWeather } from '../../data_providers/meteoswiss/api'
import { Section } from './Section'
import { icon, temp } from '../../data_providers/meteoswiss/weather'

const DAYS = 7

/** MeteoSwiss forecast for the next 7 days at the stage's nearest forecast point. */
export function WeatherSection({ weather, dates, highlight }: { weather: StageWeather; dates: string[]; highlight: string }) {
  return (
    <Section className="weather" title="Weather">
      <ol className="weather-days">
        {dates.slice(0, DAYS).map((date, i) => {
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
    </Section>
  )
}
