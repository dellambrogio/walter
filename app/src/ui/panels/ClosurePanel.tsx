import { useEffect } from 'react'
import type { ClosurePick } from '../../layers/trails'
import { CloseIcon } from '../shared/CloseIcon'

type Props = { pick: ClosurePick; onClose: () => void }

/** The trail and route closures and detours under a click on the map: where, why, how long, and the cantons' links */
export function ClosurePanel({ pick, onClose }: Props) {
  const { closures } = pick

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <aside className="panel closure-panel" aria-live="polite">
      <button className="close pill" onClick={onClose} aria-label="Close closure">
        <CloseIcon />
      </button>
      {closures.map((c, i) => (
        <section key={i} className="closure">
          <p className={`closure-kind ${c.kind === 'detour' ? 'detour' : 'closed'}`}>{c.kind === 'detour' ? 'Detour' : c.route ? 'Route closed' : 'Trail closed'}</p>
          <h2>{c.title}</h2>
          <p className="muted">{[c.reason, c.duration].filter(Boolean).join(' · ')}</p>
          {c.description && <p className="place-description">{c.description}</p>}
          {(c.url || c.file) && (
            <p className="webcam-links">
              {c.url && (
                <a href={c.url} target="_blank" rel="noopener noreferrer">
                  More information ↗
                </a>
              )}
              {c.file && (
                <a href={c.file} target="_blank" rel="noopener noreferrer">
                  Document ↗
                </a>
              )}
            </p>
          )}
          {c.provider && <p className="muted webcam-credit">Reported by {c.provider}</p>}
        </section>
      ))}
    </aside>
  )
}
