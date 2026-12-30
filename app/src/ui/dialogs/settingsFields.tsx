// The settings' fields, shared by the Settings dialog and the first visit's Welcome panel: each saves what's picked
// at once (the start station through onOrigin, which the caller saves)

import { LocateFixed } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CalendarApp, Origin, Theme } from '../../storage/store'
import { LUNCH_OPTIONS, saveCalendar, saveLunch, saveNoTransit, saveTheme } from '../../storage/store'
import { WEEKDAYS } from '../shared/dates'
import { findStations, stationsNear, type Station } from '../../data_providers/sbb/transport'
import { TimetableDown } from '../trip/TimetableDown'
import { useNoTransit } from '../trip/useNoTransit'

type Near = 'asking' | 'denied' | 'unknown' | 'down' | (Station & { distance_m: number })[]
const NEAR_SAYS = {
  asking: 'Looking for stations near you…',
  denied: 'Walter may not see where you are. Allow it in your browser’s settings, or search a station.',
  unknown: 'Your position could not be found. Search a station instead.',
}

/** The device's position, asked for only when Locate me is pressed */
const whereAmI = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000, maximumAge: 300_000 })
  })

const away = (m: number) => (m < 950 ? `${Math.max(100, Math.round(m / 100) * 100)} m` : `${(m / 1000).toFixed(1)} km`)

