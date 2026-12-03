import { useEffect, useRef, useState } from 'react'
import { exportMyHikes, importMyHikes } from '../../storage/myHikes'
import type { Origin } from '../../storage/store'
import { clear, loadLunch, LUNCH_OPTIONS, PHOTOS, MY_HIKES_STORE, saveLunch, saveOrigin } from '../../storage/store'
import { findStations, type Station } from '../../data_providers/sbb/transport'

type Props = {
  origin: Origin | null
  onOrigin: (origin: Origin | null) => void
  onMyHikesChanged: () => void // after an import or delete
  myHikes: boolean // show the My Hikes export/import
  onClose: () => void
}

/** Start station, departure time, and the visitor's own data: everything is kept in this browser only. */
export function SettingsDialog({ myHikes, origin, onOrigin, onMyHikesChanged, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Station[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [lunch, setLunch] = useState(loadLunch)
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
    if (!window.confirm('Delete My Hikes, your settings and cached photos from this browser?')) return
    await Promise.all([clear(MY_HIKES_STORE), clear(PHOTOS)])
    choose(null)
    saveLunch(null)
    setLunch(loadLunch())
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

        <h3>Start station</h3>
        <p className="muted">Where your trips start and end: for the distance filter and the public transport connections.</p>
        {origin && (
          <p className="settings-current">
            <strong>{origin.name}</strong> <button onClick={() => choose(null)}>Remove</button>
          </p>
        )}
        <input
          className="search"
          type="search"
          placeholder="Search a station, e.g. Bern"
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
        {origin && (
          <label className="settings-row">
            Usually leaving at
            <input
              type="time"
              value={origin.departure ?? '08:00'}
              onChange={(e) => e.target.value && choose({ ...origin, departure: e.target.value })}
            />
          </label>
        )}

        <h3>Your day</h3>
        <label className="settings-row">
          Lunch break, by default
          <select
            value={lunch}
            onChange={(e) => {
              const minutes = Number(e.target.value)
              saveLunch(minutes)
              setLunch(minutes)
            }}
          >
            {LUNCH_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </label>

        {myHikes && (
        <>
        <h3>My Hikes</h3>
        <p className="muted">Kept in this browser only. Save them to a file to keep a copy or move them to another device.</p>
        <div className="settings-actions">
          <button onClick={download}>Export…</button>
          <button onClick={() => file.current?.click()}>Import…</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => upload(e.target.files?.[0])} />
        </div>
        </>
        )}

        <h3>Your data</h3>
        <p className="muted">
          Nothing you enter leaves this browser, except the start station's name, sent to transport.opendata.ch to look up
          connections.
        </p>
        <div className="settings-actions">
          <button className="danger" onClick={forget}>
            Delete my data
          </button>
        </div>
        {message && <p className="settings-message">{message}</p>}
      </section>
    </div>
  )
}
