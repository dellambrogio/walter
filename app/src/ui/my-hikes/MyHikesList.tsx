// The My Hikes drawer's inside (in MapDrawers, beside Layers and the Legend): every saved hike, the newest first, a
// click opens it (its own panel, MyHikesPanel); New hike starts drawing one. A hike opened from it, closed, comes back
// to the list. Its switch shows or hides them on the map (the Layers drawer's My Hikes).

import type { MyHikeProperties } from '../../storage/myHikes'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { formatHours } from '../shared/format'
import { LayerRow } from '../dock/LayersDrawer'
import { MyHikesIcon } from '../dock/icons'
import { CheckIcon } from '../shared/CheckIcon'
import { CopyNudge } from './CopyNudge'

type Props = {
  hikes: MyHikeProperties[] | null // null while loading
  onOpen: (id: number) => void
  onNew?: () => void // no New hike without it (an activity that doesn't draw)
  onData: () => void // opens Data at User data: import and export are there
  shown: boolean // the hikes on the map
  onShown: (on: boolean) => void
}

const updated = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function MyHikesList({ hikes, onOpen, onNew, onData, shown, onShown }: Props) {
  return (
    <div className="my-hikes-list">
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
      {hikes && <CopyNudge ids={hikes.map((h) => h.id)} />}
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
                  <strong>
                    {h.done && (
                      <span className="result-star" title="Hiked">
                        <CheckIcon filled size={13} />
                      </span>
                    )}
                    {h.name}
                  </strong>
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
        <button className="link" onClick={onData}>
          Data
        </button>
        .
      </p>
    </div>
  )
}
