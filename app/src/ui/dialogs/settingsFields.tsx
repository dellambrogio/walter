// The settings' fields, shared by the Settings dialog and the first visit's Welcome panel: each saves what's picked
// at once (the start station through onOrigin, which the caller saves)

import { useEffect, useState } from 'react'
import type { CalendarApp, Origin } from '../../storage/store'
import { LUNCH_OPTIONS, saveAnimation, saveCalendar, saveLunch } from '../../storage/store'
import { WEEKDAYS } from '../shared/dates'
import { findStations, type Station } from '../../data_providers/sbb/transport'

/** The start station: the current one with Remove, and a search for another */
export function StationField({ origin, onOrigin }: { origin: Origin | null; onOrigin: (origin: Origin | null) => void }) {
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Station[]>([])

  useEffect(() => {
    if (query.trim().length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      findStations(query.trim(), controller.signal)
        .then(setFound)
        .catch(() => {})
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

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
      <input
        className="search"
        type="search"
        placeholder={origin ? 'Another station…' : 'Search a station, e.g. Bern'}
        aria-label="Search a station"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query.trim().length >= 2 && found.length > 0 && (
        <ul className="settings-stations">
          {found.map((s) => (
            <li key={`${s.name}/${s.lon}`}>
              <button
                onClick={() => {
                  onOrigin({ ...s, departure: origin?.departure })
                  setQuery('')
                }}
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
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

/** The usual hiking weekday; `value`/`onChange` let the caller hold it */
export function WeekdayField({ id, value, onChange }: { id: string; value: number | null; onChange: (day: number | null) => void }) {
  return (
    <div className="settings-field">
      <span id={id}>Weekday</span>
      <Segmented
        label={id}
        className="weekdays"
        value={value}
        options={[{ value: null, label: 'None', title: 'No weekday' }, ...WEEKDAYS.map((w) => ({ value: w.day, label: w.name.slice(0, 2), title: w.name }))]}
        onChange={onChange}
      />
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

const ANIMATION_OPTIONS: Option<boolean>[] = [
  { value: false, label: 'Off', title: 'Animate map off: the map stands still' },
  { value: true, label: 'On', title: 'Animate map on: trains, buses, lifts, hikers and skiers move along the selected route, clouds drift, rain and snow fall in 3D' },
]

/** Whether moving trains, buses, lifts, hikers and skiers animate along the selected route */
export function AnimationField({ id, value, onChange }: { id: string; value: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="settings-field">
      <span id={id}>Animate map</span>
      <Segmented
        label={id}
        value={value}
        options={ANIMATION_OPTIONS}
        onChange={(on) => {
          saveAnimation(on)
          onChange(on)
        }}
      />
    </div>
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
