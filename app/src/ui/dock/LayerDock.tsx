import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { BASE_MAPS, RELIEF, RELIEF_PREVIEW } from '../../basemap/basemaps'
import type { Level } from '../../data_providers/swissmobility/api'
import type { LayerChoice } from '../../layers/overlays'
import { PLACES, type Glyph } from '../../layers/places'
import { FEATURES } from '../shared/features'
import { LEVELS } from '../shared/levels'
import { MonthCalendar } from './MonthCalendar'

type Props = {
  value: LayerChoice
  onChange: (value: LayerChoice) => void
  levels: Level[] // SchweizMobil hike levels drawn (and listed)
  onLevels: (levels: Level[]) => void
  weatherDates: string[] | null // forecast days, null while loading
  wxDay: string // the day the weather layer shows
  onWxDay: (day: string) => void
  onSettings: () => void // start station and your data
  onAbout: () => void // about Walter, its data and credits
  drawing: boolean // a hike is being drawn
  onDraw?: () => void // starts or leaves drawing; no draw item without it
}

type Stack = 'day' | 'base' | 'hikes' | 'trails' | 'mine' | 'services' | 'places'

const HIKES = 'Hiking Switzerland Mobility'
const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])
const weekday = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' })
const dayOfMonth = (iso: string) => new Date(`${iso}T12:00`).getDate()
const longDay = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

type Toggle = { id: string; label: string; icon: ReactNode }

// The overlays in the Services stack, one tile each
const SERVICES: Toggle[] = [
  { id: 'weather', label: 'Weather', icon: <SunIcon /> },
  { id: 'stops', label: 'Public transport', icon: <BusIcon /> },
  { id: 'lifts', label: 'Lifts', icon: <LiftIcon /> },
  { id: 'carsharing', label: 'Car sharing', icon: <CarIcon /> },
  { id: 'webcams', label: 'Webcams', icon: <WebcamIcon /> },
  { id: 'huts', label: 'SAC huts', icon: <HutIcon /> },
]

// The overlays in the Hiking trails stack (layers/trails.ts), one tile each
const TRAILS: Toggle[] = [
  { id: 'trails', label: 'Trails', icon: <TrailIcon /> },
  { id: 'closures', label: 'Closures & detours', icon: <ClosureIcon /> },
  { id: 'steep', label: 'Slopes over 30°', icon: <SlopeIcon /> },
  { id: 'wildlife', label: 'Wildlife areas', icon: <WildlifeIcon /> },
]
const MINE = 'my-hikes' // the My Hikes overlay

/**
 * The map's layers as a dock, centred at the bottom: one row of colourful icons, a dot under each one that is on.
 * Base map, hikes and weather are stacks that open a popover of tiles above them; the rest toggle with one click.
 */
