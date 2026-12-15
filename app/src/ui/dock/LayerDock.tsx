import { useEffect, useRef, useState, type CSSProperties, type RefObject, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { BASE_MAPS, RELIEF, RELIEF_PREVIEW } from '../../basemap/basemaps'
import type { Level } from '../../data_providers/swissmobility/api'
import type { LayerChoice } from '../../layers/overlays'
import { isFixed, stackIcon, stackLabel, type Capability, type DockStack, type Preset, type OverlayCapability } from '../presets/presets'
import { FEATURES } from '../shared/features'
import { LEVELS } from '../shared/levels'
import { DrawIcon, EyeIcon, ShadowIcon, FolderIconView, GearIcon, InfoIcon, LevelLine, MenuIcon, PanoramaIcon, PresetsIcon } from './icons'
import { isOverlay, OVERLAY_TILES } from './tiles'
import { MonthCalendar } from './MonthCalendar'
import { DayLight } from './DayLight'
import { useLightPlay } from './useLightPlay'
import { todayIso } from '../shared/dates'
import { hhmm } from '../../data_providers/sbb/clock'
import { ActivityIndicator } from './ActivityIndicator'

type Props = {
  preset: Preset // decides the stacks, in order, and their tiles
  value: LayerChoice
  onChange: (value: LayerChoice) => void
  levels: Level[] // SchweizMobil hike levels drawn (and listed)
  onLevels: (levels: Level[]) => void
  weatherDates: string[] | null // forecast days, null while loading
  fogDates?: string[] // the fog forecast's days, in a preset with Fog
  snowDates?: string[] // the snow model's days, in a preset with Snow depth
  wxDay: string // the day the weather layer shows
  onWxDay: (day: string) => void
  lightTime: number | null // the time of day the map's light shows (minutes since midnight, a whole hour), null: plain daylight
  onLightTime: (minutes: number | null) => void
  lightRendered?: () => Promise<void> // resolves once the map has drawn the light's hour just picked (Play waits for it)
  shadow: boolean // the map lit as at lightTime (Shadow on)
  onShadow: (on: boolean) => void // Shadow on (at noon when no hour is picked) or off; the hour stays
  onPresets: () => void // the Presets dialog: make and edit your own presets
  onSettings: () => void // start station and your data
  onAbout: () => void // about Walter, its data and credits
  drawing: boolean // a hike is being drawn
  onDraw?: () => void // starts or leaves drawing; no draw tile without it
  looking: boolean // Look at is in use
  onLookAt?: () => void // starts or leaves Look at; no tile without it
  drawOff?: boolean // Draw's tile there but not usable in this mode (Preview)
  lookAtOff?: boolean // Look at's tile there but not usable in this mode (Edit, Preview)
  panoramaOpen?: boolean // the Panorama is open
  onPanorama?: () => void // opens or closes the Panorama; no tile without it
  panoramaOff?: boolean // the Panorama's tile there but not usable in this mode (Edit, Preview)
}

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])
const longDay = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

const MENU = ' menu' // the app menu: Presets, Settings and About, after the separator (a space: never a folder's id)
const LAYERS = ' layers' // on a phone, the folders that don't fit, in one popover

// onNames: what is on in a folder of tiles, for the Layers icon's name on a phone
type StackParts = { id: string; label: string; icon: ReactNode; name: string; title: string; on: boolean; dot: boolean; body: ReactNode; onNames?: string[]; untitled?: boolean }

const NARROW = '(max-width: 720px)' // App.css's phone layout: the dock as wide as the screen
const TAP = 44 // a finger's width (App.css's narrow .dock-item min-width)
const GAP = 2 // between the icons there
const SEPARATOR = 5 // the line before the app menu there

/** How many folder icons fit in the dock at a finger's width each, beside the app menu, while it spans a phone's
 *  width; Infinity on a wider screen, where the dock is as wide as its icons. */
