import { useEffect, useRef, useState } from 'react'
import { summary, useActivities } from '../shared/activity'

const SHOW_AFTER_MS = 400 // quick work (a cached file, a short request) doesn't make it blink

/**
 * A small spinning ring in a circle of its own beside the search box while the app waits for its own downloads or workers (not the map's
 * tiles). Hover for what it is waiting for; a tap lists it.
 */
export function ActivityIndicator() {
  const names = useActivities()
  const busy = names.length > 0
  const [shown, setShown] = useState(false)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!busy) return
    const timer = window.setTimeout(() => setShown(true), SHOW_AFTER_MS)
    return () => {
      window.clearTimeout(timer)
      setShown(false)
      setOpen(false)
    }
  }, [busy])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  if (!busy || !shown) return null
  const lines = summary(names)
  const label = `Loading: ${lines.join(', ')}`
  return (
    <div className="activity" ref={ref}>
      <button className="activity-button" aria-label={label} aria-expanded={open} title={label} onClick={() => setOpen(!open)}>
        <span className="spinner" aria-hidden="true" />
      </button>
      {open && (
        <div className="activity-list" role="status">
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