export function LayerDock({ value, onChange, levels, onLevels, weatherDates, wxDay, onWxDay, onSettings, onAbout, drawing, onDraw }: Props) {
  const [open, setOpen] = useState<Stack | null>(null)
  const [size, setSize] = useState(loadDockSize)
  const ref = useRef<HTMLDivElement>(null)
  const base = BASE_MAPS.find((b) => b.id === value.base) ?? BASE_MAPS[0]
  const relief = value.overlays.includes(RELIEF)
  const trailsOn = TRAILS.filter((t) => value.overlays.includes(t.id))
  const servicesOn = SERVICES.filter((t) => value.overlays.includes(t.id))
  const placesOn = PLACES.filter((p) => value.overlays.includes(p.id))
  const mineShown = FEATURES.myHikes && value.overlays.includes(MINE)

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

  const stack = (id: Stack) => () => setOpen(open === id ? null : id)

  return (
    <div className="layer-dock" ref={ref} role="toolbar" aria-label="Map layers" style={{ '--dock-icon': `${size}px` } as CSSProperties}>
      <div className="dock-stack">
        <DockItem label={wxDay ? `Hiking day: ${longDay(wxDay)}` : 'Choose the hiking day'} on={!!wxDay} expanded={open === 'day'} onClick={stack('day')}>
          <CalendarIcon day={wxDay} />
        </DockItem>
        {open === 'day' && (
          <Popover title={wxDay ? `Hiking day · ${longDay(wxDay)}` : 'Hiking day'}>
            <MonthCalendar value={wxDay} marked={weatherDates ?? []} onChange={(d) => { onWxDay(d); setOpen(null) }} />
          </Popover>
        )}
      </div>

      <div className="dock-stack">
        <DockItem label={`Base map: ${base.label}${relief ? " + relief" : ""}`} on expanded={open === 'base'} onClick={stack('base')}>
          <BaseMapIcon />
        </DockItem>
        {open === 'base' && (
          <Popover title="Base map">
            <div className="tiles" role="radiogroup" aria-label="Base map">
              {BASE_MAPS.map((b) => (
                <TileButton key={b.id} role="radio" checked={value.base === b.id} label={b.label} onClick={() => onChange({ ...value, base: b.id })}>
                  <span className={`tile ${b.id}`} style={{ backgroundImage: `url(${b.preview})` }} />
                </TileButton>
              ))}
            </div>
            <div className="tiles">
              <TileButton checked={relief} label="Relief" onClick={() => onChange({ ...value, overlays: toggle(value.overlays, RELIEF) })}>
                <span className="tile" style={{ backgroundImage: `url(${RELIEF_PREVIEW})` }} />
              </TileButton>
            </div>
          </Popover>
        )}
      </div>

      <div className="dock-stack">
        <DockItem label={HIKES} on={levels.length > 0} expanded={open === 'hikes'} onClick={stack('hikes')}>
          <HikerIcon />
        </DockItem>
        {open === 'hikes' && (
          <Popover title={HIKES}>
            <div className="tiles">
              {LEVELS.map((l) => (
                <TileButton key={l.id} checked={levels.includes(l.id)} label={l.short ?? l.label} onClick={() => onLevels(toggle(levels, l.id))}>
                  <span className="tile tile-line">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      <path d="M6 38 C16 34 14 22 24 20 S36 14 42 8" fill="none" stroke={l.color} strokeWidth="5" strokeLinecap="round"
                        strokeDasharray={l.dashed ? '6 6' : undefined} />
                    </svg>
                  </span>
                </TileButton>
              ))}
            </div>
          </Popover>
        )}
      </div>

      <div className="dock-stack">
        <DockItem label={trailsOn.length ? `Hiking trails: ${trailsOn.map((t) => t.label).join(', ')}` : 'Hiking trails'} on={trailsOn.length > 0}
          expanded={open === 'trails'} onClick={stack('trails')}>
          <SignpostIcon />
        </DockItem>
        {open === 'trails' && (
          <Popover title="Hiking trails">
            <div className="tiles">
              {TRAILS.map((t) => (
                <TileButton key={t.id} checked={value.overlays.includes(t.id)} label={t.label} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, t.id) })}>
                  <span className="tile tile-icon">{t.icon}</span>
                </TileButton>
              ))}
            </div>
          </Popover>
        )}
      </div>
      {(onDraw || FEATURES.myHikes) && (
        <div className="dock-stack">
          <DockItem label={drawing ? 'My Hikes: drawing' : 'My Hikes'} on dot={drawing || mineShown} expanded={open === 'mine'} onClick={stack('mine')}>
            <MyHikesIcon />
          </DockItem>
          {open === 'mine' && (
            <Popover title="My Hikes">
              <div className="tiles">
                {onDraw && (
                  <TileButton label={drawing ? 'Stop drawing' : 'Draw new hike'} onClick={() => { onDraw(); setOpen(null) }}>
                    <span className="tile tile-icon"><DrawIcon /></span>
                  </TileButton>
                )}
                {FEATURES.myHikes && (
                  <TileButton checked={mineShown} label="Show my hikes" onClick={() => onChange({ ...value, overlays: toggle(value.overlays, MINE) })}>
                    <span className="tile tile-icon"><PinIcon /></span>
                  </TileButton>
                )}
              </div>
            </Popover>
          )}
        </div>
      )}
      <div className="dock-stack">
        <DockItem label={servicesOn.length ? `Services: ${servicesOn.map((t) => t.label).join(', ')}` : 'Services'} on={servicesOn.length > 0}
          expanded={open === 'services'} onClick={stack('services')}>
          <ServicesIcon />
        </DockItem>
        {open === 'services' && (
          <Popover title="Services">
            <div className="tiles">
              {SERVICES.map((t) => (
                <TileButton key={t.id} checked={value.overlays.includes(t.id)} label={t.label} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, t.id) })}>
                  <span className="tile tile-icon">{t.icon}</span>
                </TileButton>
              ))}
            </div>
          </Popover>
        )}
      </div>

      <div className="dock-stack">
        <DockItem label={placesOn.length ? `Places: ${placesOn.map((p) => p.label).join(', ')}` : 'Places'} on={placesOn.length > 0}
          expanded={open === 'places'} onClick={stack('places')}>
          <PlacesIcon />
        </DockItem>
        {open === 'places' && (
          <Popover title="Places">
            <div className="tiles">
              {PLACES.map((p) => (
                <TileButton key={p.id} checked={value.overlays.includes(p.id)} label={p.label} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, p.id) })}>
                  <span className="tile tile-icon">
                    <GlyphIcon color={p.color} glyph={p.glyph} />
                  </span>
                </TileButton>
              ))}
            </div>
          </Popover>
        )}
      </div>

      <DockSeparator size={size} onSize={setSize} />
      <DockItem label="Settings: start station and your data" on dot={false} onClick={onSettings}>
        <GearIcon />
      </DockItem>
      <DockItem label="About Walter, data and credits" on dot={false} onClick={onAbout}>
        <InfoIcon />
      </DockItem>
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

