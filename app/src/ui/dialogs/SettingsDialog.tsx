import { useEffect, useRef, useState } from 'react'
import { exportMyHikes, importMyHikes } from '../../storage/myHikes'
import { clearFavourites } from '../../storage/favourites'
import type { Origin } from '../../storage/store'
import { clear, loadAnimation, loadCalendar, loadLunch, loadWeekday, PHOTOS, MY_HIKES_STORE, saveAnimation, saveCalendar, saveLunch, saveOrigin } from '../../storage/store'
import type { StoredEntry, StoredStore } from '../../storage/inspect'
import { formatBytes, indexedDbStores, webStorageEntries } from '../../storage/inspect'
import { AnimationField, CalendarField, DepartureField, LunchField, StationField, WeekdayField } from './settingsFields'

type Props = {
  origin: Origin | null
  onOrigin: (origin: Origin | null) => void
  onMyHikesChanged: () => void // after an import or delete
  myHikes: boolean // show the My Hikes export/import
  onWeekday: (day: number | null) => void // saves the usual hiking weekday (and moves the hiking day to the next one)
  onActivitiesCleared: () => void // Delete my data: your own activities go too
  onResetLayers: () => void // every activity's layers and levels back to its defaults
  onClose: () => void
}

/** Start station, departure time, and the visitor's own data: everything is kept in this browser only. */
export function SettingsDialog({ myHikes, origin, onOrigin, onMyHikesChanged, onWeekday, onActivitiesCleared, onResetLayers, onClose }: Props) {
  const [message, setMessage] = useState<string | null>(null)
  const [lunch, setLunch] = useState(loadLunch)
  const [weekday, setWeekday] = useState(loadWeekday)
  const [calendar, setCalendar] = useState(loadCalendar)
  const [animation, setAnimation] = useState(loadAnimation)
  const file = useRef<HTMLInputElement>(null)
  const [stored, setStored] = useState<{ local: StoredEntry[]; stores: StoredStore[] | string } | null>(null)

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
  const showStored = async () => {
    if (stored) return setStored(null)
    const local = webStorageEntries()
    setStored({ local, stores: [] })
    try {
      setStored({ local, stores: await indexedDbStores() })
    } catch (e) {
      setStored({ local, stores: (e as Error).message })
    }
  }
  const forget = async () => {
    if (!window.confirm('Delete My Hikes, your favourites, your settings, your own activities and cached photos from this browser?')) return
    await Promise.all([clear(MY_HIKES_STORE), clear(PHOTOS)])
    choose(null)
    clearFavourites()
    saveLunch(null)
    setLunch(loadLunch())
    saveCalendar(null)
    setCalendar(loadCalendar())
    saveAnimation(null)
    setAnimation(loadAnimation())
    onWeekday(null)
    setWeekday(null)
    onActivitiesCleared()
    onMyHikesChanged()
    if (stored) setStored({ local: webStorageEntries(), stores: await indexedDbStores().catch((e: Error) => e.message) })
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
        </section>

        <section className="settings-section">
          <h3>Calendar</h3>
          <CalendarField id="settings-calendar" value={calendar} onChange={setCalendar} />
        </section>

        <section className="settings-section">
          <h3>Map</h3>
          <AnimationField id="settings-animation" value={animation} onChange={setAnimation} />
          <p className="settings-hint">Show moving trains, buses, lifts, hikers and skiers on the selected route.</p>
          <div className="settings-row">
            Layers
            <button onClick={() => {
              if (!window.confirm('Put the layers of every activity back to their defaults?')) return
              onResetLayers()
              setMessage('Layers reset.')
            }}>
              Reset layers
            </button>
          </div>
          <p className="settings-hint">Each activity starts again with its default base map, routes and layers.</p>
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
            Stored data
            <button aria-expanded={stored !== null} onClick={showStored}>
              {stored ? 'Hide' : 'Show'}
            </button>
          </div>
          {stored && <StoredData local={stored.local} stores={stored.stores} />}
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


/** What's kept in this browser: each localStorage key (opens to its value) and each IndexedDB store's size. */
function StoredData({ local, stores }: { local: StoredEntry[]; stores: StoredStore[] | string }) {
  return (
    <div className="stored-data">
      <h4>localStorage</h4>
      {local.length ? (
        <ul>
          {local.map((e) => (
            <li key={e.key}>
              <details>
                <summary>
                  <code>{e.key}</code>
                  <span>{formatBytes(e.bytes)}</span>
                </summary>
                <pre>{e.value}</pre>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <p className="settings-hint">Nothing.</p>
      )}
      <h4>IndexedDB</h4>
      {typeof stores === 'string' ? (
        <p className="settings-hint">{stores}</p>
      ) : (
        <ul>
          {stores.map((s) => (
            <li key={s.name} className="stored-store">
              <code>{s.name}</code>
              <span>
                {s.entries} {s.entries === 1 ? 'entry' : 'entries'}, {formatBytes(s.bytes)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
