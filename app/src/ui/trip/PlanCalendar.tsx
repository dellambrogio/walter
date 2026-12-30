import { useCallback, useRef, useState, type ReactNode } from 'react'
import { formatHours } from '../shared/format'
import type { HourWeather } from '../../data_providers/meteoswiss/api'
import { symbolIcon, symbolSky, temp } from '../../data_providers/meteoswiss/weather'
import type { Trip } from '../../data_providers/sbb/api'
import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { sunTimes } from '../shared/sun'
import { LUNCH_OPTIONS } from '../../storage/store'
import { CalMenu, Chevron } from './CalMenu'
import { changes } from './legs'
import { TicketLink } from './TicketLink'
import { TripMenu, type TripWay } from './TripMenu'

// The day as a calendar's day view: the hours, a block per trip, the hike with its lunch break, the time to spare
// before the way back; in a column beside them the forecast for each hour there, sunrise and sunset. Times are minutes since midnight of the day (clock.ts).
const PX_PER_HOUR = 52 // two lines of text in a 40-minute trip
const LINE_PX = 17 // a line of text, in the blocks and in the column beside them
const MIN_TRIP_PX = 49 // its field and a line under it
const MIN_TRIP = (MIN_TRIP_PX / PX_PER_HOUR) * 60 // in minutes

const FIELD_PX = 30 // the field at the top of a trip, and the room above it

const MIN_LUNCH_PX = 24
const NONE_PX = 34 // "No public transport", above the hike

let skyShown = false // the hike's box in its weather's colours: kept from one hike to the next, until the page is reloaded

const START_PX = 28 // the hike's field, to pick when it starts
const STARTS = Array.from({ length: 21 }, (_, i) => 6 * 60 + i * 30) // 6:00 to 16:00

type Menu = 'out' | 'start' | 'lunch' | 'back'

type Props = {
  day: string
  out: TripWay
  back: TripWay
  hike: { start: number; end: number; lunch: { start: number; minutes: number }; title: string; detail: string; color: string } // color: its line's on the map
  onLunch: (minutes: number) => void
  onStart?: (minutes: number) => void // to pick when the hike starts; without it, the connection there says it
  readyAt: number // at the stop after the hike, walk included
  hours: HourWeather[] // the forecast at the hike that day; empty: none
  place: { lat: number; lon: number } // where the sun rises and sets for the plan: near the trail
}

