// The day at a glance, from left to right: the hike's weather by the hour, the day drawn as a bar
// over the daylight and the dark, the hours, sunrise and sunset. In Plan's summary card. Share sends the same as a picture (sharing/picture)

import type { CSSProperties } from 'react'
import { symbolIcon, temp } from '../../data_providers/meteoswiss/weather'
import { hhmm } from '../../data_providers/sbb/clock'
import { layStrip, TWILIGHT } from '../trip/dayStrip'
import type { DayProps } from '../trip/dayParts'

/** brief: in Plan's overview, which says itself when there's no forecast; the bar alone shows the light */
export function DayStrip({ day, out, back, hike, hours, place, brief = false }: Pick<DayProps, 'day' | 'out' | 'back' | 'hike' | 'hours' | 'place'> & { brief?: boolean }) {
  const { trips, x, written, weather, sun } = layStrip({ day, rides: [out.selected, back.selected], hike, hours, place })
  const at = (minutes: number) => `${x(minutes) * 100}%`
  const span = (start: number, end: number): CSSProperties => ({ left: at(start), width: `${(x(end) - x(start)) * 100}%` })
  const [dark, light] = ['var(--strip-dark)', 'var(--strip-light)']
  const sky = sun && `linear-gradient(to right, ${dark} ${at(sun.rise - TWILIGHT)}, ${light} ${at(sun.rise)}, ${light} ${at(sun.set)}, ${dark} ${at(sun.set + TWILIGHT)})`
  const { lunch } = hike
  const says = [`${hike.title}, ${hhmm(hike.start)} to ${hhmm(hike.end)}`, sun && `sunrise ${hhmm(sun.rise)}, sunset ${hhmm(sun.set)}`,
    ...weather.filter((w) => !w.away && w.temp !== null).map((w) => `from ${hhmm(w.start)} ${temp(w.temp!)}°`)].filter(Boolean).join('; ')
  return (
    <div className="m-strip-day" role="img" aria-label={says}>
      {weather.length > 0 ? (
        <div className="m-strip-sky">
          {weather.map((w) => (
            <span key={w.start} className={w.away ? 'away' : undefined} style={span(w.start, w.end)}>
              <i>{symbolIcon(w.symbol)}</i>{w.temp !== null && `${temp(w.temp)}°`}
            </span>
          ))}
        </div>
      ) : !brief && <p className="muted">No weather by the hour for this day yet.</p>}
      <div className="m-strip-bar" style={{ background: sky || light }}>
        {trips.map((r) => <span key={r.start} className="ride" style={span(r.start, r.end)} />)}
        <span className="hike" style={{ ...span(hike.start, hike.end), background: hike.color }} />
        {lunch.minutes > 0 && <span className="lunch" style={span(lunch.start, lunch.start + lunch.minutes)} />}
      </div>
      <div className="m-strip-hours">
        {written.map((h) => <span key={h} style={{ left: at(h * 60) }}>{h}</span>)}
      </div>
      {sun && !brief && <p className="m-strip-sun"><span>Sunrise {hhmm(sun.rise)}</span><span>Sunset {hhmm(sun.set)}</span></p>}
    </div>
  )
}
