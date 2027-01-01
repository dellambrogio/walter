// The weather in Plan's Go?, hour by hour over the hours of the hike: what the overview's strip has no room for

import type { HourWeather } from '../../data_providers/meteoswiss/api'
import { symbolIcon, symbolSky, temp, type Sky } from '../../data_providers/meteoswiss/weather'
import { hhmm } from '../../data_providers/sbb/clock'
import { sunTimes } from '../shared/sun'
import type { DayPlan } from '../trip/calendar'
import { sunshine, whileOut, zeroLevel } from './goHours'

const SAYS: Record<Sky, string> = { sun: 'Sunny', partly: 'Partly sunny', cloud: 'Cloudy', rain: 'Rain', snow: 'Snow' }
const degrees = ({ low, top }: HourWeather) => {
  const known = [low, top].filter((t) => t !== null)
  if (!known.length) return '–'
  const [from, to] = [temp(Math.min(...known)), temp(Math.max(...known))]
  return `${from === to ? from : `${from}…${to}`}°`
}

/** hours: the whole day's, empty without a forecast by the hour; then `day`, the day's weather in a line. page: the forecast at MeteoSwiss */
export function GoWeather({ plan, hours, day, place, page }: { plan: DayPlan | null; hours: HourWeather[]; day: string; place: { lat: number; lon: number }; page: { name: string; url: string } | null }) {
  const rows = plan ? whileOut(hours, plan.hike) : []
  const zero = zeroLevel(rows)
  const sun = plan && sunTimes(plan.day, place.lat, place.lon)
  const facts = [
    ['Sunshine', sunshine(rows)],
    ['Freezing level', zero],
    ['Sunrise', sun && hhmm(sun.rise)],
    ['Sunset', sun && hhmm(sun.set)],
  ].filter(([, value]) => value)
  return (
    <section className="m-go" aria-labelledby="go-weather">
      <div className="m-go-head">
        <h3 id="go-weather">Weather</h3>
        {page && <a className="m-forecast" href={page.url} target="_blank" rel="noopener noreferrer" title={`The forecast for ${page.name}`} aria-label={`MeteoSwiss: the forecast for ${page.name}`}>MeteoSwiss ↗</a>}
      </div>
      {rows.length ? (
        <table className="m-hours">
          <thead>
            <tr><th scope="col">Hour</th><th scope="col">Sky</th><th scope="col">Temp.</th><th scope="col">Rain, snow</th><th scope="col">Gusts</th></tr>
          </thead>
          <tbody>
            {rows.map((h) => {
              const sky = h.symbol === null ? null : symbolSky(h.symbol)
              return (
                <tr key={h.hour}>
                  <th scope="row">{h.hour}</th>
                  <td>{sky ? <span role="img" aria-label={SAYS[sky]}>{symbolIcon(h.symbol)}</span> : '–'}</td>
                  <td>{degrees(h)}</td>
                  <td>{h.rain === null ? '–' : `${h.rain < 0.1 ? '0' : h.rain.toFixed(1)} mm`}{h.chance !== null && <small>{Math.round(h.chance)} % likely</small>}</td>
                  <td>{h.gust === null ? '–' : <>{Math.round(h.gust)} <small>km/h</small></>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : <p className="muted">{day}{hours.length || day.startsWith('No') ? '' : '. Not by the hour yet.'}</p>}
      {facts.length > 0 && <dl className="m-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
    </section>
  )
}
