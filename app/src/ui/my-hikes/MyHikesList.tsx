// My Hikes, the list (the dock's My Hikes tool): every saved hike, the newest first, a click opens it (its own panel,
// MyHikesPanel); New hike starts drawing one. Shown while nothing else has the panel's place: a hike opened from it,
// closed, comes back to the list. Its switch shows or hides them on the map (the Layers drawer's My Hikes).

import { useEffect } from 'react'
import type { MyHikeProperties } from '../../storage/myHikes'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { formatHours } from '../shared/format'
import { LayerRow } from '../dock/LayersDrawer'
import { MyHikesIcon } from '../dock/icons'

type Props = {
  hikes: MyHikeProperties[] | null // null while loading
  onOpen: (id: number) => void
  onNew?: () => void // no New hike without it (an activity that doesn't draw)
  onSettings: () => void // import and export are there
  shown: boolean // the hikes on the map
  onShown: (on: boolean) => void
  onClose: () => void
}

const updated = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function MyHikesList({ hikes, onOpen, onNew, onSettings, shown, onShown, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <aside className="panel my-hikes-list" aria-label="My Hikes">
      <button className="close" onClick={onClose} aria-label="Close My Hikes">
        ×
      </button>
      <h2>My Hikes</h2>
      {onNew && (
        <button className="my-hikes-new" onClick={onNew}>
          + New hike
        </button>
      )}
      <div className="my-hikes-shown">
        <LayerRow label="Show my hikes on the map" on={shown} onClick={() => onShown(!shown)}>
          <MyHikesIcon />
        </LayerRow>
      </div>
      {hikes === null ? (
        <p className="muted">Loading…</p>
      ) : hikes.length === 0 ? (
        <p className="muted">No hikes yet.{onNew ? ' Draw one with New hike: the line follows the hiking trails.' : ''}</p>
      ) : (
        <ol className="my-hikes-items">
          {hikes.map((h) => (
            <li key={h.id}>
              <button onClick={() => onOpen(h.id)}>
                <span className="swatch" style={{ background: MY_HIKES_COLOR }} />
                <span className="result-text">
                  <strong>{h.name}</strong>
                  <span className="muted">
                    {h.km.toFixed(1)} km · {formatHours(h.time_h)} · ↑{h.ascent.toLocaleString('de-CH')} m · {updated(h.updated_at)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <p className="muted my-hikes-note">
        Kept in this browser. Export or import them in{' '}
        <button className="link" onClick={onSettings}>
          Settings
        </button>
        .
      </p>
    </aside>
  )
}
