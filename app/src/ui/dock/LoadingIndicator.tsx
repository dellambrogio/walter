import { useEffect, useRef, useState } from 'react'
import { summary, useLoading } from '../shared/loading'

/**
 * A line running in the gap under the dock while the app waits for its own downloads or workers (not the base map's
 * tiles after its first view). How much is left isn't known, so it runs rather than fills. Hover for what it is
 * waiting for; a click lists it. Always there, CSS shows it: after 0.4 s, so quick work (a cached file, a short
 * request) doesn't make it blink, and fading out.
 */
export function LoadingIndicator() {
  const names = useLoading()
  const busy = names.length > 0
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (busy) return () => setOpen(false)
  }, [busy])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const lines = summary(names)
  const label = busy ? `Loading: ${lines.join(', ')}` : 'Loading'
  return (
    <div className={busy ? 'loading on' : 'loading'} ref={ref}>
      <button className="loading-button" aria-label={label} aria-expanded={open} title={label} onClick={() => setOpen(!open)}>
        <span className="loading-line" />
      </button>
      {open && busy && (
        <div className="loading-list" role="status">
          <h4>Loading</h4>
          <ul>
            {lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
