import type { DaySummary, HourWeather, StageWeather } from '../../data_providers/meteoswiss/api'
import { freezing, HIKING } from '../../data_providers/meteoswiss/api'
import { symbolIcon, temp } from '../../data_providers/meteoswiss/weather'

const ONE_HEIGHT_M = 150 // a hike flatter than this (about 1 °C) has one temperature
const metres = (m: number) => `${m.toLocaleString('en')} m`
const degrees = (t: number | null) => (t === null ? '–' : `${temp(t)}°`)
const whole = (v: number | null) => (v === null ? '–' : Math.round(v))

const mm = (v: number) => (v < 0.1 ? '0' : v.toFixed(1))

/** "0", "0.4", "0.4–2.1": the rain expected, to what it stays under 9 times in 10 when that's clearly more */
function rainRange({ rain, rain_max }: HourWeather): string {
  if (rain === null) return '–'
  return rain_max !== null && rain_max >= rain + 0.5 ? `${mm(rain)}–${mm(rain_max)}` : mm(rain)
}

/** A day of the forecast hour by hour: the symbol, the temperature at the hike's lowest and highest point, rain and its
 *  chance, sunshine and gusts, with the freezing level over them. The day comes first (`day`, `symbol` its own), marked unless an hour is picked (`hour`) */
export function WeatherHours({ hours, day, symbol, hour, at }: { hours: HourWeather[]; day: DaySummary; symbol: number | null; hour: number | null; at: StageWeather }) {
  const zero = freezing(hours)
  const both = at.top_m - at.low_m >= ONE_HEIGHT_M
  const picked = hours.some((h) => h.hour === hour) ? hour : null // none, or one that's over or at night: the day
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
          <tr className={picked === null ? 'weather-day-row selected' : 'weather-day-row'} aria-current={picked === null || undefined}>
            <th scope="row">Day</th>
            <td className="weather-icon">{symbolIcon(symbol)}</td>
            <td title="Mean temperature">{degrees(day.low)}</td>
            {both && <td title="Mean temperature">{degrees(day.top)}</td>}
            <td className={day.rain ? 'weather-rain' : 'muted'} title="In all">{day.rain === null ? '–' : mm(day.rain)}</td>
            <td title="The highest">{whole(day.chance)}</td>
            <td title="In all">{day.sun === null ? '–' : day.sun < 60 ? whole(day.sun) : `${Math.round(day.sun / 60)} h`}</td>
            <td title="The highest">{whole(day.gust)}</td>
          </tr>
          {hours.map((h) => (
            <tr key={h.hour} className={h.hour === picked ? 'selected' : undefined} aria-current={h.hour === picked || undefined}>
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
        Day: {HIKING.from}:00 to {HIKING.to}:00, the mean temperature, the rain and sunshine in all, the highest chance and gust. MeteoSwiss forecast for {at.point} ({metres(at.point_m)}), the temperatures at the hike’s heights. Rain and snow: the amount expected; after the
        dash, one it stays under 9 times in 10.
      </p>
    </>
  )
}
