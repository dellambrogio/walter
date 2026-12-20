import { useEffect, useRef, useState, type ReactNode } from 'react'
import { stackLabel, type DockStack, type Activity } from '../activities/activities'
import { CalendarIcon, ClockIcon, MyHikesIcon, ShadowIcon, SunIcon, WebcamIcon } from './icons'
import { LayerRow } from './LayersDrawer'
import { itemTile } from './tiles'
import { MonthCalendar } from './MonthCalendar'
import { DayLight } from './DayLight'
import { useLightPlay } from './useLightPlay'
import { todayIso } from '../shared/dates'
import { hhmm } from '../../data_providers/sbb/clock'

type Props = {
  activity: Activity // its hiking day folder's name
  weatherDates: string[] | null // forecast days, null while loading
  fogDates?: string[] // the fog forecast's days, in an activity with Fog
  snowDates?: string[] // the snow model's days, in an activity with Snow depth
  wxDay: string // the day the weather layer shows
  onWxDay: (day: string) => void
  lightTime: number | null // the time of day the map's light shows (minutes since midnight, a whole hour), null: plain daylight
  onLightTime: (minutes: number | null) => void
  lightRendered?: () => Promise<void> // resolves once the map has drawn the light's hour just picked (Play waits for it)
  overlays: string[] // the overlays on
  onOverlay: (id: string) => void // switches one on or off
  shadow: boolean // the map lit as at the hour picked
  onShadow: (on: boolean) => void
  myHikesOn: boolean // the My Hikes list open, or a hike of it (drawn or looked at)
  myHikesShown: boolean // My Hikes on the map (the Layers drawer's switch): faded without
  onMyHikes?: () => void // opens or closes the My Hikes list; no tool without it
}

const longDay = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/**
 * The dock, centred at the bottom: the hiking day (its calendar) and its time (the hour, for the light and the weather
 * layers' forecast); the layers that matter most, at
 * hand: the Weather folder (the activity's Weather layers: weather, clouds, fog…, in a popover), Webcams and Shadow;
 * then the tool My Hikes (the list of your hikes, New hike), in an activity that has it. The Panorama is in Preview's bar
 * and a viewpoint's panel.
 * All the layers are in the Layers drawer on the right (MapDrawers), the activities in the switch bottom left, Settings
 * and About under the ☰ at the left of the search bar (AppMenu).
 */
