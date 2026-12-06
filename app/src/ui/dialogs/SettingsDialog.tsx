import { useEffect, useRef, useState } from 'react'
import { exportMyHikes, importMyHikes } from '../../storage/myHikes'
import { clearFavourites } from '../../storage/favourites'
import type { Origin } from '../../storage/store'
import { clear, loadLunch, loadWeekday, PHOTOS, MY_HIKES_STORE, saveLunch, saveOrigin } from '../../storage/store'
import { DepartureField, LunchField, StationField, WeekdayField } from './settingsFields'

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
  const [message, setMessage] = useState<string | null>(null)
  const [lunch, setLunch] = useState(loadLunch)
  const [weekday, setWeekday] = useState(loadWeekday)
  const file = useRef<HTMLInputElement>(null)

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
          <StationField origin={origin} onOrigin={choose} />
          <p className="settings-hint">For the distance filter and the public transport there and back.</p>
        </section>

        <section className="settings-section">
          <h3>Hiking day</h3>
          {origin && <DepartureField origin={origin} onOrigin={choose} />}
          <WeekdayField
            id="settings-weekday"
            value={weekday}
            onChange={(day) => {
              setWeekday(day)
              onWeekday(day)
            }}
          />
          <LunchField id="settings-lunch" value={lunch} onChange={setLunch} />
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

