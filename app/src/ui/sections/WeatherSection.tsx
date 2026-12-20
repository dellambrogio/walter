import { useLayoutEffect, useRef } from 'react'
import type { StageWeather } from '../../data_providers/meteoswiss/api'
import { Section } from './Section'
import { useScrollFade } from '../shared/useScrollFade'
import { icon, temp } from '../../data_providers/meteoswiss/weather'

const DAYS = 7

/** MeteoSwiss forecast for the next 7 days at the stage's nearest forecast point. On a phone the days scroll
 *  sideways, 5 in view, the hiking day scrolled into it. A click on a day makes it the hiking day (`onDay`). */
export function WeatherSection({ weather, dates, highlight, onDay }: { weather: StageWeather; dates: string[]; highlight: string; onDay?: (day: string) => void }) {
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
                aria-label={`Hiking day: ${name}`} title={onDay && date !== highlight ? `Make ${name} the hiking day` : undefined} onClick={() => onDay?.(date)}>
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
    </Section>
  )
}