export function LayerDock({ activity, weatherDates, fogDates, snowDates, wxDay, onWxDay, lightTime, onLightTime, lightRendered, overlays, onOverlay, shadow, onShadow, myHikesOn, myHikesShown, onMyHikes }: Props) {
  const [pop, setPop] = useState<'day' | 'time' | 'weather' | null>(null) // the popover open: the hiking day's, its time's or the Weather folder's
  const open = pop === 'day'
  const setOpen = (on: boolean) => setPop(on ? 'day' : null)
  // Play the hiking day's light: here, not in its popover, so it goes on once Play has closed it
  const lightPlay = useLightPlay({ day: wxDay || todayIso(), value: lightTime, onChange: onLightTime, rendered: lightRendered })
  const playLight = { ...lightPlay, start: () => { lightPlay.start(); setPop(null) } }
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!pop) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setPop(null)
    // Capture phase, so Escape closes the popover and not the whole stage panel
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setPop(null)
      e.stopImmediatePropagation()
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [pop])

  const dayFolder: DockStack = activity.dock.find((s) => s.stack === 'day') ?? { stack: 'day', items: [] }
  const dayLabel = stackLabel(dayFolder)
  const dayName = wxDay ? `${dayLabel}: ${longDay(wxDay)}` : 'Choose the hiking day'
  const timeName = lightTime === null ? 'Time: choose an hour' : `Time: ${hhmm(lightTime)}`
  // the Weather folder: the activity's own (its name, its layers), webcams aside (an icon of their own)
  const weatherFolder = activity.dock.find((s) => s.stack === 'conditions')
  const weatherItems = (weatherFolder?.items ?? []).filter((c) => c !== 'webcams')
  const weatherLabel = weatherFolder ? stackLabel(weatherFolder) : 'Weather'
  const weatherOn = weatherItems.some((c) => overlays.includes(c))
  const webcams = activity.dock.some((s) => s.items.includes('webcams'))
  const webcamsOn = overlays.includes('webcams')

  return (
    <div className="layer-dock" ref={ref} role="toolbar" aria-label="Hiking day, layers and tools">
      <div className="dock-stack">
        <DockItem label={dayName} on={!!wxDay} expanded={open} onClick={() => setOpen(!open)}>
          <CalendarIcon day={wxDay} />
        </DockItem>
        {open && (
          <Popover title={wxDay ? `${dayLabel} · ${longDay(wxDay)}` : dayLabel} untitled>
            <div className="day-pick">
              <MonthCalendar value={wxDay} marked={weatherDates ?? []} fog={fogDates} snow={snowDates} onChange={(d) => { onWxDay(d); setOpen(false) }} />
            </div>
          </Popover>
        )}
      </div>
      {/* The hiking day's time: the hour for the map's light (with Shadow) and the weather layers' forecast; Play */}
      <div className="dock-stack">
        {/* While Play runs (its popover closed): the hour shown over the clock, and a tap pauses (Harrower 2003: the
            time and the controls in sight, cartography skill, animations.md) */}
        <DockItem
          label={lightPlay.playing ? `Pause: ${lightTime === null ? 'the day' : hhmm(lightTime)}` : timeName}
          on={lightTime !== null || lightPlay.playing}
          expanded={pop === 'time'}
          onClick={() => (lightPlay.playing ? lightPlay.stop() : setPop(pop === 'time' ? null : 'time'))}
        >
          <ClockIcon time={lightTime} />
          {lightPlay.playing && lightTime !== null && <span className="dock-hour" aria-hidden="true">{hhmm(lightTime)} ❚❚</span>}
        </DockItem>
        {pop === 'time' && (
          <Popover title={timeName} untitled>
            <div className="day-time">
              <DayLight day={wxDay || todayIso()} value={lightTime} onChange={onLightTime} play={playLight} />
            </div>
          </Popover>
        )}
      </div>
      {weatherItems.length > 0 && (
        <div className="dock-stack">
          <DockItem label={weatherLabel} on={weatherOn} expanded={pop === 'weather'} onClick={() => setPop(pop === 'weather' ? null : 'weather')}>
            <SunIcon />
          </DockItem>
          {pop === 'weather' && (
            <Popover title={weatherLabel}>
              <div className="dock-layers">
                {weatherItems.map((c) => {
                  const tile = itemTile(c)
                  return (
                    <LayerRow key={c} label={tile.label} on={overlays.includes(c)} onClick={() => onOverlay(c)}>
                      {tile.icon}
                    </LayerRow>
                  )
                })}
              </div>
            </Popover>
          )}
        </div>
      )}
      {webcams && (
        <DockItem label="Webcams" on={webcamsOn} pressed={webcamsOn} onClick={() => { setPop(null); onOverlay('webcams') }}>
          <WebcamIcon />
        </DockItem>
      )}
      {/* Shadow: the light of the hour picked under Time (12:00 when none is); off, the plain map */}
      <DockItem label="Shadow" on={shadow} pressed={shadow} onClick={() => { setPop(null); onShadow(!shadow) }}>
        <ShadowIcon />
      </DockItem>
      {/* My Hikes: a dot under it while in use, a click leaves it; faded while the hikes are hidden on the map */}
      {onMyHikes && (
        <DockItem label="My Hikes" on={myHikesShown} inUse={myHikesOn} pressed={myHikesOn} onClick={() => { setPop(null); onMyHikes() }}>
          <MyHikesIcon />
        </DockItem>
      )}
    </div>
  )
}

type ItemProps = { label: string; on: boolean; dot?: boolean; inUse?: boolean; pressed?: boolean; expanded?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }

/** One dock icon: its name shows on hover, a dot below while it is on (a tool: while in use), faded while off (in its own colours). */
function DockItem({ label, on, dot = true, inUse, pressed, expanded, disabled, onClick, children }: ItemProps) {
  return (
    <button className={`dock-item${on ? '' : ' off'}`} aria-label={label} aria-pressed={pressed} aria-expanded={expanded} disabled={disabled} data-tip={label} onClick={onClick}>
      {children}
      <span className={`dock-dot${(inUse ?? (on && dot)) ? ' on' : ''}`} aria-hidden="true" />
    </button>
  )
}

/** A popover above its dock icon: a title, then rows of tiles. Untitled (the hiking day's: its calendar says the
 *  month and marks the day; the time's: it shows the hour), the title only names it for a screen reader. */
function Popover({ title, untitled, children }: { title: string; untitled?: boolean; children: ReactNode }) {
  return (
    <div className="dock-popover" role="dialog" aria-label={title}>
      {!untitled && <h4>{title}</h4>}
      <div className="dock-popover-body">{children}</div>
    </div>
  )
}