export function PlanCalendar({ day, out: outWay, back: backWay, hike, onLunch, onStart, readyAt, hours, place }: Props) {
  const [open, setOpen] = useState<Menu | null>(null) // what's pulled down
  const [inSky, setInSky] = useState(skyShown)
  const cal = useRef<HTMLDivElement>(null)
  const close = useCallback((refocus: boolean) => {
    if (refocus) cal.current?.querySelector<HTMLElement>('.cal-pick[aria-expanded="true"]')?.focus()
    setOpen(null)
  }, [])
  const toggle = (menu: Menu) => setOpen((o) => (o === menu ? null : menu))
  const { selected: out } = outWay
  const { selected: back } = backWay
  const at = (iso: string) => minutesOf(iso, day)
  const first = Math.min(out ? Math.min(at(out.depart), at(out.arrive) - MIN_TRIP) : hike.start, hike.start)
  const last = Math.max(back ? Math.max(at(back.arrive), at(back.depart) + MIN_TRIP) : hike.end, hike.end)
  const from = Math.floor((outWay.none ? first - (NONE_PX / PX_PER_HOUR) * 60 : first) / 60) * 60
  const to = Math.ceil(last / 60) * 60
  const y = (minutes: number) => ((minutes - from) / 60) * PX_PER_HOUR
  const height = (start: number, end: number) => Math.max(y(end) - y(start), 3)
  // Lunch's box, in the hike, is a drop-down whole: a short break's is taller than its time, to be read and tapped
  const { lunch } = hike
  const lunchPx = Math.max(y(lunch.start + lunch.minutes) - y(lunch.start), MIN_LUNCH_PX)
  const fieldPx = onStart ? START_PX : 0
  const hikePx = Math.max(height(hike.start, hike.end), onStart ? START_PX + lunchPx : 0) // a short one's is taller than its time, for both fields
  const lunchTop = Math.max(Math.min(y(lunch.start) - y(hike.start), hikePx - lunchPx), fieldPx)
  const menuAt = (top: number, px: number) => ({ top, bottom: top + px, height: y(to) })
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
  // The hike's hours by their sky: the stripe at its right edge and, once that's clicked, its whole box, each hour's colour at its middle
  const skies = there.flatMap((h) => {
    const sky = h.symbol === null ? null : symbolSky(h.symbol)
    return sky && h.hour * 60 < hike.end ? [{ hour: h.hour, sky, top: y(h.hour * 60) - y(hike.start) }] : []
  })
  const stops = skies.map(({ sky, top }) => `color-mix(in srgb, var(--sky-${sky}) 38%, var(--panel)) ${top + PX_PER_HOUR / 2}px`)
  const skyFill = inSky && stops.length ? `linear-gradient(to bottom, ${[stops[0], ...stops].join(', ')})` : undefined // the first twice: a gradient needs two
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
    <div className="cal" ref={cal} style={{ height: y(to) }} role="group" aria-label="The day as a timeline">
      {Array.from({ length: (to - from) / 60 + 1 }, (_, i) => (
        <div key={i} className="cal-hour" style={{ top: i * PX_PER_HOUR }}>
          <span>{hhmm(from + i * 60)}</span>
        </div>
      ))}
      {out && <TripBlock way={outWay} trip={out} day={day} y={y} open={open === 'out'} onToggle={() => toggle('out')} />}
      {outWay.none && !outWay.trips.length && ( // no start station, or none found (yet): nothing to pick
        <div className="cal-block trip none" style={{ top: y(hike.start) - NONE_PX, height: NONE_PX - 2 }}>
          <span className="cal-none">No public transport</span>
        </div>
      )}
      {outWay.none && outWay.trips.length > 0 && (
        <button type="button" className="cal-block trip none cal-pick" style={{ top: y(hike.start) - NONE_PX, height: NONE_PX - 2 }}
          aria-expanded={open === 'out'} title={'No public transport\nChoose a connection'} onClick={() => toggle('out')}>
          <Field>No public transport</Field>
        </button>
      )}
      <div className={skyFill ? 'cal-block hike in-sky' : 'cal-block hike'} style={{ borderLeftColor: hike.color, background: skyFill, top: y(hike.start), height: hikePx }} title={`${hike.title}\n${hike.detail}`}>
        {skies.length > 0 && (
          <button type="button" className="cal-skies" aria-pressed={inSky} aria-label="Colour the hike by its weather"
            title={inSky ? "Back to grey" : "Colour the hike by its weather, hour by hour"} onClick={() => setInSky((skyShown = !inSky))}>
            {skies.map(({ hour, sky, top }) => (
              <span key={hour} className={`cal-sky ${sky}`} style={{ top, height: PX_PER_HOUR }} />
            ))}
          </button>
        )}
        {onStart && (
          <button type="button" className="cal-start cal-pick" aria-expanded={open === 'start'} title={`${hhmm(hike.start)}–${hhmm(hike.end)}\nChoose when to start`}
            onClick={() => toggle('start')}>
            <Field>{hhmm(hike.start)} → {hhmm(hike.end)}</Field>
          </button>
        )}
        <BlockText
          title={onStart ? hike.title : `${hhmm(hike.start)}–${hhmm(hike.end)} ${hike.title}`}
          detail={hike.detail}
          room={lunchTop - fieldPx}
        />
        <button
          type="button"
          className={`cal-lunch cal-pick${lunch.minutes ? '' : ' none'}`}
          style={{ top: lunchTop, height: lunchPx }}
          aria-expanded={open === 'lunch'}
          title={`${lunch.minutes ? `Lunch break ${hhmm(lunch.start)}–${hhmm(lunch.start + lunch.minutes)}` : 'No lunch break'}\nChoose how long`}
          onClick={() => toggle('lunch')}
        >
          {lunch.minutes ? `Lunch ${lunch.minutes} min` : 'No lunch'}
          <Chevron />
        </button>
      </div>
      {spare !== null && spare > 0 && (
        <div className="cal-block spare" style={{ top: y(readyAt), height: height(readyAt, readyAt + spare) }}>
          {height(readyAt, readyAt + spare) >= 16 && <span>{formatHours(spare / 60)} to spare</span>}
        </div>
      )}
      {back && <TripBlock way={backWay} trip={back} day={day} y={y} back open={open === 'back'} onToggle={() => toggle('back')} />}
      {there.map((h) => (
        <div key={h.hour} className="cal-weather" style={{ top: y(h.hour * 60), height: PX_PER_HOUR }} title={weatherTitle(h)}>
          <span>
            <i>{symbolIcon(h.symbol)}</i> {temps(h)}
          </span>
          {h.rain !== null && h.rain >= 0.1 && <span className={sunHours.includes(h.hour) ? 'cal-rain by-sun' : 'cal-rain'}>{sunHours.includes(h.hour) ? h.rain.toFixed(h.rain < 10 ? 1 : 0) /* no wider: the sun's time is beside it */ : `${h.rain.toFixed(1)} mm`}</span>}
        </div>
      ))}
      {sunMarks.map((m) => (
        <span key={m.key} className="cal-sun" style={{ top: sunTop(m.at) }} title={`${m.label} ${hhmm(m.at)}`}>
          <i>{m.key === 'rise' ? '☀↑' : '☀↓'}</i>{hhmm(m.at)}
        </span>
      ))}
      {open === 'out' && out && <TripMenu key="out" way={outWay} at={menuAt(Math.min(y(at(out.depart)), y(at(out.arrive)) - MIN_TRIP_PX), FIELD_PX)} onClose={close} />}
      {open === 'out' && outWay.none && <TripMenu key="none" way={outWay} at={menuAt(y(hike.start) - NONE_PX, NONE_PX - 2)} onClose={close} />}
      {open === 'start' && onStart && (
        <CalMenu className="start" label="When to start" at={menuAt(y(hike.start), START_PX)} onClose={close}>
          <ul>
            {STARTS.map((m) => (
              <li key={m}>
                <button type="button" aria-pressed={m === hike.start}
                  onClick={() => {
                    close(true)
                    if (m !== hike.start) onStart(m)
                  }}>
                  <strong>{hhmm(m)}</strong>
                  <span className="muted">ends {hhmm(m + hike.end - hike.start)}</span>
                </button>
              </li>
            ))}
          </ul>
        </CalMenu>
      )}
      {open === 'lunch' && (
        <CalMenu className="lunch" label="Lunch break" at={menuAt(y(hike.start) + lunchTop - 2, lunchPx + 4)} onClose={close}>
          <ul>
            {LUNCH_OPTIONS.map((m) => (
              <li key={m}>
                <button type="button" aria-pressed={m === lunch.minutes}
                  onClick={() => {
                    close(true)
                    if (m !== lunch.minutes) onLunch(m)
                  }}>
                  {m ? `${m} min` : 'No lunch'}
                </button>
              </li>
            ))}
          </ul>
        </CalMenu>
      )}
      {open === 'back' && back && <TripMenu key="back" way={backWay} at={menuAt(y(at(back.depart)), FIELD_PX)} onClose={close} />}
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
    <span className="cal-text" style={{ marginBlock: pad, maxHeight: lines * LINE_PX }}>
      <strong style={{ WebkitLineClamp: lines > 2 ? lines - 1 : lines }}>{title}</strong>
      <span>{detail}</span>
    </span>
  )
}

