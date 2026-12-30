// The fields shared by Settings and the first visit: each saves what's picked at once (the start station through onOrigin, which the caller saves)

import { LocateFixed } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Origin } from '../../storage/store'
import { saveNoTransit } from '../../storage/store'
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
