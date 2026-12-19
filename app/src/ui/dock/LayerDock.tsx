import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { stackLabel, type DockStack, type Preset } from '../presets/presets'
import { CalendarIcon, DrawIcon, EyeIcon, GearIcon, InfoIcon, MenuIcon, PanoramaIcon, PresetsIcon } from './icons'
import { MonthCalendar } from './MonthCalendar'
import { DayLight } from './DayLight'
import { useLightPlay } from './useLightPlay'
import { todayIso } from '../shared/dates'
import { hhmm } from '../../data_providers/sbb/clock'
import { ActivityIndicator } from './ActivityIndicator'

type Props = {
  preset: Preset // its hiking day folder's name
  weatherDates: string[] | null // forecast days, null while loading
  fogDates?: string[] // the fog forecast's days, in a preset with Fog
  snowDates?: string[] // the snow model's days, in a preset with Snow depth
  wxDay: string // the day the weather layer shows
  onWxDay: (day: string) => void
  lightTime: number | null // the time of day the map's light shows (minutes since midnight, a whole hour), null: plain daylight
  onLightTime: (minutes: number | null) => void
  lightRendered?: () => Promise<void> // resolves once the map has drawn the light's hour just picked (Play waits for it)
  onPresets: () => void // the Presets dialog: make and edit your own presets
  onSettings: () => void // start station and your data
  onAbout: () => void // about Walter, its data and credits
  drawing: boolean // a hike is being drawn
  onDraw?: () => void // starts or leaves drawing; no Draw icon without it
  looking: boolean // Look at is in use
  onLookAt?: () => void // starts or leaves Look at; no tile without it
  drawOff?: boolean // Draw's icon there but not usable in this mode (Preview)
  lookAtOff?: boolean // Look at's tile there but not usable in this mode (Edit, Preview)
  panoramaOpen?: boolean // the Panorama is open
  onPanorama?: () => void // opens or closes the Panorama; no tile without it
  panoramaOff?: boolean // the Panorama's tile there but not usable in this mode (Edit, Preview)
}

const longDay = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

const DAY = 'day'
const MENU = ' menu' // the app menu: Presets, Settings and About, after the separator

/**
 * The dock, centred at the bottom: the hiking day (its calendar and the day's light), Draw new hike (in a preset
 * that draws), and after the separator the app menu (Look at, Panorama, Presets, Settings, About). The layers are in
 * the Layers drawer on the right (MapDrawers, LayersDrawer).
 */
export function LayerDock({ preset, weatherDates, fogDates, snowDates, wxDay, onWxDay, lightTime, onLightTime, lightRendered, onPresets, onSettings, onAbout, drawing, onDraw, looking, onLookAt, drawOff, lookAtOff, panoramaOpen, onPanorama, panoramaOff }: Props) {
  const [open, setOpen] = useState<string | null>(null) // DAY or MENU
  const [size, setSize] = useState(loadDockSize)
  // Play the hiking day's light: here, not in its popover, so it goes on once Play has closed it
  const lightPlay = useLightPlay({ day: wxDay || todayIso(), value: lightTime, onChange: onLightTime, rendered: lightRendered })
  const playLight = { ...lightPlay, start: () => { lightPlay.start(); setOpen(null) } }
  const ref = useRef<HTMLDivElement>(null)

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
  const dayFolder: DockStack = preset.dock.find((s) => s.stack === DAY) ?? { stack: DAY, items: [] }
  const dayLabel = stackLabel(dayFolder)
  const at = lightTime === null ? '' : `, ${hhmm(lightTime)}`
  const dayName = wxDay ? `${dayLabel}: ${longDay(wxDay)}${at}` : lightTime === null ? 'Choose the hiking day' : `Choose the hiking day (light at ${hhmm(lightTime)})`

  return (
    <div className="layer-dock" ref={ref} role="toolbar" aria-label="Hiking day and tools" style={{ '--dock-icon': `${size}px` } as CSSProperties}>
      <div className="dock-stack">
        <DockItem label={dayName} on={!!wxDay} expanded={open === DAY} onClick={stack(DAY)}>
          <CalendarIcon day={wxDay} time={lightTime} />
        </DockItem>
        {open === DAY && (
          <Popover title={wxDay ? `${dayLabel} · ${longDay(wxDay)}` : dayLabel} untitled>
            <div className="day-pick">
              <MonthCalendar value={wxDay} marked={weatherDates ?? []} fog={fogDates} snow={snowDates} onChange={(d) => { onWxDay(d); setOpen(null) }} />
              <DayLight day={wxDay || todayIso()} value={lightTime} onChange={onLightTime} play={playLight} />
            </div>
          </Popover>
        )}
      </div>
      {onDraw && (
        <div className="dock-stack">
          {/* Draw new hike: on while drawing, a click leaves it; greyed out where drawing isn't possible (Preview) */}
          <DockItem label={drawing ? 'Stop drawing' : 'Draw new hike'} on={drawing} disabled={drawOff && !drawing} onClick={() => { setOpen(null); onDraw() }}>
            <DrawIcon />
          </DockItem>
        </div>
      )}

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

type ItemProps = { label: string; on: boolean; dot?: boolean; pressed?: boolean; expanded?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }

/** One dock icon: its name shows on hover, a dot below while it is on, faded while off (in its own colours). */
function DockItem({ label, on, dot = true, pressed, expanded, disabled, onClick, children }: ItemProps) {
  return (
    <button className={`dock-item${on ? '' : ' off'}`} aria-label={label} aria-pressed={pressed} aria-expanded={expanded} disabled={disabled} data-tip={label} onClick={onClick}>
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

type TileProps = { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }

/** A square tile with its label below: one of the app menu's actions */
function TileButton({ label, disabled, onClick, children }: TileProps) {
  return (
    <button className="tile-button" disabled={disabled} onClick={onClick}>
      {children}
      {label}
    </button>
  )
}
