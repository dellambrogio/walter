// The card of something one goes along (a hike, a ride, a ski trail) or a centre for it: on a phone over the map, small, or whole with its details; in a wide window whole, in the column

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { readyMap, type SharePicture } from '../../sharing/picture'
import { hasShareSheet, shareLink, type ShareInfo } from '../../sharing/share'
import { ShareIcon } from '../route/toolbarIcons'
import { CheckIcon } from '../shared/CheckIcon'
import { CloseIcon } from '../shared/CloseIcon'
import { Handle } from '../shared/Handle'
import { StarIcon } from '../shared/StarIcon'
import { useHandle } from '../shared/useHandle'
import { useWide } from '../shared/useWide'
import { notify } from '../notification/notifications'
import { onFoldCard } from './wholeCard'

type Props = {
  id: string | null // another one comes small again; null while loading
  page?: string // its part shown (a stage): another one starts from its top
  what: string // "hike", "route", "trail": for the labels
  className?: string
  line: ReactNode // what it is, over its name
  title: string | null
  says?: ReactNode // in place of all the rest: loading, or why it can't be shown
  done?: string // marked as done: the word for it
  beside?: ReactNode // at the right of its name
  facts: [name: string, value: string][]
  note?: ReactNode // small: under the figures
  main?: { label: string; onClick?: () => void; disabled?: boolean } // none: Details is the main one; without onClick it goes to the part of the details marked data-main
  buttons?: (open: boolean) => ReactNode
  onClose: () => void
  cancel?: string // drawing: left only by a Cancel at its top (its tooltip), not by a swipe; the details are there from the start, as they put the stops on the map
  children: ReactNode // the details
}

export function WayCard({ id, page = id ?? '', what, className = '', line, title, says, done, beside, facts, note, main, buttons, onClose, cancel, children }: Props) {
  const [openFor, setOpenFor] = useState<string | null>(null) // the one whose card is whole
  const [seen, setSeen] = useState<string | null>(null) // the one it has been whole for: its details stay, with what's picked in them
  const wide = useWide() // no smaller card: the map is beside it
  const ready = id !== null
  const open = ready && (wide || openFor === id)
  const ref = useRef<HTMLElement>(null)
  // How much of the map it covers, for what the map is moved to show (MapView's fitPadding)
  useEffect(() => {
    const card = ref.current
    if (!card || open || !ready) return
    const root = document.documentElement
    const set = () => card.offsetHeight > 0 && root.style.setProperty('--sheet-peek', `${card.offsetHeight}px`)
    const observer = new ResizeObserver(set)
    set()
    observer.observe(card)
    return () => observer.disconnect()
  }, [open, ready])
  useEffect(() => () => void document.documentElement.style.removeProperty('--sheet-peek'), [])
  useLayoutEffect(() => { ref.current?.scrollTo(0, 0) }, [page])
  const escape = useEffectEvent((e: KeyboardEvent) => {
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
    if (e.key === 'Escape' && !e.defaultPrevented && !typing && ref.current?.checkVisibility({ visibilityProperty: true })) onClose()
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => escape(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  // On a phone a tap on the map beside it folds it
  const folds = open && !wide && !cancel
  useEffect(() => (folds ? onFoldCard(() => setOpenFor(null)) : undefined), [folds])
  const unfold = () => {
    setOpenFor(id)
    setSeen(id)
  }
  const toggle = () => (open ? setOpenFor(null) : unfold())
  const toMain = () => {
    flushSync(unfold)
    ref.current?.querySelector('[data-main]')?.scrollIntoView({ block: 'start' })
  }
  const swipe = useHandle({ what: '.m-card', onDown: (far) => (open && (!far || cancel) ? toggle() : !cancel && onClose()), onUp: () => ready && !open && toggle() })
  const drag = wide ? {} : swipe
  const words = title?.split(' ')
  return (
    <aside className={`m-card${open ? ' open' : ''} ${className}`} aria-live="polite" ref={ref}>
      <div className="m-card-head m-drag" {...drag}>
        {!wide && <Handle label={open ? 'Show less' : 'Show more'} expanded={open} disabled={!ready} onTap={toggle} />}
        <p className="muted">{line}</p>
        {cancel
          ? <button type="button" className="m-cancel" title={cancel} onClick={onClose}>Cancel</button>
          : <button type="button" className="close pill" aria-label="Close" onClick={onClose}><CloseIcon /></button>}
      </div>
      {title && (
        <div className="m-title m-drag" {...drag}>
          {/* the tick stays on the last word's line */}
          <h2>{words?.slice(0, -1).join(' ')} <span className="m-last">{words?.at(-1)}{done && <span className="m-done" role="img" aria-label={done}><CheckIcon filled size={18} /></span>}</span></h2>
          {beside}
        </div>
      )}
      {!ready && says}
      {ready && (
        <>
          {facts.length > 0 && <dl className="m-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
          {!open && note}
          {(main || !open) && <div className="m-lead">
            {main && <button type="button" className="m-main" disabled={main.disabled} onClick={main.onClick ?? toMain}>{main.label}</button>}
            {!open && <button type="button" className={main ? 'm-second' : 'm-main'} aria-label={`More about this ${what}`} onClick={toggle}>Details</button>}
          </div>}
          {buttons && <div className="m-grid">{buttons(open)}</div>}
          {(open || seen === id || cancel) && <div hidden={!open}>{children}</div>}
        </>
      )}
    </aside>
  )
}

export const Favourite = ({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) => (
  <button type="button" className="m-second" aria-pressed={on} onClick={() => onChange(!on)}><StarIcon filled={on} size={18} />{on ? 'Favourite' : 'Add to favourites'}</button>
)

/** word: "Hiked", "Ridden" */
export const Done = ({ on, word, onChange }: { on: boolean; word: string; onChange: (on: boolean) => void }) => (
  <button type="button" className="m-second" aria-pressed={on} onClick={() => onChange(!on)}><CheckIcon filled={on} size={18} />{on ? word : `Mark as ${word.toLowerCase()}`}</button>
)

/** picture: made as it's shared */
export function Share({ what, url, info, picture, onFailed }: { what: string; url: () => string; info: ShareInfo; picture: () => SharePicture; onFailed?: (failed: boolean) => void }) {
  const ahead = () => void (hasShareSheet() && readyMap(picture())) // its map, a moment ahead
  const share = async () => {
    const done = await shareLink(`${info.title} · Walter`, url(), info, picture())
    onFailed?.(done === 'failed')
    if (done === 'shared') return
    notify(done === 'copied' ? 'Link copied' : 'Couldn’t copy the link')
  }
  return (
    <button type="button" className="m-second" aria-label={`Share this ${what}`} onClick={share} onPointerDown={ahead}>
      <ShareIcon /><span>Share</span>
    </button>
  )
}

/** A name and what it is, a line each */
export const Known = ({ rows }: { rows: [name: string, value: ReactNode][] }) => (
  <section>
    <h3>Good to know</h3>
    <dl className="m-known">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
  </section>
)
