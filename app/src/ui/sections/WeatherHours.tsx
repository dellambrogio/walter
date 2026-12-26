import type { HourWeather, StageWeather } from '../../data_providers/meteoswiss/api'
import { freezing } from '../../data_providers/meteoswiss/api'
import { symbolIcon, temp } from '../../data_providers/meteoswiss/weather'

const ONE_HEIGHT_M = 150 // a hike flatter than this (about 1 °C) has one temperature
const metres = (m: number) => `${m.toLocaleString('en')} m`
const degrees = (t: number | null) => (t === null ? '–' : `${temp(t)}°`)
const whole = (v: number | null) => (v === null ? '–' : Math.round(v))

/** "0", "0.4", "0.4–2.1": the rain expected, to what it stays under 9 times in 10 when that's clearly more */
function rainRange({ rain, rain_max }: HourWeather): string {
  if (rain === null) return '–'
  const mm = (v: number) => (v < 0.1 ? '0' : v.toFixed(1))
  return rain_max !== null && rain_max >= rain + 0.5 ? `${mm(rain)}–${mm(rain_max)}` : mm(rain)
}

/** A day of the forecast hour by hour: the symbol, the temperature at the hike's lowest and highest point, rain and its
 *  chance, sunshine and gusts, with the freezing level over them */
export function WeatherHours({ hours, at }: { hours: HourWeather[]; at: StageWeather }) {
  const zero = freezing(hours)
  const both = at.top_m - at.low_m >= ONE_HEIGHT_M
  return (
    <>
      {zero && <p className="stage-line">Freezing level <strong>{zero}</strong></p>}
      <table className="weather-hours">
        <thead>
          <tr>
            <th scope="col" aria-label="Hour" />
            <th scope="col" aria-label="Weather" />
            <th scope="col" title="Temperature at the lowest point">{metres(at.low_m)}</th>
            {both && <th scope="col" title="Temperature at the highest point">{metres(at.top_m)}</th>}
            <th scope="col">Rain<small>mm</small></th>
            <th scope="col">Chance<small>%</small></th>
            <th scope="col">Sun<small>min</small></th>
            <th scope="col">Gusts<small>km/h</small></th>
          </tr>
        </thead>
        <tbody>
          {hours.map((h) => (
            <tr key={h.hour}>
              <th scope="row">{String(h.hour).padStart(2, '0')}:00</th>
              <td className="weather-icon">{symbolIcon(h.symbol)}</td>
              <td>{degrees(h.low)}</td>
              {both && <td>{degrees(h.top)}</td>}
              <td className={h.rain ? 'weather-rain' : 'muted'}>{rainRange(h)}</td>
              <td className={h.chance ? undefined : 'muted'}>{whole(h.chance)}</td>
              <td className={h.sun ? undefined : 'muted'}>{whole(h.sun)}</td>
              <td>{whole(h.gust)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        MeteoSwiss forecast for {at.point} ({metres(at.point_m)}), the temperatures at the hike’s heights. Rain and snow: the amount expected; after the
        dash, one it stays under 9 times in 10.
      </p>
    </>
  )
}
