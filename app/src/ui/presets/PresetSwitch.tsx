import { useEffect, useRef, useState } from 'react'
import { GlyphView } from '../dock/gallery'
import { COLORS, parseGallery } from './gallery'
import { presetIcon, type Preset } from './presets'

type Props = { presets: Preset[]; preset: Preset; onPreset: (preset: Preset) => void; onEdit: () => void } // presets: the built-in ones, then the visitor's own; onEdit: the Presets dialog

/** The preset switcher, bottom left: a round button in the current preset's colour, popping up the presets above it,
 *  and last Edit presets… (the Presets dialog: make and edit your own). */
export function PresetSwitch({ presets, preset, onPreset, onEdit }: Props) {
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

  if (presets.length < 2) return null
  return (
    <div className="preset-switch" ref={ref}>
      {open && (
        <div className="preset-pop">
          <div className="preset-choices" role="radiogroup" aria-label="Preset">
          {presets.map((m) => (
            <button key={m.id} role="radio" aria-checked={m.id === preset.id} className={`preset-choice ${presetClass(m)}`}
              onClick={() => { onPreset(m); setOpen(false) }}>
              <PresetBadge preset={m} className="preset-dot" />
              {m.name}
            </button>
          ))}
          </div>
          <button className="preset-edit" onClick={() => { setOpen(false); onEdit() }}>
            Edit presets…
          </button>
        </div>
      )}
      <button className={`preset-button ${presetClass(preset)}`} style={presetStyle(preset)} aria-label={`Preset: ${preset.name}`} title={`${preset.name} preset: change`}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <PresetGlyph preset={preset} />
      </button>
    </div>
  )
}

/** Its colour: summer's or winter's (in the CSS), or its icon's (a custom or a sports preset) */
const ownIcon = (m: Preset) => !!(m.custom || m.icon)
const presetClass = (m: Preset) => (m.custom ? 'custom' : m.id)
const presetStyle = (m: Preset) => {
  const icon = ownIcon(m) ? parseGallery(presetIcon(m)) : null
  return icon ? { background: COLORS[icon.color] } : undefined
}

/** A preset's round badge: its glyph, white on its colour (in the switcher and the Presets dialog) */
export function PresetBadge({ preset, className = 'preset-dot' }: { preset: Preset; className?: string }) {
  return (
    <span className={`${className} ${presetClass(preset)}`} style={presetStyle(preset)} aria-hidden="true">
      <PresetGlyph preset={preset} />
    </span>
  )
}

/** A custom or sports preset's glyph from the gallery; summer's and winter's own */
function PresetGlyph({ preset }: { preset: Preset }) {
  const icon = ownIcon(preset) ? parseGallery(presetIcon(preset)) : null
  return icon ? <GlyphView glyph={icon.glyph} /> : <PresetIcon id={preset.id} />
}

/** A sun for summer, a snowflake for winter, a dot for any other preset */
function PresetIcon({ id }: { id: string }) {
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
