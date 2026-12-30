import { Fragment, useCallback, useRef, useState, type ReactNode } from 'react'
import type { Stop } from '../../data_providers/sbb/api'
import type { LonLat } from '../../data_providers/swisstopo/types'
import { formatHours } from '../shared/format'
import { CalMenu, Chevron } from '../trip/CalMenu'

/** "26 min walk", "Mornera cable car, 16 min", "about 5 min walk" when it's only the straight line's */
function walkText({ lift, walk_min, walk_estimated }: Stop): string {
  const time = `${walk_estimated ? 'about ' : ''}${walk_min < 60 ? `${walk_min} min` : formatHours(walk_min / 60)}`
  return lift ? `${lift.name}, ${time}` : `${time} walk`
}
const farText = (stop: Stop) => `far: ${(stop.distance_m / 1000).toFixed(1)} km away`

export type StopEnd = {
  label: string
  stop: Stop | null | undefined // undefined: still looking; null: none
  trail: LonLat
  picked?: string // the stop just picked, shown at once while its connections are asked
  onPick: (id: string) => void
  action?: ReactNode
}

/** The stops at a hike's ends (a stage's, one of My Hikes'): a drop-down each, to pick another one near, and
 *  a button that shows it on the map */
export function StopRows({ ends, what, onStop }: { ends: StopEnd[]; what: string; onStop: (stop: LonLat, trailEnd: LonLat) => void }) {
  const [open, setOpen] = useState<string | null>(null) // the end whose stops are listed
  const field = useRef<HTMLButtonElement>(null) // the one the list was pulled down from
  const close = useCallback((refocus: boolean) => {
    if (refocus) field.current?.focus()
    setOpen(null)
  }, [])
  return (
    <div className="stop-buttons" role="group" aria-label="Public transport stops">
      {ends.map(({ label, stop: found, trail, picked, onPick, action }) => {
        const choices = found?.choices ?? []
        const stop = choices.find((c) => c.id === picked) ?? found
        if (stop === undefined)
          return (
            <span key={label} className="stop-button muted">
              {label}: looking for the stop…
            </span>
          )
        if (stop?.lon == null || stop.lat == null)
          return (
            <span key={label} className="stop-button muted">
              {label}: no stop near
            </span>
          )
        const at: LonLat = [stop.lon, stop.lat]
        const text = (
          <span>
            <span className="stop-button-end">{label}</span> {stop.name}
            {stop.walk_min > 0 && <span className="muted"> · {walkText(stop)}</span>}
            {stop.far && <span className="stop-far"> · {farText(stop)}</span>}
          </span>
        )
        return (
          <Fragment key={label}>
            <div className="stop-row">
              <button type="button" className={choices.length > 1 ? 'stop-show' : 'stop-button'} onClick={() => onStop(at, trail)}
                aria-label={choices.length > 1 ? `Show ${stop.name} on the map` : undefined}
                title={`Show ${stop.name} and the ${label.toLowerCase()} of the ${what} on the map`}>
                <span className="stop-button-icon" aria-hidden="true">🚏</span>
                {choices.length <= 1 && text}
              </button>
              {choices.length > 1 && (
                <div className="stop-pick">
                  <button type="button" className="stop-field cal-pick" aria-expanded={open === label} title="Choose another stop"
                    onClick={(e) => {
                      field.current = e.currentTarget
                      setOpen(open === label ? null : label)
                    }}>
                    {text}
                    <Chevron />
                  </button>
                  {open === label && (
                    <CalMenu className="stops" label={`Stops: ${label.toLowerCase()}`} onClose={close}>
                      <ul>
                        {choices.map((c) => (
                          <li key={c.id}>
                            <button type="button" aria-pressed={c.id === stop.id}
                              onClick={() => {
                                close(true)
                                if (c.id !== stop.id) onPick(c.id)
                              }}>
                              <span>{c.name}</span>
                              <span className="muted">
                                {c.walk_min > 0 ? walkText(c) : `at the ${label.toLowerCase()}`}
                                {c.far && ` · ${farText(c)}`}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </CalMenu>
                  )}
                </div>
              )}
            </div>
            {action}
          </Fragment>
        )
      })}
    </div>
  )
}
