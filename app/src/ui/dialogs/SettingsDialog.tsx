import { useEffect, useRef, useState } from 'react'
import { exportMyHikes, importMyHikes } from '../../storage/myHikes'
import { clearFavourites } from '../../storage/favourites'
import type { Origin } from '../../storage/store'
import { clear, loadLunch, loadWeekday, LUNCH_OPTIONS, PHOTOS, MY_HIKES_STORE, saveLunch, saveOrigin } from '../../storage/store'
import { WEEKDAYS } from '../shared/dates'
import { findStations, type Station } from '../../data_providers/sbb/transport'

type Props = {
  origin: Origin | null
  onOrigin: (origin: Origin | null) => void
  onMyHikesChanged: () => void // after an import or delete
  myHikes: boolean // show the My Hikes export/import
  onWeekday: (day: number | null) => void // saves the usual hiking weekday (and moves the hiking day to the next one)
  onModesCleared: () => void // Delete my data: your own modes go too
  onClose: () => void
}

/** Start station, departure time, and the visitor's own data: everything is kept in this browser only. */
export function SettingsDialog({ myHikes, origin, onOrigin, onMyHikesChanged, onWeekday, onModesCleared, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Station[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [lunch, setLunch] = useState(loadLunch)
  const [weekday, setWeekday] = useState(loadWeekday)
  const file = useRef<HTMLInputElement>(null)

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const choose = (next: Origin | null) => {
    saveOrigin(next)
    onOrigin(next)
  }
  const download = async () => {
    const url = URL.createObjectURL(await exportMyHikes())
    const a = document.createElement('a')
    a.href = url
    a.download = `walter-my-hikes-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const upload = async (f: File | undefined) => {
    if (!f) return
    try {
      const count = await importMyHikes(f)
      setMessage(`Imported ${count} hike${count === 1 ? '' : 's'} into My Hikes.`)
      onMyHikesChanged()
    } catch (e) {
      setMessage((e as Error).message)
    }
  }
  const forget = async () => {
    if (!window.confirm('Delete My Hikes, your favourites, your settings, your own modes and cached photos from this browser?')) return
    await Promise.all([clear(MY_HIKES_STORE), clear(PHOTOS)])
    choose(null)
    clearFavourites()
    saveLunch(null)
    setLunch(loadLunch())
    onWeekday(null)
    setWeekday(null)
    onModesCleared()
    onMyHikesChanged()
    setMessage('Deleted.')
  }

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="dialog" role="dialog" aria-modal="true" aria-label="Settings">
        <header>
          <h2>Settings</h2>
          <button className="close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </header>

        <section className="settings-section">
          <h3>Transportation</h3>
          <div className="settings-row">
            <span>Start station</span>
            {origin ? (
              <span className="settings-current">
                <strong>{origin.name}</strong>
                <button onClick={() => choose(null)}>Remove</button>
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
                      choose({ ...s, departure: origin?.departure })
                      setQuery('')
                    }}
                  >
                    {s.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="settings-hint">For the distance filter and the public transport there and back.</p>
        </section>

        <section className="settings-section">
          <h3>Hiking day</h3>
          {origin && (
            <label className="settings-row">
              Leaving at
              <input
                type="time"
                value={origin.departure ?? '08:00'}
                onChange={(e) => e.target.value && choose({ ...origin, departure: e.target.value })}
              />
            </label>
          )}
          <div className="settings-field">
            <span id="settings-weekday">Weekday</span>
            <Segmented
              label="settings-weekday"
              value={weekday}
              options={[{ value: null, label: 'None', title: 'No weekday' }, ...WEEKDAYS.map((w) => ({ value: w.day, label: w.name.slice(0, 2), title: w.name }))]}
              onChange={(day) => {
                setWeekday(day)
                onWeekday(day)
              }}
            />
          </div>
          <div className="settings-field">
            <span id="settings-lunch">Lunch break, minutes</span>
            <Segmented
              label="settings-lunch"
              value={lunch}
              options={LUNCH_OPTIONS.map((m) => ({ value: m, label: String(m), title: m ? `${m} min` : 'No lunch break' }))}
              onChange={(minutes) => {
                saveLunch(minutes)
                setLunch(minutes)
              }}
            />
          </div>
          <p className="settings-hint">
            With a weekday, the next one is picked as the hiking day (for the weather and the plans) until you
            pick another in the calendar.
          </p>
        </section>

        <section className="settings-section">
          <h3>Your data</h3>
          {myHikes && (
            <div className="settings-row">
              My Hikes
              <span className="settings-actions">
                <button onClick={download}>Export…</button>
                <button onClick={() => file.current?.click()}>Import…</button>
                <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => upload(e.target.files?.[0])} />
              </span>
            </div>
          )}
          <div className="settings-row">
            Everything above
            <button className="danger" onClick={forget}>
              Delete my data
            </button>
          </div>
          <p className="settings-hint">
            Kept in this browser only{myHikes ? ': export My Hikes to keep a copy or move them to another device' : ''}.
            Nothing leaves it but the start station's name, sent to transport.opendata.ch for the connections.
          </p>
        </section>
        {message && <p className="settings-message">{message}</p>}
      </section>
    </div>
  )
}

type Option<T> = { value: T; label: string; title: string }

/** A row of buttons, all the options in view, the chosen one pressed: a radio group */
function Segmented<T>({ label, value, options, onChange }: { label: string; value: T; options: Option<T>[]; onChange: (value: T) => void }) {
  return (
    <div className="segmented" role="radiogroup" aria-labelledby={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} title={o.title} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
