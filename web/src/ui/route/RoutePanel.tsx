import { useEffect, useState } from 'react'
import { siteLink } from '../shared/deeplink'
import { hasShareSheet, shareLink, type ShareInfo } from '../../sharing/share'
import { CheckIcon } from '../shared/CheckIcon'
import { FavouriteIcon, ShareIcon } from './toolbarIcons'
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


/** The star: a favourite (gold) or not (an outline); kept in this browser */
export function StarButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const label = on ? 'Remove from favourites' : 'Add to favourites'
  return (
    <button type="button" className="star" aria-pressed={on} aria-label={label} title={label} onClick={() => onChange(!on)}>
      <FavouriteIcon on={on} />
      <span className="bar-label">Favourite</span>
    </button>
  )
}

/** The tick: a stage or one of My Hikes hiked, a ride ridden (`word`), green, or not (an outline); kept in this browser */
export function DoneButton({ on, onChange, word = 'Hiked' }: { on: boolean; onChange: (on: boolean) => void; word?: string }) {
  const label = on ? `${word}: take the mark away` : `Mark as ${word.toLowerCase()}`
  return (
    <button type="button" className="star" aria-pressed={on} aria-label={label} title={label} onClick={() => onChange(!on)}>
      <CheckIcon filled={on} size={18} />
      <span className="bar-label">{word}</span>
    </button>
  )
}

/** Shares the page's link (what's open, as it's seen): the phone's share sheet, else the clipboard */
export function ShareButton({ title, what = 'hike', info }: { title: string; what?: string; info?: ShareInfo }) {
  const [note, setNote] = useState<string | null>(null)
  const sheet = hasShareSheet()
  const share = async () => {
    const done = await shareLink(`${title} · Walter`, siteLink(window.location.href), info)
    if (done === 'shared') return
    setNote(done === 'copied' ? 'Copied' : 'Copy failed')
    window.setTimeout(() => setNote(null), 2000)
  }
  return (
    <button className="share" onClick={share} title={sheet ? `Share a link to this ${what}, as you see it` : `Copy a link to this ${what}, as you see it`} aria-label={(note === 'Copied' ? 'Link copied' : note) ?? (sheet ? 'Share' : 'Copy link')}>
      <ShareIcon />
      <span className="bar-label">{note ?? 'Share'}</span>
    </button>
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