type TripBlockProps = { way: TripWay; trip: Trip; day: string; y: (minutes: number) => number; back?: boolean; open: boolean; onToggle: () => void }

/** A trip: a button that pulls down the way's other connections. A short one's is taller than its time, to be read and
 *  tapped: into the free room before the ride there, or after the one back, its bar still as long as the ride */
function TripBlock({ way, trip, day, y, back = false, open, onToggle }: TripBlockProps) {
  const start = minutesOf(trip.depart, day)
  const end = minutesOf(trip.arrive, day)
  const px = Math.max(y(end) - y(start), 3)
  const room = Math.max(px, MIN_TRIP_PX)
  const top = back ? y(start) : y(end) - room
  const lasts = formatHours((end - start) / 60)
  return (
    <>
      <button
        type="button"
        className={`cal-block trip cal-pick${px < room ? ' short' : ''}`}
        style={{ top, height: room }}
        aria-expanded={open}
        title={`${hhmm(start)}–${hhmm(end)} ${way.label} · ${lasts} · ${changes(trip.transfers)}\nChoose another connection`}
        onClick={onToggle}
      >
        {px < room && <i className="cal-ride" style={{ height: px, [back ? 'top' : 'bottom']: 0 }} />}
        <Field>
          {hhmm(start)} → {hhmm(end)}
        </Field>
        <BlockText title={way.label} detail={`${lasts} · ${changes(trip.transfers)}`} room={room - FIELD_PX} />
      </button>
      <div className="cal-ticket" style={{ top: top + 4 }}>
        <TicketLink href={way.tickets} small />
      </div>
    </>
  )
}

/** What's picked, drawn as a drop-down field: the button around it pulls the list down */
function Field({ children }: { children: ReactNode }) {
  return (
    <span className="cal-field">
      <span>{children}</span>
      <Chevron />
    </span>
  )
}
