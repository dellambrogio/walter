import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { stackLabel, type DockStack, type Activity } from '../activities/activities'
import { ActivityChoices, ActivityPill } from '../activities/ActivitySwitch'
import { AnimateMapRow, MapViewMenu } from '../map/MapControls'
import { CalendarIcon, ClockIcon, LayersIcon, MapViewIcon, MoreLayersIcon, ShadowIcon, SunIcon } from './icons'
import { dockGroups, dockLayers } from './layerSections'
import { LayerRow } from './LayersDrawer'
import { itemTile } from './tiles'
import { MonthCalendar } from './MonthCalendar'
import { DayLight } from './DayLight'
import type { Unavailable } from './forecastDays'
import { useLightPlay } from './useLightPlay'
import { todayIso } from '../shared/dates'
import { hhmm } from '../../data_providers/sbb/clock'

type Props = {
  activity: Activity // the current one: its icon, its hiking day folder's name, its weather layers
  activities: Activity[] // the built-in ones, then the visitor's own
  onActivity: (activity: Activity) => void
  onEditActivities: () => void // the Activities dialog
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
  unavailable: Unavailable // the layers with no forecast for the hiking day, greyed out
  shadow: boolean // the map lit as at the hour picked
  onShadow: (on: boolean) => void
  onMoreLayers: () => void // opens the Layers drawer
  mapView: Omit<ComponentProps<typeof MapViewMenu>, 'onPicked'> // the map's 3D, north and zoom
}

const longDay = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/**
 * The dock, centred at the bottom: at its left end the activity switch (a pill with its name, set apart by a line), at its right end the map view (3D, animation,
 * north, zoom), between them the hiking day (its calendar) and its time (the hour, for the light and the weather
 * layers' forecast); the layers that matter most, at
 * hand, in two folders, each a popover: Weather (the activity's Weather layers: weather, clouds, fog…) and Layers
 * (Shadow, Trails, Webcams and Viewpoints: dockLayers, and Animate map, under their groups' names, and More layers, to the drawer with all of them).
 * The Panorama is in a route's mini dock and a viewpoint's panel.
 * All the layers are in the Layers drawer on the right and your hikes in the My Hikes one (MapDrawers), About,
 * Data and Settings under the ☰ at the left of the search bar (AppMenu).
 */
export function LayerDock({ activity, activities, onActivity, onEditActivities, weatherDates, fogDates, snowDates, wxDay, onWxDay, lightTime, onLightTime, lightRendered, overlays, onOverlay, unavailable, shadow, onShadow, onMoreLayers, mapView }: Props) {
  const [pop, setPop] = useState<'activity' | 'day' | 'time' | 'weather' | 'layers' | 'view' | null>(null) // the popover open: the activities', the hiking day's, its time's, the Weather or Layers folder's or the map view's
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
  // the Weather folder: the activity's own (its name, its layers), webcams aside (in the Layers folder)
  const weatherFolder = activity.dock.find((s) => s.stack === 'conditions')
  const weatherItems = (weatherFolder?.items ?? []).filter((c) => c !== 'webcams')
  const weatherLabel = weatherFolder ? stackLabel(weatherFolder) : 'Weather'
  const weatherOn = weatherItems.some((c) => overlays.includes(c) && !(c in unavailable))
  // the Layers folder: Shadow (the map's light, not an overlay) and the activity's overlays in it
  const layerItems = dockLayers(activity)
  const layerOn = (c: (typeof layerItems)[number]) => (c === 'shadow' ? shadow : overlays.includes(c))

  return (
    <div className="layer-dock" ref={ref} role="toolbar" aria-label="Activity, hiking day, layers and map view">
      {activities.length > 1 && (
        <div className="dock-stack">
          <DockItem label={`Activity: ${activity.name}`} on dot={false} expanded={pop === 'activity'} onClick={() => setPop(pop === 'activity' ? null : 'activity')}>
            <ActivityPill activity={activity} />
          </DockItem>
          {pop === 'activity' && (
            <Popover title="Activity" untitled>
              <ActivityChoices activities={activities} activity={activity} onActivity={(m) => { onActivity(m); setPop(null) }} onEdit={() => { setPop(null); onEditActivities() }} />
            </Popover>
          )}
        </div>
      )}
      {activities.length > 1 && <span className="dock-divider" aria-hidden="true" />}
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
                    <LayerRow key={c} label={tile.label} on={overlays.includes(c)} onClick={() => onOverlay(c)} unavailable={unavailable[c]}>
                      {tile.icon}
                    </LayerRow>
                  )
                })}
              </div>
            </Popover>
          )}
        </div>
      )}
      <div className="dock-stack">
        <DockItem label="Layers" on={layerItems.some(layerOn)} expanded={pop === 'layers'} onClick={() => setPop(pop === 'layers' ? null : 'layers')}>
          <LayersIcon />
        </DockItem>
        {pop === 'layers' && (
          <Popover title="Layers">
            <div className="dock-layers">
              {dockGroups(activity).map((g) => (
                <section key={g.id} className="dock-group" aria-label={g.label}>
                  <h5>{g.label}</h5>
                  {g.rows.map((c) => {
                    // Shadow: the light of the hour picked under Time (12:00 when none is); off, the plain map
                    const tile = c === 'shadow' ? { label: 'Shadow', icon: <ShadowIcon /> } : itemTile(c)
                    return (
                      <LayerRow key={c} label={tile.label} on={layerOn(c)} onClick={() => (c === 'shadow' ? onShadow(!shadow) : onOverlay(c))}>
                        {tile.icon}
                      </LayerRow>
                    )
                  })}
                </section>
              ))}
              <section className="dock-group" aria-label="Animation">
                <h5>Animation</h5>
                <AnimateMapRow />
              </section>
              <button type="button" className="dock-more" onClick={() => { setPop(null); onMoreLayers() }}>
                <span className="layer-row-icon" aria-hidden="true"><MoreLayersIcon /></span>
                More layers
              </button>
            </div>
          </Popover>
        )}
      </div>
      {/* not on a desktop, where the map buttons have it all (map-controls.css) */}
      <div className="dock-stack dock-map-view">
        <DockItem label="Map view" on dot={false} expanded={pop === 'view'} onClick={() => setPop(pop === 'view' ? null : 'view')}>
          <MapViewIcon />
        </DockItem>
        {pop === 'view' && (
          <Popover title="Map view" untitled>
            <MapViewMenu {...mapView} onPicked={() => setPop(null)} />
          </Popover>
        )}
      </div>
    </div>
  )
}

type ItemProps = { label: string; on: boolean; dot?: boolean; expanded?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }

/** One dock icon: its name shows on hover, a dot below while it is on, faded while off (in its own colours). */
function DockItem({ label, on, dot = true, expanded, disabled, onClick, children }: ItemProps) {
  return (
    <button className={`dock-item${on ? '' : ' off'}`} aria-label={label} aria-expanded={expanded} disabled={disabled} data-tip={label} onClick={onClick}>
      {children}
      <span className={`dock-dot${on && dot ? ' on' : ''}`} aria-hidden="true" />
    </button>
  )
}

/** A popover above its dock icon: a title, then rows of tiles. Untitled (the hiking day's: its calendar says the
 *  month and marks the day; the time's: it shows the hour; the activities' and the map view's: their rows say it), the title only names it for a screen reader. */
function Popover({ title, untitled, children }: { title: string; untitled?: boolean; children: ReactNode }) {
  return (
    <div className="dock-popover" role="dialog" aria-label={title}>
      {!untitled && <h4>{title}</h4>}
      <div className="dock-popover-body">{children}</div>
    </div>
  )
}