function useFolderSlots(ref: RefObject<HTMLDivElement | null>): number {
  const [narrow, setNarrow] = useState(() => typeof matchMedia === 'function' && matchMedia(NARROW).matches)
  const [width, setWidth] = useState(() => (typeof innerWidth === 'number' ? innerWidth - 32 : 0)) // the dock's inside, until measured
  useEffect(() => {
    const mq = matchMedia(NARROW)
    const on = () => setNarrow(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  useEffect(() => {
    const el = ref.current
    if (!narrow || !el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [narrow, ref])
  if (!narrow) return Infinity
  const icons = Math.floor((width - SEPARATOR) / (TAP + GAP)) // n icons and the separator, a gap after each icon
  return Math.max(3, icons - 1) // the app menu is one; never fewer than the day, the base map and Layers
}

/**
 * The map's layers as a dock, centred at the bottom: one row of colourful icons, a dot under each one that is on.
 * The preset lays it out: which stacks, in which order, each opening a popover of its tiles above it. The preset
 * switcher is its own button (PresetSwitch); last, after the separator, the app menu of the rarely used Presets, Settings
 * and About. On a phone, so each icon is a finger wide, the folders that don't fit (the last ones; never the hiking day
 * or the base map) are sections of one Layers popover, the last icon.
 */
export function LayerDock({ preset, value, onChange, levels, onLevels, weatherDates, fogDates, snowDates, wxDay, onWxDay, lightTime, onLightTime, lightRendered, shadow, onShadow, onPresets, onSettings, onAbout, drawing, onDraw, looking, onLookAt, drawOff, lookAtOff, panoramaOpen, onPanorama, panoramaOff }: Props) {
  const [open, setOpen] = useState<string | null>(null) // a folder's id, or MENU
  const [size, setSize] = useState(loadDockSize)
  // Play the hiking day's light: here, not in its popover, so it goes on once Play has closed it
  const lightPlay = useLightPlay({ day: wxDay || todayIso(), value: lightTime, onChange: onLightTime, rendered: lightRendered })
  const playLight = { ...lightPlay, start: () => { lightPlay.start(); setOpen(null) } }
  const ref = useRef<HTMLDivElement>(null)
  const slots = useFolderSlots(ref)
  const base = BASE_MAPS.find((b) => b.id === value.base) ?? BASE_MAPS[0]
  const relief = value.overlays.includes(RELIEF)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(null)
    // Capture phase, so Escape closes the popover and not the whole stage panel
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(null)
      e.stopImmediatePropagation()
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  const stack = (id: string) => () => setOpen(open === id ? null : id)
  const overlayTile = (id: Exclude<OverlayCapability, 'relief'>) => (
    <TileButton key={id} checked={value.overlays.includes(id)} label={OVERLAY_TILES[id].label} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, id) })}>
      <span className="tile tile-icon">{OVERLAY_TILES[id].icon}</span>
    </TileButton>
  )

  // One stack of the layout: its icon's name and state, and its popover's title and body
  const stackParts = (folder: DockStack): StackParts | null => {
    const { stack: id, items } = folder
    const label = stackLabel(folder)
    const icon = <FolderIconView icon={stackIcon(folder)} day={wxDay} time={lightTime} />
    if (id === 'day') {
      const body = (
        <div className="day-pick">
          <MonthCalendar value={wxDay} marked={weatherDates ?? []} fog={fogDates} snow={snowDates} onChange={(d) => { onWxDay(d); setOpen(null) }} />
          <DayLight day={wxDay || todayIso()} value={lightTime} onChange={onLightTime} play={playLight} />
        </div>
      )
      const at = lightTime === null ? '' : `, ${hhmm(lightTime)}`
      return { id, label, icon, name: wxDay ? `${label}: ${longDay(wxDay)}${at}` : lightTime === null ? 'Choose the hiking day' : `Choose the hiking day (light at ${hhmm(lightTime)})`, title: wxDay ? `${label} · ${longDay(wxDay)}` : label, untitled: true, on: !!wxDay, dot: true, body }
    }
    if (id === 'base') {
      const withRelief = items.includes(RELIEF as Capability)
      const body = (
        <>
          <div className="tiles" role="radiogroup" aria-label={label}>
            {BASE_MAPS.map((b) => (
              <TileButton key={b.id} role="radio" checked={value.base === b.id} label={b.label} onClick={() => onChange({ ...value, base: b.id })}>
                <span className={`tile ${b.id}`} style={{ backgroundImage: `url(${b.preview})` }} />
              </TileButton>
            ))}
          </div>
          <div className="tiles">
            {/* Shadow: the light of the hour picked under the calendar (12:00 when none is); off, the plain map. Picking an hour alone doesn't turn it on */}
            <TileButton checked={shadow} label="Shadow" onClick={() => onShadow(!shadow)}>
              <span className="tile tile-icon"><ShadowIcon /></span>
            </TileButton>
            {withRelief && (
              <TileButton checked={relief} label="Relief" onClick={() => onChange({ ...value, overlays: toggle(value.overlays, RELIEF) })}>
                <span className="tile" style={{ backgroundImage: `url(${RELIEF_PREVIEW})` }} />
              </TileButton>
            )}
          </div>
        </>
      )
      const extras = `${shadow ? ' + shadow' : ''}${withRelief && relief ? ' + relief' : ''}`
      return { id, label, icon, name: `${label}: ${base.label}${extras}`, title: label, on: true, dot: true, body }
    }
    const shown = LEVELS.filter((l) => items.includes(l.id))
    const tiles = items.filter((c) => (c === 'draw' ? !!onDraw : c === 'my-hikes' ? FEATURES.myHikes : true))
    if (!tiles.length) return null
    const onNames = [
      ...shown.filter((l) => levels.includes(l.id)).map((l) => l.short ?? l.label),
      ...tiles.filter((c) => isOverlay(c) && value.overlays.includes(c)).map((c) => OVERLAY_TILES[c as Exclude<OverlayCapability, 'relief'>].label),
    ]
    // Like any folder, faded with nothing on; the one with Draw (wherever the layout puts it) is on while drawing
    const busy = tiles.includes('draw') && !!drawing
    const name = busy ? `${label}: drawing` : onNames.length ? `${label}: ${onNames.join(', ')}` : label
    const body = (
      <div className="tiles">
        {tiles.map((c) => {
          const level = shown.find((l) => l.id === c)
          if (level)
            return (
              <TileButton key={c} checked={levels.includes(level.id)} label={level.short ?? level.label} onClick={() => onLevels(toggle(levels, level.id))}>
                <span className="tile tile-line">
                  <LevelLine color={level.color} dashed={level.dashed} />
                </span>
              </TileButton>
            )
          if (c === 'draw')
            return (
              <TileButton key={c} label={drawing ? 'Stop drawing' : 'Draw new hike'} disabled={drawOff} onClick={() => { onDraw?.(); setOpen(null) }}>
                <span className="tile tile-icon"><DrawIcon /></span>
              </TileButton>
            )
          return isOverlay(c) ? overlayTile(c) : null
        })}
      </div>
    )
    return { id, label, icon, name, title: label, on: busy || onNames.length > 0, dot: busy || onNames.length > 0, body, onNames: busy ? [label] : onNames }
  }

  const renderStack = ({ id, icon, name, title, untitled, on, dot, body }: StackParts) => (
    <div className="dock-stack" key={id}>
      <DockItem label={name} on={on} dot={dot} expanded={open === id} onClick={stack(id)}>
        {icon}
      </DockItem>
      {open === id && <Popover title={title} untitled={untitled}>{body}</Popover>}
    </div>
  )

  // On a phone the dock holds only the icons that fit at a finger's width (44 px): with too many folders, the hiking
  // day, the base map and the first others keep their icons, one slot left for Layers, which holds the rest
  const parts = preset.dock.map(stackParts).filter((p): p is StackParts => p !== null)
  let kept = parts
  let grouped: StackParts[] = []
  if (parts.length > slots) {
    let room = slots - 1 - parts.filter((p) => isFixed(p.id)).length
    const keep = new Set(parts.filter((p) => isFixed(p.id) || room-- > 0))
    kept = parts.filter((p) => keep.has(p))
    grouped = parts.filter((p) => !keep.has(p))
  }
  const groupOn = grouped.flatMap((p) => p.onNames ?? [])
  const layers: StackParts | null = grouped.length
    ? {
        id: LAYERS, label: 'Layers', icon: <FolderIconView icon="services" />, title: 'Layers',
        name: groupOn.length ? `Layers: ${groupOn.join(', ')}` : 'Layers', on: groupOn.length > 0, dot: groupOn.length > 0,
        body: (
          <div className="dock-sections">
            {grouped.map((p) => (
              <section key={p.id}>
                <h5>{p.label}</h5>
                {p.body}
              </section>
            ))}
          </div>
        ),
      }
    : null

  return (
    <div className="layer-dock" ref={ref} role="toolbar" aria-label="Map layers" style={{ '--dock-icon': `${size}px` } as CSSProperties}>
      {kept.map(renderStack)}
      {layers && renderStack(layers)}

      <DockSeparator size={size} onSize={setSize} />
      <div className="dock-stack">
        <DockItem label={looking ? 'App menu: looking' : panoramaOpen ? 'App menu: panorama open' : 'App menu'} on dot={!!looking || !!panoramaOpen} expanded={open === MENU} onClick={stack(MENU)}>
          <MenuIcon />
        </DockItem>
        {open === MENU && (
          <Popover title="App menu">
            <div className="tiles">
              {onLookAt && (
                <TileButton label={looking ? 'Stop looking' : 'Look at'} disabled={lookAtOff} onClick={() => { setOpen(null); onLookAt() }}>
                  <span className="tile tile-icon"><EyeIcon /></span>
                </TileButton>
              )}
              {onPanorama && (
                <TileButton label={panoramaOpen ? 'Close panorama' : 'Panorama'} disabled={panoramaOff} onClick={() => { setOpen(null); onPanorama() }}>
                  <span className="tile tile-icon"><PanoramaIcon /></span>
                </TileButton>
              )}
              <TileButton label="Presets" onClick={() => { setOpen(null); onPresets() }}>
                <span className="tile tile-icon"><PresetsIcon /></span>
              </TileButton>
              <TileButton label="Settings" onClick={() => { setOpen(null); onSettings() }}>
                <span className="tile tile-icon"><GearIcon /></span>
              </TileButton>
              <TileButton label="About" onClick={() => { setOpen(null); onAbout() }}>
                <span className="tile tile-icon"><InfoIcon /></span>
              </TileButton>
            </div>
          </Popover>
        )}
      </div>
      <ActivityIndicator />
    </div>
  )
}

// The icons' size, set by dragging the separator, remembered per browser
const DOCK_SIZE_KEY = 'walter.dockSize'
const MIN_SIZE = 24
const MAX_SIZE = 64
const DEFAULT_SIZE = 34
const clampSize = (px: number) => Math.round(Math.min(MAX_SIZE, Math.max(MIN_SIZE, px)))

function loadDockSize(): number {
  try {
    const saved = Number(localStorage.getItem(DOCK_SIZE_KEY))
    return saved ? clampSize(saved) : DEFAULT_SIZE
  } catch {
    return DEFAULT_SIZE // storage blocked
  }
}
function saveDockSize(px: number) {
  try {
    localStorage.setItem(DOCK_SIZE_KEY, String(px))
  } catch {
    // storage blocked: the size just isn't remembered
  }
}

/** The line before the app menu, as in the macOS Dock: drag it up to make the icons bigger, down for smaller
 *  (or the arrow keys once focused); a double click goes back to the usual size. Desktop only: on touch
 *  screens it's just the line, at the usual size. */
function DockSeparator({ size, onSize }: { size: number; onSize: (px: number) => void }) {
  const drag = useRef<{ y: number; size: number; last: number } | null>(null)
  const set = (px: number) => {
    onSize(px)
    saveDockSize(px)
  }
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType === 'touch') return // desktop only
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, size, last: size }
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const px = clampSize(d.size + (d.y - e.clientY) / 2) // half the drag: the icons grow without rushing off
    if (px !== d.last) onSize((d.last = px))
  }
  const onPointerUp = () => {
    if (drag.current) saveDockSize(drag.current.last)
    drag.current = null
  }
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowUp: 2, ArrowRight: 2, ArrowDown: -2, ArrowLeft: -2 }[e.key]
    if (!step) return
    e.preventDefault()
    set(clampSize(size + step))
  }
  return (
    <div className="dock-separator" role="separator" aria-orientation="vertical" aria-label="Dock size: drag up or down"
      aria-valuemin={MIN_SIZE} aria-valuemax={MAX_SIZE} aria-valuenow={size} tabIndex={0} data-tip="Drag to resize the dock"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown} onDoubleClick={() => set(DEFAULT_SIZE)} />
  )
}

