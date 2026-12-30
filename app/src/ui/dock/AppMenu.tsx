// The app menu: ☰ Walter at the left end of the search bar, opening About, Data, Send feedback, Developer and Settings, with a link to the WhatsApp channel. The lens at the bar's other
// end shows and hides the results (FilterPanel, TrailFilterPanel).

import { Bike, CodeXml, Database, Footprints, Info, Megaphone, MessageSquare, Settings, Snowflake } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Suggests } from '../suggest/outing'
import { WHATSAPP } from '../../storage/version'

const SUGGEST_ICONS = { hikes: Footprints, rides: Bike, trails: Snowflake }

/** suggest: the panel Good hikes, or what the activity has in their place */
type Props = { suggest?: { of: Suggests; label: string; onOpen: () => void }; onSettings: () => void; onAbout: () => void; onData: () => void; onFeedback: () => void; onDeveloper: () => void }

export function AppMenu({ suggest, onSettings, onAbout, onData, onFeedback, onDeveloper }: Props) {
  const [open, setOpen] = useState(false)
  const SuggestIcon = suggest && SUGGEST_ICONS[suggest.of]
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(false)
    // Capture phase, so Escape closes the menu and not what's behind it
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      e.stopImmediatePropagation()
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])
  const pick = (f: () => void) => () => {
    setOpen(false)
    f()
  }
  return (
    <div className="app-menu" ref={ref}>
      <button className="app-menu-button" aria-label="Walter: About, Data, Send feedback, Developer and Settings" title="About, Data, Send feedback, Developer and Settings" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        <span className="app-menu-brand">
          Walter
          <svg className="app-menu-tick" viewBox="0 0 12 12" width="7" height="7" aria-hidden="true">
            <line x1="6" y1="0" x2="6" y2="12" />
            <line x1="0" y1="6" x2="12" y2="6" />
          </svg>
        </span>
      </button>
      {open && (
        <div className="app-menu-pop" role="menu" aria-label="Menu">
          <button role="menuitem" onClick={pick(onAbout)}><Info size={18} aria-hidden="true" />About</button>
          {suggest && SuggestIcon && <button role="menuitem" onClick={pick(suggest.onOpen)}><SuggestIcon size={18} aria-hidden="true" />{suggest.label}</button>}
          <button role="menuitem" onClick={pick(onData)}><Database size={18} aria-hidden="true" />Data</button>
          <button role="menuitem" onClick={pick(onFeedback)}><MessageSquare size={18} aria-hidden="true" />Send feedback</button>
          <a role="menuitem" href={WHATSAPP} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}><Megaphone size={18} aria-hidden="true" />News on WhatsApp ↗</a>
          <button role="menuitem" onClick={pick(onDeveloper)}><CodeXml size={18} aria-hidden="true" />Developer</button>
          <button role="menuitem" onClick={pick(onSettings)}><Settings size={18} aria-hidden="true" />Settings</button>
        </div>
      )}
    </div>
  )
}