/** The line before Settings, as in the macOS Dock: drag it up to make the icons bigger, down for smaller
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

/** One dock icon: its name shows on hover, a dot below while it is on, greyed out while off. */
function DockItem({ label, on, dot = true, pressed, expanded, onClick, children }: ItemProps) {
  return (
    <button className={`dock-item${on ? '' : ' off'}`} aria-label={label} aria-pressed={pressed} aria-expanded={expanded} data-tip={label} onClick={onClick}>
      {children}
      <span className={`dock-dot${on && dot ? ' on' : ''}`} aria-hidden="true" />
    </button>
  )
}

/** A popover above its dock icon: a title, then rows of tiles. */
function Popover({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="dock-popover" role="dialog" aria-label={title}>
      <h4>{title}</h4>
      <div className="dock-popover-body">{children}</div>
    </div>
  )
}

type TileProps = { checked?: boolean; label: string; role?: 'radio'; onClick: () => void; children: ReactNode } // no checked: an action, never greyed

/** A square tile with its label below, the same in every popover: a switch, a choice, or (unchecked) an action. */
function TileButton({ checked, label, role, onClick, children }: TileProps) {
  return (
    <button className="tile-button" role={role} aria-checked={role ? checked : undefined} aria-pressed={role ? undefined : checked} onClick={onClick}>
      {children}
      {label}
    </button>
  )
}

/** Base map: the swisstopo app icon (used with their authorization). */
function BaseMapIcon() {
  return <img className="dock-icon" src={`${import.meta.env.BASE_URL}icons/swisstopo.png`} alt="" />
}

// App-style icons: a white glyph on a coloured rounded square
const Icon = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill={bg} />
    <g fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  </svg>
)
/** The SchweizMobil logo mark, the red square (used with their authorization). */
function HikerIcon() {
  return <img className="dock-icon" src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />
}
/** A tear-off calendar page showing the chosen day (weekday and day of the month), or blank before one is chosen. */
function CalendarIcon({ day }: { day: string }) {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#fff" stroke="#d8d6d0" />
      <path d="M0 8a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v3H0z" fill="#e5322d" />
      {day ? (
        <>
          <text x="16" y="8.6" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif">
            {weekday(day).toUpperCase()}
          </text>
          <text x="16" y="27" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1a1a1a" fontFamily="system-ui, sans-serif">
            {dayOfMonth(day)}
          </text>
        </>
      ) : (
        <g fill="#c9c7c0">
          {[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={6 + c * 5.5} y={14 + r * 5} width="3.5" height="3" rx="0.8" />))}
        </g>
      )}
    </svg>
  )
}
function InfoIcon() {
  return (
    <Icon bg="#6b6a66">
      <circle cx="16" cy="16" r="9" />
      <path d="M16 15v6" />
      <circle cx="16" cy="11" r="0.6" fill="#fff" />
    </Icon>
  )
}
function GearIcon() {
  return (
    <Icon bg="#6b6a66">
      <circle cx="16" cy="16" r="3.6" />
      <path d="M16 6.5v3M16 22.5v3M6.5 16h3M22.5 16h3M9.3 9.3l2.1 2.1M20.6 20.6l2.1 2.1M9.3 22.7l2.1-2.1M20.6 11.4l2.1-2.1" />
      <circle cx="16" cy="16" r="7" />
    </Icon>
  )
}
function SunIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="dock-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3aa0ef" />
          <stop offset="1" stopColor="#1f6fc9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#dock-sky)" />
      <circle cx="13" cy="13" r="5" fill="#ffcc33" />
      <path d="M11 24h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.5A3.3 3.3 0 0 0 11 24z" fill="#fff" />
    </svg>
  )
}
/** The Hiking trails group: a Swiss trail signpost (two yellow arrows on a grey pole, the red-white-red band of
 *  a mountain trail below them) against a sky over green hills. */
function SignpostIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="dock-trail-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc0ef" />
          <stop offset="1" stopColor="#bfe2f7" />
        </linearGradient>
        <clipPath id="dock-trail-clip">
          <rect width="32" height="32" rx="8" />
        </clipPath>
      </defs>
      <g clipPath="url(#dock-trail-clip)">
        <rect width="32" height="32" fill="url(#dock-trail-sky)" />
        <path d="M0 25 Q8 19 16 23 T32 21 V32 H0Z" fill="#4f9a3f" />
        <rect x="14.6" y="5" width="2.8" height="24" rx="0.8" fill="#8d8b85" />
        <rect x="14.6" y="20" width="2.8" height="1.4" fill="#fff" />
        <rect x="14.6" y="18.6" width="2.8" height="1.4" fill="#e30613" />
        <rect x="14.6" y="21.4" width="2.8" height="1.4" fill="#e30613" />
        <path d="M17.4 6.5H25.5L29 9.5 25.5 12.5H17.4Z" fill="#f2d21b" stroke="#c9a900" strokeWidth="0.6" />
        <path d="M14.6 12.5H6.5L3 15.5 6.5 18.5H14.6Z" fill="#f2d21b" stroke="#c9a900" strokeWidth="0.6" />
      </g>
    </svg>
  )
}
/** Hiking trails: one big yellow trail sign on dark grey, after the Schweizer Wanderwege signpost. */
function TrailIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#4a4a48" />
      <path d="M3 9.5H22.5L29 16l-6.5 6.5H3Z" fill="#f2d21b" />
    </svg>
  )
}
/** Closures & detours: a red dashed (closed) trail and an orange one around it, a no-entry sign on top. */
function ClosureIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#f4f3ef" />
      <path d="M4 22 C10 22 12 12 18 12 S26 10 28 8" fill="none" stroke="#f5a800" strokeWidth="3" strokeLinecap="round" />
      <path d="M4 26 C12 26 20 24 28 18" fill="none" stroke="#e30613" strokeWidth="3" strokeDasharray="4 3" />
      <circle cx="21" cy="21" r="6" fill="#e30613" stroke="#fff" strokeWidth="1.2" />
      <rect x="17.5" y="20" width="7" height="2" rx="0.5" fill="#fff" />
    </svg>
  )
}
/** Slopes over 30°: a steep orange mountainside under a blue sky. */
function SlopeIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#cfe4f4" />
      <path d="M0 26 L12 8 L20 16 L24 12 L32 22 V24a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="#8c8a83" />
      <path d="M12 8 L20 16 L16 24 L4 20Z" fill="#f08a24" />
      <path d="M12 8 L9 13.5 L12 12 L14 14Z" fill="#fff" />
    </svg>
  )
}
/** Wildlife areas: a stag's head, white on forest green. */
function WildlifeIcon() {
  return (
    <Icon bg="#3f7d3a">
      <path d="M16 26c-2.5 0-4-3-4-6.5 0-2 1.6-3.5 4-3.5s4 1.5 4 3.5c0 3.5-1.5 6.5-4 6.5z" fill="#fff" />
      <path d="M13 16.5C10 14 8 11 8 6M8 10.5 5 9M10.5 13.5 7 14M19 16.5C22 14 24 11 24 6M24 10.5 27 9M21.5 13.5 25 14" />
    </Icon>
  )
}
/** Public transport: train, bus, boat and tram, white on the blue of Swiss transport signs, four to a square. */
function BusIcon() {
  const blue = '#005ca9'
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={blue} />
      <path d="M16 3v26M3 16h26" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.8" />
      <g fill="#fff">
        {/* train, top left */}
        <rect x="5" y="3.8" width="6.4" height="8" rx="2" />
        <rect x="6.2" y="5.2" width="4" height="2.6" rx="0.6" fill={blue} />
        <circle cx="6.9" cy="9.9" r="0.6" fill={blue} />
        <circle cx="9.5" cy="9.9" r="0.6" fill={blue} />
        <path d="M6.3 11.8l-1 1.6M10.1 11.8l1 1.6" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
        {/* bus, top right */}
        <rect x="20.3" y="4" width="7.4" height="8.2" rx="1.4" />
        <rect x="21.3" y="5.2" width="5.4" height="3" rx="0.5" fill={blue} />
        <circle cx="22" cy="10.3" r="0.6" fill={blue} />
        <circle cx="26" cy="10.3" r="0.6" fill={blue} />
        <rect x="20.9" y="12" width="1.5" height="1.4" rx="0.4" />
        <rect x="25.6" y="12" width="1.5" height="1.4" rx="0.4" />
        {/* boat, bottom left */}
        <path d="M3.8 23.2h11l-2 3.4H5.6z" />
        <rect x="6" y="20.6" width="6.2" height="2" rx="0.4" />
        <rect x="8.3" y="18.6" width="1.6" height="1.6" />
        <path d="M3.5 28.2q1.2-0.9 2.4 0t2.4 0 2.4 0 2.4 0 2.4 0" fill="none" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" />
        {/* tram, bottom right */}
        <path d="M21.4 18.6h5.2M24 18.6v1.4" fill="none" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
        <rect x="20.8" y="20" width="6.4" height="7.6" rx="1.6" />
        <rect x="21.9" y="21.3" width="4.2" height="2.6" rx="0.5" fill={blue} />
        <circle cx="22.6" cy="25.8" r="0.55" fill={blue} />
        <circle cx="25.4" cy="25.8" r="0.55" fill={blue} />
      </g>
    </svg>
  )
}
/** Lifts: the cable-car logo from zebi.ch. */
function LiftIcon() {
  return <img className="dock-icon" src={`${import.meta.env.BASE_URL}icons/lifts.jpg`} alt="" />
}
/** Car sharing: a white car on Mobility red, the colour of the stations on the map. */
function CarIcon() {
  const red = '#eb0000'
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={red} />
      <path
        d="M5 21v-4.2q0-1.6 1.6-2l3.4-.8 3.2-4.2q.8-1 2-1h5.6q1.2 0 2 1l2.8 4.2 1.2.3q1.2.4 1.2 1.8V21z"
        fill="#fff"
      />
      <path d="M14.2 11.4h2.6v3h-3.8zM18.6 11.4h2.2l2.2 3h-4.4z" fill={red} />
      <circle cx="10.5" cy="21.5" r="3" fill="#fff" stroke={red} strokeWidth="1.4" />
      <circle cx="21.5" cy="21.5" r="3" fill="#fff" stroke={red} strokeWidth="1.4" />
    </svg>
  )
}
/** Webcams: a white camera on green, the colour of the cameras on the map. */
function WebcamIcon() {
  const green = '#2fa36b'
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={green} />
      <rect x="5" y="11" width="22" height="14" rx="3" fill="#fff" />
      <rect x="11" y="8" width="8" height="4" rx="1" fill="#fff" />
      <circle cx="16" cy="18" r="4.6" fill={green} />
      <circle cx="16" cy="18" r="2.3" fill="#fff" />
      <circle cx="23" cy="14.2" r="1.1" fill={green} />
    </svg>
  )
}
/** Services: an app folder of what it holds: train, cable car, hut and webcam, each on its own colour. */
function ServicesIcon() {
  const [red, blue, orange, green] = ['#eb0000', '#2f8fe0', '#e8822a', '#2fa36b']
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="dock-services" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4a5c" />
          <stop offset="1" stopColor="#232e3a" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#dock-services)" />
      {/* train, top left */}
      <rect x="3.5" y="3.5" width="11.5" height="11.5" rx="3" fill={red} />
      <rect x="6.2" y="5.3" width="6" height="7" rx="1.8" fill="#fff" />
      <rect x="7.2" y="6.4" width="4" height="2.4" rx="0.5" fill={red} />
      <path d="M7.4 12.3l-0.9 1.4M11 12.3l0.9 1.4" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" />
      {/* cable car, top right */}
      <rect x="17" y="3.5" width="11.5" height="11.5" rx="3" fill={blue} />
      <path d="M18 6.6L27.5 4.8M22.7 5.7v1.9" stroke="#fff" strokeWidth="0.8" />
      <rect x="19.6" y="7.6" width="6.2" height="5.6" rx="1.2" fill="#fff" />
      <rect x="20.5" y="8.5" width="4.4" height="2" rx="0.4" fill={blue} />
      {/* hut, bottom left */}
      <rect x="3.5" y="17" width="11.5" height="11.5" rx="3" fill={orange} />
      <path d="M5.2 24L9.25 19.6L13.3 24" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M6.6 23.2V26.8H11.9V23.2L9.25 20.4Z" fill="#fff" />
      <rect x="8.4" y="24.4" width="1.7" height="2.4" fill={orange} />
      {/* webcam, bottom right */}
      <rect x="17" y="17" width="11.5" height="11.5" rx="3" fill={green} />
      <circle cx="22.75" cy="21.9" r="3.1" fill="#fff" />
      <circle cx="22.75" cy="21.9" r="1.3" fill={green} />
      <path d="M20.6 26.8h4.3M22.75 25v1.8" stroke="#fff" strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}