/** The start station: the current one with Remove, a search for another, and Locate me for those nearby */
export function StationField({ origin, onOrigin }: { origin: Origin | null; onOrigin: (origin: Origin | null) => void }) {
  const [query, setQuery] = useState('')
  // The last answer, and the search it's for: it stays while the next one is asked. stations null: no answer
  const [found, setFound] = useState<{ query: string; stations: Station[] | null } | null>(null)
  const [attempt, setAttempt] = useState(0) // Try again asks once more
  const [near, setNear] = useState<Near | null>(null) // what Locate me found; null: not asked
  const nearAsk = useRef(0) // only the last press's answer counts, and none after typing
  const asked = query.trim()

  const forgetNear = () => {
    nearAsk.current++
    setNear(null)
  }
  const locate = async () => {
    const ask = ++nearAsk.current
    const say = (n: Near) => ask === nearAsk.current && setNear(n)
    setQuery('')
    setNear('asking')
    let position: GeolocationPosition
    try {
      position = await whereAmI()
    } catch (e) {
      say((e as GeolocationPositionError).code === 1 ? 'denied' : 'unknown') // 1: PERMISSION_DENIED
      return
    }
    if (ask !== nearAsk.current) return
    await stationsNear([position.coords.longitude, position.coords.latitude]).then(say, () => say('down'))
  }
  const pick = ({ name, lon, lat }: Station) => {
    onOrigin({ name, lon, lat, departure: origin?.departure })
    setQuery('')
    forgetNear()
  }

  useEffect(() => {
    if (asked.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      findStations(asked, controller.signal)
        .then((stations) => setFound({ query: asked, stations }))
        .catch((e: Error) => e.name !== 'AbortError' && setFound({ query: asked, stations: null }))
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [asked, attempt])

  return (
    <>
      <div className="settings-row">
        <span>Start station</span>
        {origin ? (
          <span className="settings-current">
            <strong>{origin.name}</strong>
            <button onClick={() => onOrigin(null)}>Remove</button>
          </span>
        ) : (
          <span className="muted">none</span>
        )}
      </div>
      <div className="station-search">
        <input
          className="search"
          type="search"
          placeholder={origin ? 'Another station…' : 'Search, e.g. Bern'}
          aria-label="Search a station"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            forgetNear()
          }}
        />
        {'geolocation' in navigator && (
          <button type="button" title="Stations near you" disabled={near === 'asking'} onClick={() => void locate()}>
            <LocateFixed size={16} aria-hidden="true" />
            Locate me
          </button>
        )}
      </div>
      {near === 'down' && <TimetableDown className="settings-hint" onRetry={() => void locate()} />}
      {near !== null && near !== 'down' && !Array.isArray(near) && <p className="settings-hint" role="status">{NEAR_SAYS[near]}</p>}
      {Array.isArray(near) && !near.length && <p className="settings-hint" role="status">No station near you. Search one instead.</p>}
      {Array.isArray(near) && !!near.length && (
        <ul className="settings-stations" aria-label="Stations near you">
          {near.map((s) => (
            <li key={`${s.name}/${s.lon}`}>
              <button className="station-near" onClick={() => pick(s)}>
                <span>{s.name}</span>
                <span className="muted">{away(s.distance_m)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {asked.length >= 2 && !found && <p className="settings-hint">Searching…</p>}
      {asked.length >= 2 && found?.stations === null && (
        <TimetableDown
          className="settings-hint"
          onRetry={() => {
            setFound(null)
            setAttempt((n) => n + 1)
          }}
        />
      )}
      {asked.length >= 2 && found?.stations?.length === 0 && (
        <p className="settings-hint" role="status">
          No station called “{found.query}”. Check the spelling, or try a place nearby.
        </p>
      )}
      {asked.length >= 2 && !!found?.stations?.length && (
        <ul className="settings-stations">
          {found.stations.map((s) => (
            <li key={`${s.name}/${s.lon}`}>
              <button onClick={() => pick(s)}>{s.name}</button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

const TRANSIT_OPTIONS: Option<boolean>[] = [
  { value: false, label: 'Public transport', title: 'Trains and buses there and back, from your start station' },
  { value: true, label: 'No public transport', title: 'Only the hike in the plan: you choose when it starts' },
]

/** With public transport or without: what each hike's plan starts with */
export function TransitField({ id }: { id: string }) {
  const none = useNoTransit()
  return (
    <div className="settings-field">
      <span id={id}>Getting there</span>
      <Segmented label={id} value={none} options={TRANSIT_OPTIONS} onChange={saveNoTransit} />
    </div>
  )
}

/** Leaving at: the start station's departure time (only with a start station) */
export function DepartureField({ origin, onOrigin }: { origin: Origin; onOrigin: (origin: Origin) => void }) {
  return (
    <label className="settings-row">
      Leaving at
      <input type="time" value={origin.departure ?? '08:00'} onChange={(e) => e.target.value && onOrigin({ ...origin, departure: e.target.value })} />
    </label>
  )
}

/** The usual hiking weekday, or none (null, the default: the hiking day starts as tomorrow); `value`/`onChange` let the caller hold it */
export function WeekdayField({ id, value, onChange }: { id: string; value: number | null; onChange: (day: number | null) => void }) {
  return (
    <div className="settings-field">
      <span id={id}>Usual day</span>
      <Segmented
        label={id}
        className="weekdays"
        value={value}
        options={[{ value: null, label: 'None', title: 'No usual day: tomorrow' }, ...WEEKDAYS.map((w) => ({ value: w.day, label: w.name.slice(0, 2), title: w.name }))]}
        onChange={onChange}
      />
      <p className="settings-hint">{value === null ? 'The calendar starts on tomorrow.' : `The calendar starts on the next ${WEEKDAYS.find((w) => w.day === value)?.name}.`}</p>
    </div>
  )
}

/** The lunch break a day's plan starts with */
export function LunchField({ id, value, onChange }: { id: string; value: number; onChange: (minutes: number) => void }) {
  return (
    <div className="settings-field">
      <span id={id}>Lunch break, minutes</span>
      <Segmented
        label={id}
        value={value}
        options={LUNCH_OPTIONS.map((m) => ({ value: m, label: String(m), title: m ? `${m} min` : 'No lunch break' }))}
        onChange={(minutes) => {
          saveLunch(minutes)
          onChange(minutes)
        }}
      />
    </div>
  )
}

const CALENDAR_OPTIONS: Option<CalendarApp>[] = [
  { value: 'google', label: 'Google', title: 'Google Calendar: its page in a new tab, the Calendar app on Android' },
  { value: 'apple', label: 'Apple', title: 'Apple Calendar: a calendar file (.ics) it opens (most calendar apps do)' },
  { value: 'microsoft', label: 'Microsoft', title: 'Outlook on the web (Outlook.com), in a new tab' },
]

/** The calendar "Add to calendar" puts the day in */
export function CalendarField({ id, value, onChange }: { id: string; value: CalendarApp; onChange: (calendar: CalendarApp) => void }) {
  return (
    <div className="settings-field">
      <span id={id}>Your calendar</span>
      <Segmented
        label={id}
        value={value}
        options={CALENDAR_OPTIONS}
        onChange={(calendar) => {
          saveCalendar(calendar)
          onChange(calendar)
        }}
      />
    </div>
  )
}

const THEME_OPTIONS: Option<Theme>[] = [
  { value: 'system', label: 'System preference', title: 'Dark or white, as your device' },
  { value: 'dark', label: 'Dark', title: 'Always dark' },
  { value: 'light', label: 'White', title: 'Always white' },
]

/** The interface's look: the system's, dark or white */
export function ThemeField({ id, value, onChange }: { id: string; value: Theme; onChange: (theme: Theme) => void }) {
  return (
    <Segmented
      label={id}
      className="themes"
      value={value}
      options={THEME_OPTIONS}
      onChange={(theme) => {
        saveTheme(theme)
        onChange(theme)
      }}
    />
  )
}

type Option<T> = { value: T; label: string; title: string }

/** A row of buttons, all the options in view, the chosen one pressed: a radio group */
function Segmented<T>({ label, value, options, onChange, className = '' }: { label: string; value: T; options: Option<T>[]; onChange: (value: T) => void; className?: string }) {
  return (
    <div className={`segmented ${className}`} role="radiogroup" aria-labelledby={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} title={o.title} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
