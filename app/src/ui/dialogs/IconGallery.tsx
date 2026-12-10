import { useEffect, useRef, useState } from 'react'
import { GalleryIconView } from '../dock/gallery'
import { FolderIconView } from '../dock/icons'
import { COLOR_IDS, COLORS, galleryIcon, GLYPHS, glyphName, parseGallery, type ColorId, type GalleryIcon } from '../presets/gallery'
import { recolour as recolourIcon, type FolderIcon } from '../presets/presets'

// The dock's own icons a folder can take (not the hiking day's or the base map's)
const DOCK_CHOICES: { icon: FolderIcon; name: string }[] = [
  { icon: 'hikes', name: 'Hiking Switzerland Mobility' },
  { icon: 'trails', name: 'Hiking trails' },
  { icon: 'mine', name: 'My Hikes' },
  { icon: 'services', name: 'Services' },
  { icon: 'places', name: 'Places' },
]

type Props<T extends FolderIcon> = {
  value: T
  label: string // what the icon is for, e.g. "the folder Favourites"
  dockIcons?: boolean // offer the dock's own icons too (folders)
  onPick: (icon: T | GalleryIcon) => void
  onClose: () => void
}

/** The icon gallery, open under what it's for: a colour, then a glyph (searchable), or one of the dock's own icons.
 *  A new colour recolours the icon in use at once (a dock icon becomes its nearest glyph); a glyph picked closes it. */
export function IconGallery<T extends FolderIcon>({ value, label, dockIcons, onPick, onClose }: Props<T>) {
  const current = parseGallery(value)
  const [color, setColor] = useState<ColorId>(current?.color ?? 'violet')
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const q = query.trim().toLowerCase()
  const glyphs = GLYPHS.filter((g) => !q || glyphName(g).toLowerCase().includes(q))

  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    // Into the gallery, on the icon in use (else the first choice), for the keyboard
    ref.current?.querySelector<HTMLElement>('.icon-gallery-grid [aria-checked="true"], button')?.focus({ preventScroll: true })
    // Escape closes the gallery, not the whole dialog (which checks for an open gallery)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      close.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  // A colour applies at once: to the glyph in use, or (a dock icon, which has its own colours) to its nearest glyph
  const recolour = (c: ColorId) => {
    setColor(c)
    onPick(recolourIcon(value, c))
  }

  return (
    <div className="icon-gallery" ref={ref} role="group" aria-label={`Icon of ${label}`}>
      {dockIcons && (
        <div className="icon-gallery-row" role="radiogroup" aria-label="The dock's icons">
          {DOCK_CHOICES.map((d) => (
            <button key={d.icon} className="presets-icon" role="radio" aria-checked={value === d.icon} aria-label={d.name} title={d.name}
              onClick={() => { onPick(d.icon as T); onClose() }}>
              <FolderIconView icon={d.icon} />
            </button>
          ))}
        </div>
      )}
      <div className="icon-gallery-row" role="radiogroup" aria-label="Colour">
        {COLOR_IDS.map((c) => (
          <button key={c} className="icon-swatch" role="radio" aria-checked={c === color} aria-label={c} title={c}
            style={{ background: COLORS[c] }} onClick={() => recolour(c)} />
        ))}
      </div>
      <input className="icon-gallery-search" type="search" placeholder="Search icons, e.g. mountain" aria-label="Search icons" value={query}
        onChange={(e) => setQuery(e.target.value)} />
      <div className="icon-gallery-grid" role="radiogroup" aria-label="Icons">
        {glyphs.map((g) => {
          const icon = galleryIcon(g, color)
          return (
            <button key={g} className="presets-icon" role="radio" aria-checked={current?.glyph === g} aria-label={glyphName(g)} title={glyphName(g)}
              onClick={() => { onPick(icon); onClose() }}>
              <GalleryIconView icon={icon} />
            </button>
          )
        })}
        {!glyphs.length && <p className="settings-hint">No icon called “{query.trim()}”.</p>}
      </div>
    </div>
  )
}
