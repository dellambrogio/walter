import { useEffect, useRef, useState } from 'react'
import { GlyphView } from '../dock/gallery'
import { COLORS, parseGallery } from './gallery'
import { modeIcon, type Mode } from './modes'

type Props = { modes: Mode[]; mode: Mode; onMode: (mode: Mode) => void } // modes: the built-in ones, then the visitor's own

/** The mode switcher, bottom left: a round button in the current mode's colour, popping up the modes above it. */
export function ModeSwitch({ modes, mode, onMode }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(false)
    // Capture phase, so Escape closes the pop and not a panel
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

  if (modes.length < 2) return null
  return (
    <div className="mode-switch" ref={ref}>
      {open && (
        <div className="mode-pop" role="radiogroup" aria-label="Mode">
          {modes.map((m) => (
            <button key={m.id} role="radio" aria-checked={m.id === mode.id} className={`mode-choice ${modeClass(m)}`}
              onClick={() => { onMode(m); setOpen(false) }}>
              <ModeBadge mode={m} className="mode-dot" />
              {m.name}
            </button>
          ))}
        </div>
      )}
      <button className={`mode-button ${modeClass(mode)}`} style={modeStyle(mode)} aria-label={`Mode: ${mode.name}`} title={`${mode.name} mode: change`}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <ModeGlyph mode={mode} />
      </button>
    </div>
  )
}

/** Its colour: summer's or winter's (in the CSS), or its icon's (a custom or a sports mode) */
const ownIcon = (m: Mode) => !!(m.custom || m.icon)
const modeClass = (m: Mode) => (m.custom ? 'custom' : m.id)
const modeStyle = (m: Mode) => {
  const icon = ownIcon(m) ? parseGallery(modeIcon(m)) : null
  return icon ? { background: COLORS[icon.color] } : undefined
}

/** A mode's round badge: its glyph, white on its colour (in the switcher and the Modes dialog) */
export function ModeBadge({ mode, className = 'mode-dot' }: { mode: Mode; className?: string }) {
  return (
    <span className={`${className} ${modeClass(mode)}`} style={modeStyle(mode)} aria-hidden="true">
      <ModeGlyph mode={mode} />
    </span>
  )
}

/** A custom or sports mode's glyph from the gallery; summer's and winter's own */
function ModeGlyph({ mode }: { mode: Mode }) {
  const icon = ownIcon(mode) ? parseGallery(modeIcon(mode)) : null
  return icon ? <GlyphView glyph={icon.glyph} /> : <ModeIcon id={mode.id} />
}

/** A sun for summer, a snowflake for winter, a dot for any other mode */
function ModeIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {id === 'summer' ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
        </>
      ) : id === 'winter' ? (
        <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2M3.5 10.5l3.1-.6-1-3M20.5 13.5l-3.1.6 1 3M3.5 13.5l3.1.6-1 3M20.5 10.5l-3.1-.6 1-3" />
      ) : (
        <circle cx="12" cy="12" r="5" />
      )}
    </svg>
  )
}