type ItemProps = { label: string; on: boolean; dot?: boolean; pressed?: boolean; expanded?: boolean; onClick: () => void; children: ReactNode }

/** One dock icon: its name shows on hover, a dot below while it is on, faded while off (in its own colours). */
function DockItem({ label, on, dot = true, pressed, expanded, onClick, children }: ItemProps) {
  return (
    <button className={`dock-item${on ? '' : ' off'}`} aria-label={label} aria-pressed={pressed} aria-expanded={expanded} data-tip={label} onClick={onClick}>
      {children}
      <span className={`dock-dot${on && dot ? ' on' : ''}`} aria-hidden="true" />
    </button>
  )
}

/** A popover above its dock icon: a title, then rows of tiles. Untitled (the hiking day's: its calendar says the
 *  month and marks the day), the title only names it for a screen reader. */
function Popover({ title, untitled, children }: { title: string; untitled?: boolean; children: ReactNode }) {
  return (
    <div className="dock-popover" role="dialog" aria-label={title}>
      {!untitled && <h4>{title}</h4>}
      <div className="dock-popover-body">{children}</div>
    </div>
  )
}

type TileProps = { checked?: boolean; label: string; role?: 'radio'; disabled?: boolean; onClick: () => void; children: ReactNode } // no checked: an action, never greyed

/** A square tile with its label below, the same in every popover: a switch, a choice, or (unchecked) an action. */
function TileButton({ checked, label, role, disabled, onClick, children }: TileProps) {
  return (
    <button className="tile-button" role={role} aria-checked={role ? checked : undefined} aria-pressed={role ? undefined : checked} disabled={disabled} onClick={onClick}>
      {children}
      {label}
    </button>
  )
}
