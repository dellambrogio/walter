import { formatHours } from '../shared/format'
import type { HourWeather } from '../../data_providers/meteoswiss/api'
import { symbolIcon, symbolSky, temp } from '../../data_providers/meteoswiss/weather'
import type { Trip } from '../../data_providers/sbb/api'
import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { sunTimes } from '../shared/sun'

// The day as a calendar's day view: the hours, a block per trip, the hike with its lunch break, the time to spare
// before the way back; in a column beside them the forecast for each hour there, sunrise and sunset. Times are minutes since midnight of the day (clock.ts).
const PX_PER_HOUR = 46 // two lines of text in a 40-minute trip
const LINE_PX = 14 // a line of text, in the blocks and in the column beside them

const changes = (n: number) => (n === 0 ? 'direct' : n === 1 ? '1 change' : `${n} changes`)

type Props = {
  day: string
  out: Trip | null
  back: Trip | null
  hike: { start: number; end: number; lunch: { start: number; minutes: number } | null; title: string; detail: string }
  readyAt: number // at the stop after the hike, walk included
  origin: string
  startStop: string
  endStop: string
  hours: HourWeather[] // the forecast at the hike that day; empty: none
  place: { lat: number; lon: number } // where the sun rises and sets for the plan: near the trail
}

export function PlanCalendar({ day, out, back, hike, readyAt, origin, startStop, endStop, hours, place }: Props) {
  const at = (iso: string) => minutesOf(iso, day)
  const first = Math.min(out ? at(out.depart) : hike.start, hike.start)
  const last = Math.max(back ? at(back.arrive) : hike.end, hike.end)
  const from = Math.floor(first / 60) * 60
  const to = Math.ceil(last / 60) * 60
  const y = (minutes: number) => ((minutes - from) / 60) * PX_PER_HOUR
  const height = (start: number, end: number) => Math.max(y(end) - y(start), 3)
  const spare = back ? at(back.depart) - readyAt : null
  // The forecast is the hike's, not the trips': from its start to its end, or to the way back
  const until = Math.max(hike.end, back ? at(back.depart) : 0)
  const there = hours.filter((h) => (h.hour + 1) * 60 > hike.start && h.hour * 60 < until)
  // Sunrise and sunset, only where they fall within the hours shown
  const sun = sunTimes(day, place.lat, place.lon)
  const sunMarks = sun
    ? [
        { key: 'rise', label: 'Sunrise', at: sun.rise },
        { key: 'set', label: 'Sunset', at: sun.set },
      ].filter((m) => m.at >= from && m.at <= to)
    : []
  const forecast = (hour: number) => there.some((h) => h.hour === hour)
  /** The top of sunrise's or sunset's time in the column: at its minute, but under its hour's temperature and clear of the
   *  forecasts before and after */
  const sunTop = (minutes: number) => {
    const hour = Math.floor(minutes / 60)
    if (forecast(hour)) return y(hour * 60) + 3 + LINE_PX
    const top = forecast(hour - 1) ? Math.max(y(minutes) - 8, y(hour * 60)) : y(minutes) - 8
    return forecast(hour + 1) ? Math.min(top, y((hour + 1) * 60) - LINE_PX) : top
  }
  const sunHours = sunMarks.map((m) => Math.floor(m.at / 60))
  return (
    <div className="cal" style={{ height: y(to) }} role="img" aria-label="The day as a timeline">
      {Array.from({ length: (to - from) / 60 + 1 }, (_, i) => (
        <div key={i} className="cal-hour" style={{ top: i * PX_PER_HOUR }}>
          <span>{hhmm(from + i * 60)}</span>
        </div>
      ))}
      {out && <TripBlock trip={out} day={day} top={y(at(out.depart))} title={`${origin} → ${startStop}`} />}
      <div className="cal-block hike" style={{ top: y(hike.start), height: height(hike.start, hike.end) }} title={`${hike.title}\n${hike.detail}`}>
        {there.map((h) => {
          const sky = h.symbol === null ? null : symbolSky(h.symbol)
          return sky && <div key={h.hour} className={`cal-sky ${sky}`} style={{ top: y(h.hour * 60) - y(hike.start), height: PX_PER_HOUR }} />
        })}
        <BlockText
          title={`${hhmm(hike.start)}–${hhmm(hike.end)} ${hike.title}`}
          detail={hike.detail}
          room={hike.lunch ? y(hike.lunch.start) - y(hike.start) : height(hike.start, hike.end)}
        />
        {hike.lunch && (
          <span
            className="cal-lunch"
            style={{ top: y(hike.lunch.start) - y(hike.start), height: height(hike.lunch.start, hike.lunch.start + hike.lunch.minutes) }}
            title={`Lunch break ${hhmm(hike.lunch.start)}–${hhmm(hike.lunch.start + hike.lunch.minutes)}`}
          >
            {height(hike.lunch.start, hike.lunch.start + hike.lunch.minutes) >= 14 && `Lunch ${hike.lunch.minutes} min`}
          </span>
        )}
      </div>
      {spare !== null && spare > 0 && (
        <div className="cal-block spare" style={{ top: y(readyAt), height: height(readyAt, readyAt + spare) }}>
          {height(readyAt, readyAt + spare) >= 16 && <span>{formatHours(spare / 60)} to spare</span>}
        </div>
      )}
      {back && <TripBlock trip={back} day={day} top={y(at(back.depart))} title={`${endStop} → ${origin}`} />}
      {there.map((h) => (
        <div key={h.hour} className="cal-weather" style={{ top: y(h.hour * 60), height: PX_PER_HOUR }} title={weatherTitle(h)}>
          <span>
            <i>{symbolIcon(h.symbol)}</i> {temps(h)}
          </span>
          {h.rain !== null && h.rain >= 0.1 && <span className={sunHours.includes(h.hour) ? 'cal-rain by-sun' : 'cal-rain'}>{h.rain.toFixed(1)}{sunHours.includes(h.hour) ? '' : ' mm'}</span>}
        </div>
      ))}
      {sunMarks.map((m) => (
        <span key={m.key} className="cal-sun" style={{ top: sunTop(m.at) }} title={`${m.label} ${hhmm(m.at)}`}>
          {m.key === 'rise' ? '☀↑' : '☀↓'} {hhmm(m.at)}
        </span>
      ))}
    </div>
  )
}

