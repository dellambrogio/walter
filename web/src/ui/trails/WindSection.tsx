import { compass, type TrailWind } from '../../data_providers/meteoswiss/api'
import { GUST_BANDS, gustBand } from '../../layers/wind'
import { Section } from '../sections/Section'

/** The hiking day's wind at a trail, per hour (8, 10 … 16): the mean wind, the way it blows, and the gusts; the
 *  day's highest gust stressed. The strongest over the trail's points (MeteoSwiss's ICON-CH1, ~2 km). */
export function WindSection({ wind, where = 'on the trail' }: { wind: TrailWind; where?: string }) {
  return (
    <Section title="Wind">
      <p className="stage-line">
        Gusts up to <strong>{wind.gust} km/h</strong> {where}, wind up to {wind.speed} km/h
      </p>
      <table className="wind-hours">
        <thead>
          <tr>
            {wind.hours.map((h) => (
              <th key={h.hour} scope="col">{String(h.hour).padStart(2, '0')}:00</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {wind.hours.map((h) => (
              <td key={h.hour} title={`Wind ${h.speed} km/h from ${compass(h.from)}`}>
                <span className="wind-arrow" style={{ transform: `rotate(${h.from + 180}deg)` }} aria-hidden="true">↑</span>
                {h.speed} <span className="muted">{compass(h.from)}</span>
              </td>
            ))}
          </tr>
          <tr>
            {wind.hours.map((h) => {
              const color = GUST_BANDS[gustBand(h.gust)][1]
              return (
                <td key={h.hour} className={h.gust === wind.gust ? 'wind-top' : undefined} title={`Gusts up to ${h.gust} km/h`}>
                  <span className="wind-gust" style={{ borderColor: color ?? 'transparent' }}>{h.gust}</span>
                </td>
              )
            })}
          </tr>
        </tbody>
      </table>
      <p className="muted">
        Wind and gusts in km/h, 10 m above the ground, the strongest along the trail. MeteoSwiss forecast (ICON-CH1, ~2 km): a hint; in a forest it's
        calmer, and a narrow valley may have its own.
      </p>
    </Section>
  )
}