/** My Hikes: a dashed trail to a pin, white on the magenta of my hikes. */
function MyHikesIcon() {
  return (
    <Icon bg="#a8329b">
      <path d="M6 26c2-4 6-3 8-6s1-6 4-7" strokeDasharray="0.1 3.2" />
      <path d="M22 17s-4.5-3.8-4.5-7.6a4.5 4.5 0 0 1 9 0C26.5 13.2 22 17 22 17z" />
      <circle cx="22" cy="9.6" r="1.3" />
    </Icon>
  )
}
/** Draw a hike: a pencil and the line it leaves, white on the magenta of drawn hikes. */
function DrawIcon() {
  return (
    <Icon bg="#a8329b">
      <path d="M6 25c3-1 4-5 7-5s3 3 6 2" strokeDasharray="0.1 3.2" />
      <path d="M19.5 7.5l5 5L14 23l-6 1 1-6z" />
      <path d="M17 10l5 5" />
    </Icon>
  )
}
function PinIcon() {
  return (
    <Icon bg="#a8329b">
      <path d="M16 26s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z" />
      <circle cx="16" cy="14" r="2.3" />
    </Icon>
  )
}

function HutIcon() {
  const brown = '#9a4e22'
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={brown} />
      {/* snowy peaks behind, the hut in front */}
      <path d="M2 21 10 10l4 5 5-8 11 14z" fill="#fff" opacity="0.35" />
      <path d="M16 11 25 19h-2.5v7h-13v-7H7z" fill="#fff" />
      <rect x="14.2" y="21" width="3.6" height="5" fill={brown} />
    </svg>
  )
}

