import { useRef, useState, useSyncExternalStore } from 'react'
import { doNotTrack, loadCounting, onCountingChange, saveCounting, WEBSITE_ID } from '../../analytics/analytics'
import { exportMyHikes, importMyHikes } from '../../storage/myHikes'
import { CACHE, clear, PHOTOS, MY_HIKES_STORE } from '../../storage/store'
import type { StoredEntry, StoredStore } from '../../storage/inspect'
import { formatBytes, indexedDbStores, webStorageEntries } from '../../storage/inspect'

type Props = {
  myHikes: boolean // show the My Hikes export/import
  onMyHikesChanged: () => void // after an import
}

/** The visitor's own data, in the Data dialog: My Hikes out and in, what this browser keeps, and Reset. */
export function UserData({ myHikes, onMyHikesChanged }: Props) {
  const [message, setMessage] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const [stored, setStored] = useState<{ local: StoredEntry[]; stores: StoredStore[] | string } | null>(null)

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
      const { hikes, done } = await importMyHikes(f)
      setMessage(`Imported ${hikes} hike${hikes === 1 ? '' : 's'} into My Hikes${done ? `, and ${done} stage${done === 1 ? '' : 's'} done` : ''}.`)
      onMyHikesChanged()
    } catch (e) {
      setMessage((e as Error).message)
    }
  }
  const counting = useSyncExternalStore(onCountingChange, loadCounting)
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
  // Reset: everything Walter keeps in this browser gone (localStorage, My Hikes, photos, the cache), then Walter
  // opens again from its plain address, with no link's stage, activity or layers
  const reset = async () => {
    if (!window.confirm('Delete everything Walter keeps in this browser (My Hikes, favourites, stages done, filter presets, settings, your own activities, layers, cached photos) and start again?')) return
    await Promise.all([clear(MY_HIKES_STORE), clear(PHOTOS), clear(CACHE)]).catch(() => {})
    const counted = loadCounting()
    localStorage.clear()
    if (!counted) saveCounting(false) // a "no" to being counted outlasts it
    window.location.replace(window.location.pathname)
  }

  return (
    <>
      {myHikes && (
        <div className="settings-row">
          My Hikes and stages done
          <span className="settings-actions">
            <button onClick={download}>Export…</button>
            <button onClick={() => file.current?.click()}>Import…</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => upload(e.target.files?.[0])} />
          </span>
        </div>
      )}
      {message && (
        <p className="muted" role="status">
          {message}
        </p>
      )}
      {WEBSITE_ID && (
        <>
          <label className="settings-row">
            Count my visits
            <input type="checkbox" checked={counting && !doNotTrack()} disabled={doNotTrack()} onChange={(e) => saveCounting(e.target.checked)} />
          </label>
          {doNotTrack() && <p className="settings-hint">Off: your browser asks sites not to track you.</p>}
        </>
      )}
      <div className="settings-row">
        Stored data
        <button aria-expanded={stored !== null} onClick={showStored}>
          {stored ? 'Hide' : 'Show'}
        </button>
      </div>
      {stored && <StoredData local={stored.local} stores={stored.stores} />}
      <div className="settings-row">
        Layers and your data
        <button className="danger" onClick={reset}>
          Reset
        </button>
      </div>
    </>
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
