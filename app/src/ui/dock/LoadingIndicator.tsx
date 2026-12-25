import { useEffect, useRef, useState } from 'react'
import { summary, useLoading } from '../shared/loading'

const SHOW_AFTER_MS = 400 // quick work (a cached file, a short request) doesn't make it blink
const BOOT = 'boot-loading' // index.html's circle, shown while the app's code loads
const removeBoot = () => document.getElementById(BOOT)?.remove()

/**
 * A small spinning ring in a circle of its own beside the search box while the app waits for its own downloads or workers (not the base map's
 * tiles after its first view). Hover for what it is waiting for; a tap lists it.
 */
export function LoadingIndicator() {
  const names = useLoading()
  const busy = names.length > 0
  // straight after index.html's circle, without the delay: it takes over from it
  const [shown, setShown] = useState(() => document.getElementById(BOOT) !== null)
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

  // index.html's circle goes once this one shows, or the app has nothing to wait for
  useEffect(() => {
    if (busy && shown) removeBoot()
  }, [busy, shown])
  useEffect(() => {
    const timer = window.setTimeout(removeBoot, 1000)
    return () => window.clearTimeout(timer)
  }, [])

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
    <div className="loading" ref={ref}>
      <button className="loading-button" aria-label={label} aria-expanded={open} title={label} onClick={() => setOpen(!open)}>
        <svg className="loading-cross" viewBox="0 0 16 16" aria-hidden="true">
          <line x1="8" y1="1.5" x2="8" y2="14.5" />
          <line x1="1.5" y1="8" x2="14.5" y2="8" />
        </svg>
      </button>
      {open && (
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