/** A place's glyph in white on its colour, as on the map */
function GlyphIcon({ color, glyph }: { color: string; glyph: Glyph }) {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={color} />
      <Glyphs color={color} glyph={glyph} transform="translate(4 4)" />
    </svg>
  )
}

function Glyphs({ color, glyph, transform }: { color: string; glyph: Glyph; transform: string }) {
  return (
    <g transform={transform}>
      {glyph.fill.map((d) => <path key={d} d={d} fill="#fff" />)}
      {glyph.cut?.map((d) => <path key={d} d={d} fill={color} />)}
      {glyph.over?.map((d) => <path key={d} d={d} fill="#fff" />)}
    </g>
  )
}

/** Places: a white map pin with a mountain in it, on teal (unlike Services' folder of four) */
function PlacesIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="dock-places" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1fb0ac" />
          <stop offset="1" stopColor="#0b6f7a" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#dock-places)" />
      <path d="M16 4.2c-5.1 0-9 3.9-9 8.9 0 6.4 9 14.7 9 14.7s9-8.3 9-14.7c0-5-3.9-8.9-9-8.9z" fill="#fff" />
      <path d="M10.8 16.6 14.3 11.4l1.9 2.6 1.6-2 3.4 4.6z" fill="#0f8a8e" />
    </svg>
  )
}
