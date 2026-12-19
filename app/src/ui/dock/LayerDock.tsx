import { useEffect, useRef, useState, type ReactNode } from 'react'
import { stackLabel, type DockStack, type Preset } from '../presets/presets'
import { CalendarIcon, EyeIcon, MyHikesIcon, PanoramaIcon } from './icons'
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
  myHikesOn: boolean // the My Hikes list open, or a hike of it (drawn or looked at)
  onMyHikes?: () => void // opens or closes the My Hikes list; no tool without it
  looking: boolean // Look at is in use
  onLookAt?: () => void // starts or leaves Look at; no tool without it
  lookAtOff?: boolean // Look at there but not usable in this mode (Edit, Preview)
  panoramaOpen?: boolean // the Panorama is open
  onPanorama?: () => void // opens or closes the Panorama; no tool without it
  panoramaOff?: boolean // the Panorama there but not usable in this mode (Edit, Preview)
}

const longDay = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/**
 * The dock, centred at the bottom: the hiking day (its calendar and the day's light), then the tools: My Hikes (the
 * list of your hikes, New hike), Look at and Panorama, each in a preset that has it. The layers are in the Layers
 * drawer on the right (MapDrawers), the presets in the switch bottom left, Settings and About top right (AppMenu).
 */
export function LayerDock({ preset, weatherDates, fogDates, snowDates, wxDay, onWxDay, lightTime, onLightTime, lightRendered, myHikesOn, onMyHikes, looking, onLookAt, lookAtOff, panoramaOpen, onPanorama, panoramaOff }: Props) {
  const [open, setOpen] = useState(false) // the hiking day's popover
  // Play the hiking day's light: here, not in its popover, so it goes on once Play has closed it
  const lightPlay = useLightPlay({ day: wxDay || todayIso(), value: lightTime, onChange: onLightTime, rendered: lightRendered })
  const playLight = { ...lightPlay, start: () => { lightPlay.start(); setOpen(false) } }
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(false)
    // Capture phase, so Escape closes the popover and not the whole stage panel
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

  const dayFolder: DockStack = preset.dock.find((s) => s.stack === 'day') ?? { stack: 'day', items: [] }
  const dayLabel = stackLabel(dayFolder)
  const at = lightTime === null ? '' : `, ${hhmm(lightTime)}`
  const dayName = wxDay ? `${dayLabel}: ${longDay(wxDay)}${at}` : lightTime === null ? 'Choose the hiking day' : `Choose the hiking day (light at ${hhmm(lightTime)})`
  const tools = !!(onMyHikes || onLookAt || onPanorama)

  return (
    <div className="layer-dock" ref={ref} role="toolbar" aria-label="Hiking day and tools">
      <div className="dock-stack">
        <DockItem label={dayName} on={!!wxDay} expanded={open} onClick={() => setOpen(!open)}>
          <CalendarIcon day={wxDay} time={lightTime} />
        </DockItem>
        {open && (
          <Popover title={wxDay ? `${dayLabel} · ${longDay(wxDay)}` : dayLabel} untitled>
            <div className="day-pick">
              <MonthCalendar value={wxDay} marked={weatherDates ?? []} fog={fogDates} snow={snowDates} onChange={(d) => { onWxDay(d); setOpen(false) }} />
              <DayLight day={wxDay || todayIso()} value={lightTime} onChange={onLightTime} play={playLight} />
            </div>
          </Popover>
        )}
      </div>
      {tools && <span className="dock-separator" aria-hidden="true" />}
      {/* The tools: a dot under one in use, a click leaves them; greyed out where they can't be used */}
      {onMyHikes && (
        <DockItem label="My Hikes" on dot={myHikesOn} pressed={myHikesOn} onClick={() => { setOpen(false); onMyHikes() }}>
          <MyHikesIcon />
        </DockItem>
      )}
      {onLookAt && (
        <DockItem label={looking ? 'Stop looking' : 'Look at'} on dot={looking} pressed={looking} disabled={lookAtOff} onClick={() => { setOpen(false); onLookAt() }}>
          <EyeIcon />
        </DockItem>
      )}
      {onPanorama && (
        <DockItem label={panoramaOpen ? 'Close panorama' : 'Panorama'} on dot={!!panoramaOpen} pressed={!!panoramaOpen} disabled={panoramaOff} onClick={() => { setOpen(false); onPanorama() }}>
          <PanoramaIcon />
        </DockItem>
      )}
      <ActivityIndicator />
    </div>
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
