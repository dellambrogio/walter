import { useEffect, useState } from 'react'
import { fetchWinterStatus, type WinterLand, type WinterStatus } from '../../data_providers/schweizmobil/api'

/** A winter trail's status today, as its resort reports it (SchweizMobil's snow report), and the report's page.
 *  Nothing while it loads, or if schweizmobil.ch can't be reached. */
export function TrailStatus({ land, number }: { land: WinterLand; number: string }) {
  const [status, setStatus] = useState<WinterStatus | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetchWinterStatus(land, number, controller.signal)
      .then(setStatus)
      .catch(() => {}) // aborted, or not reachable: no status shown
    return () => controller.abort()
  }, [land, number])
  if (!status) return null
  const text = { open: 'Open today', closed: 'Closed today', noinfo: 'No status today', none: 'No live snow report' }[status.status ?? 'none']
  return (
    <p className={`trail-status ${status.status ?? 'none'}`}>
      <span className="trail-status-dot" aria-hidden="true" />
      <span title="As the resort reports it to the Swiss snow report (via SchweizMobil)">{text}</span>
      {status.report && (
        <>
          {' · '}
          <a href={status.report} target="_blank" rel="noreferrer">
            Snow report ↗
          </a>
        </>
      )}
    </p>
  )
}

/** Shown instead of the trip planner until a start station is chosen */
export function StationHint({ onSettings }: { onSettings: () => void }) {
  return (
    <section className="station-hint">
      <h3>🚆 Public transport</h3>
      <p>Choose your start station to see trains and buses there and back, on any day.</p>
      <button onClick={onSettings}>Choose start station</button>
    </section>
  )
}