/** "0…5°": at the hike's highest and lowest point, as on the small card; one where they're the same */
function temps({ low, top }: HourWeather): string {
  if (low === null || top === null) return ''
  return temp(low) === temp(top) ? `${temp(low)}°` : `${temp(top)}…${temp(low)}°`
}

function weatherTitle(h: HourWeather): string {
  const parts = [
    temps(h),
    h.rain !== null && `rain or snow ${h.rain.toFixed(1)} mm`,
    h.chance !== null && `chance ${h.chance} %`,
    h.sun !== null && `sunshine ${h.sun} min`,
    h.gust !== null && `gusts ${h.gust} km/h`,
  ]
  return `${hhmm(h.hour * 60)}–${hhmm((h.hour + 1) * 60)}: ${parts.filter(Boolean).join(', ')}`
}

/** A block's text over as many whole lines as its room (px) holds, the title first; none: on hover only */
function BlockText({ title, detail, room }: { title: string; detail: string; room: number }) {
  const pad = room < 3 * LINE_PX ? 1 : 3 // above and below: less in a low block
  const lines = Math.floor((room - 2 * pad) / LINE_PX)
  if (lines < 1) return null
  return (
    <div className="cal-text" style={{ marginBlock: pad, maxHeight: lines * LINE_PX }}>
      <strong style={{ WebkitLineClamp: lines }}>{title}</strong>
      <span>{detail}</span>
    </div>
  )
}

function TripBlock({ trip, day, top, title }: { trip: Trip; day: string; top: number; title: string }) {
  const start = minutesOf(trip.depart, day)
  const end = minutesOf(trip.arrive, day)
  const px = ((end - start) / 60) * PX_PER_HOUR
  const summary = `${hhmm(start)}–${hhmm(end)} ${title} · ${formatHours((end - start) / 60)} · ${changes(trip.transfers)}`
  return (
    <div className="cal-block trip" style={{ top, height: Math.max(px, 3) }} title={summary}>
      <BlockText title={`${hhmm(start)}–${hhmm(end)} · ${formatHours((end - start) / 60)} ${title}`} detail={changes(trip.transfers)} room={px} />
    </div>
  )
}
