// The weather in figures in Plan's Check, over the hours of the hike: its symbols, hour by hour, are over the steps (DayStrip)

import type { DayWeather, HourWeather } from '../../data_providers/meteoswiss/api'
import { temp } from '../../data_providers/meteoswiss/weather'
import { wayFigures } from './wayFigures'

const mm = (v: number) => (v < 0.1 ? 'None' : `${v.toFixed(1)} mm`)

/** hours: those of the hike, empty when there's no forecast by the hour; then the whole day's */
export function WeatherFigures({ hours, day }: { hours: HourWeather[]; day: DayWeather | null | undefined }) {
  const way = hours.length ? wayFigures(hours) : null
  const [low, high] = way ? [way.low, way.high] : [day?.tmin ?? null, day?.tmax ?? null]
  const rain = way ? way.rain : (day?.precip_mm ?? null)
  const rows: [string, string | null, string?][] = [
    ['Temperature', low === null || high === null ? null : temp(low) === temp(high) ? `${temp(low)} °C` : `${temp(low)}…${temp(high)} °C`],
    ['Rain or snow', rain === null ? null : mm(rain), way?.chance != null && rain !== null && rain >= 0.1 ? `${way.chance} % likely` : undefined],
    ['Sunshine', way?.sun == null ? null : way.sun < 60 ? `${Math.round(way.sun)} min` : `${Math.floor(way.sun / 60)} h ${String(Math.round(way.sun % 60)).padStart(2, '0')}`],
    ['Gusts, up to', way?.gust == null ? null : `${Math.round(way.gust)} km/h`],
  ]
  const known = rows.filter(([, value]) => value !== null)
  return known.length ? (
    <dl className="m-figures">{known.map(([name, value, more]) => <div key={name}><dt>{name}</dt><dd>{value}{more && <small>{more}</small>}</dd></div>)}</dl>
  ) : <p className="muted">No forecast for this day yet.</p>
}

export const WayWeather = (p: { hours: HourWeather[]; day: DayWeather | null | undefined }) => (
  <section aria-label="Weather">
    <h3>{p.hours.length ? 'Weather on the way' : 'Weather that day'}</h3>
    <WeatherFigures {...p} />
  </section>
)
