// One of My Hikes in the panel, drawn or looked at: built from the stage panel's parts (its head, facts, stops,
// sections), so the two look alike (route/RoutePanel.tsx).

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { fetchDrawnStops, fetchLineConnections, type Connections, type Stop } from '../../data_providers/sbb/api'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { dayHours, fetchLineWeather, type LineWeather } from '../../data_providers/meteoswiss/api'
import { formatHours } from '../shared/format'
import type { LonLat, TrailRoute } from '../../data_providers/swisstopo/api'
import { ElevationProfile } from '../sections/ElevationProfile'
import { Section } from '../sections/Section'
import { ShareIcon } from '../route/toolbarIcons'
import { DoneButton, StationHint } from '../route/RoutePanel'
import { StopRows } from '../route/StopRows'
import { LoadFailed } from '../trip/TimetableDown'
import { drawnEnds, pickStop } from '../../storage/stopPicks'
import { useStopPicks } from '../shared/useStopPicks'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { WeatherSection } from '../sections/WeatherSection'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { hikeLink } from '../shared/deeplink'
import { isPhone } from '../shared/platform'
import { useHours } from '../sections/useHours'
import { hasShareSheet, openShareSheet, shareLink, type ShareInfo } from '../../sharing/share'
import { FlyoverButton } from '../modes/flyover/FlyoverButton'
import { ModeBar } from '../modes/ModeBar'
import { shareDay } from '../../sharing/shareDay'
import { DayWarning, DayWarningLine } from '../route/DayWarning'
import { useDayCheck, type DaySnow } from '../route/dayCheck'
import { TripSummary } from '../trip/TripSummary'
import { useOpenPlan } from '../trip/openPlan'
import { useNoTransit } from '../trip/useNoTransit'
import { brief } from '../../data_providers/meteoswiss/weather'
import { SheetBody, SheetFoot, SheetHead, SheetSummary } from '../shared/Sheet'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'

export const TOUCH = matchMedia('(hover: none)').matches // no Alt key: a tap on a point opens its menu, with Remove

/** The hike in the panel: unsaved (id null) or one of My Hikes; name null while it's named automatically */
export type Draft = { id: number | null; name: string | null; waypoints: LonLat[] }

type Props = {
  draft: Draft // its name is the one typed, null while it's named automatically
  editing: boolean // drawn on the map; else only looked at (a saved hike, until its pencil is pressed)
  name: string // the name it goes by: the typed one, else the automatic one ('' until there is one)
  route: TrailRoute | null
  routing: boolean
  error: string | null
  dirty: boolean // changed since opened or saved
  saving: boolean
  originName: string | null
  onSettings: () => void
  wxDay: string // highlighted forecast day
  onWxDay?: (day: string) => void // a click on a forecast day makes it the hiking day
  lightTime: number | null // the hour picked in the dock, in minutes: marked in the forecast; null: its day
  daySnow: DaySnow | 'none' | null // the snow on the hiking day, for the day's warning
  onConnections: (data: Connections | null) => void // the stops, for the map
  onTrack: (track: TripTrack | null) => void // the picked connections' line, for the map
  onAddStop: (end: 'start' | 'end', stop: LonLat) => void // while drawing: the hike from its stop, or to it
  onStop: (stop: LonLat, trailEnd: LonLat) => void // a stop's button: the map shows it and its trail end
  onName: (name: string | null) => void // null: back to the automatic name
  onSave: () => void // a new name typed while looking at a saved hike: saved straight away
  onEdit: () => void // a saved hike: drawn on the map
  done: boolean // marked as done
  onDone: (on: boolean) => void // mark it, or take the mark away
  onDelete: () => void
  onClose: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onPreview?: () => void // Fly along it (a saved hike, looked at); no button without it
  dock: boolean // looking at it (not drawing), its actions in the mini dock above the layer dock: Navigation only
}

export function MyHikesPanel(p: Props) {
  const { draft, route, editing } = p
  const saved = draft.id !== null
  const line = useMemo(() => route?.geometry.coordinates.map(([lon, lat]): LonLat => [lon, lat]), [route])
  const { check, snowCm } = useDayCheck({ planKey: route ? linePlanKey(route) : '', wxDay: p.wxDay, line: line ?? null, elevations: route?.profile.elevations ?? null, snow: p.daySnow })
  const openPlan = useOpenPlan()
  const plan = route && openPlan?.key === linePlanKey(route) ? openPlan.plan : null
  const link = hikeLink({ name: draft.name, waypoints: draft.waypoints })
  const [showLink, setShowLink] = useState(0) // how many times in a row the link couldn't be copied for the visitor: shown then
  // Like a stage's: on a phone a bottom sheet, on a wider screen whole or folded to its card, at the height last
  // picked for either; while drawing, always its card on a phone (the map to draw on) and whole on a wider screen
  const [snap, setSnap, unfold] = useSheet(`${draft.id}:${editing}`, editing && !sheetLayout() ? 'full' : 'peek', editing ? undefined : 'stage')
  const inDock = p.dock && !editing
  const onCopyFailed = (failed: boolean) => {
    setShowLink((n) => (failed ? n + 1 : 0))
    if (failed) unfold() // folded, the panel would hide the link
  }
  // The line's forecast: the weather section's, and the small card's on a phone
  const coordinates = route?.geometry.coordinates
  const [lineWx, setLineWx] = useState<{ for: unknown; weather: LineWeather } | null>(null)
  useEffect(() => {
    if (!coordinates) return
    const controller = new AbortController()
    fetchLineWeather(coordinates, controller.signal)
      .then((weather) => setLineWx({ for: coordinates, weather }))
      .catch(() => {}) // optional, like the stages' forecast
    return () => controller.abort()
  }, [coordinates])
  const weather = lineWx && lineWx.for === coordinates ? lineWx.weather : null
  const hoursFile = useHours(weather?.weather.point_key ?? null) // for the shared picture
  const hoursOn = (day: string) => (hoursFile && weather ? dayHours(hoursFile, weather.weather, day, { date: '', hour: 0 }) : [])
  const day = shareDay({ id: 'line', weather: weather && { run: '', dates: weather.dates, stages: { line: weather.weather } }, day: p.wxDay, check, snowCm })
  return (
    <>
      <aside className={`panel my-hikes-panel desk-sheet ${sheetClass(snap)}`} aria-live="polite">
        <SheetHead snap={snap} onSnap={setSnap} snaps={sheetLayout() ? undefined : ['peek', 'full']} onClose={p.onClose} closeLabel={editing ? 'Stop drawing' : 'Close hike'} what="hike"
          summary={<SheetSummary swatch={MY_HIKES_COLOR} title={p.name || (saved ? 'My hike' : 'New hike')}
            line={route && draft.waypoints.length >= 2
              ? `${route.km.toFixed(1)} km · ${formatHours(route.time_h)} · ↑${route.ascent.toLocaleString('de-CH')} m`
              : editing ? (p.error ?? (draft.waypoints.length < 2 ? 'Tap the map to add points' : null)) : null}
            extra={route && draft.waypoints.length >= 2 && <><DayWarningLine check={check} /><TripSummary planKey={linePlanKey(route)} day={p.wxDay} conditions={(day) => {
              const wx = weather?.weather.days[weather.dates.indexOf(day)]
              return [wx && brief(wx)]
            }} /></>} />} />
        <SheetBody>
          <p className="eyebrow">
            <span className="swatch" style={{ background: MY_HIKES_COLOR }} />
            {!saved ? 'New hike' : editing ? 'My Hikes · editing' : 'My Hikes'}
            {p.dirty && saved && editing && <span className="muted">· unsaved changes</span>}
          </p>
          <input
            className="my-hikes-name"
            value={draft.name ?? p.name}
            onChange={(e) => p.onName(e.target.value)}
            onBlur={(e) => {
              if (!e.target.value.trim()) p.onName(null)
              else if (saved && !editing && p.dirty) p.onSave() // looking at it: a new name is saved straight away
            }}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            placeholder="Name"
            title={draft.name === null ? 'Named after where it starts and ends, until you change it' : 'Leave it empty to name it after where it starts and ends'}
            aria-label="Name"
          />
          {showLink > 0 && draft.waypoints.length >= 2 && <LinkField key={showLink} link={link} />}

          {editing && draft.waypoints.length < 2 && (
            <p className="stage-text">
              {TOUCH
                ? 'Tap the map to add points: the line follows the hiking trails between them, and the streets near a point. Drag a point to move it, tap it to remove it (Remove in its menu); drag a dot on the line to add a point there.'
                : 'Click the map to add points: the line follows the hiking trails between them, and the streets near a point. Drag a point to move it, Alt+click or right-click it to remove it; drag a dot on the line to add a point there.'}
            </p>
          )}
          {p.error && <p className="err">{p.error}</p>}

          {route && draft.waypoints.length >= 2 && (
            <>
              <DayWarning check={check} />
              <dl className={`stats${p.routing ? ' stale' : ''}`}>
                <div>
                  <dt>Length</dt>
                  <dd>{route.km.toFixed(1)} km</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{formatHours(route.time_h)}</dd>
                </div>
                <div>
                  <dt>Ascent</dt>
                  <dd>↑{route.ascent.toLocaleString('de-CH')} m</dd>
                </div>
                <div>
                  <dt>Descent</dt>
                  <dd>↓{route.descent.toLocaleString('de-CH')} m</dd>
                </div>
              </dl>
              <p className="muted my-hikes-note">
                {!!route.street_km && `${route.street_km.toFixed(1)} km of it on streets. `}Time: DIN 33466 (4 km/h, 300 m/h up, 500 m/h down), without breaks.
              </p>
              <DayPlan route={route} name={p.name} originName={p.originName} wxDay={p.wxDay} onWxDay={p.onWxDay} lightTime={p.lightTime} weather={weather} onConnections={p.onConnections} onTrack={p.onTrack} onStop={p.onStop} onAddStop={editing && !p.routing ? p.onAddStop : undefined} onSettings={p.onSettings}>
                {route.profile.elevations.length > 1 && (
                  <Section title="Elevation">
                    <ElevationProfile stepM={route.profile.step_m} elevations={route.profile.elevations} color={MY_HIKES_COLOR} line={line} onPoint={p.onProfilePoint} />
                  </Section>
                )}
              </DayPlan>
            </>
          )}
        </SheetBody>
        <SheetFoot snap={snap} onSnap={setSnap} what="hike" />
      </aside>
      {inDock && (
        <ModeBar mode="navigation" label="Hike actions">
          {/* in a stage's order (RoutePanel): Done second, then Flyover, Share and the last one under them */}
          <IconButton label="Edit: move, add or remove its points on the map" text="Edit" onClick={p.onEdit} icon={<EditIcon />} />
          {saved && <DoneButton on={p.done} onChange={p.onDone} />}
          <IconButton text="GPX" label={isPhone() ? 'Export GPX: send it to the swisstopo app (or another)' : 'Export GPX'} onClick={() => route && exportGpx(p.name, route)} disabled={!route || draft.waypoints.length < 2} icon={<ExportIcon />} />
          {p.onPreview && <FlyoverButton onFlyover={p.onPreview} />}
          <ShareButton
            link={link}
            title={p.name}
            info={route ? { title: p.name || 'A hike', km: route.km, time_h: route.time_h, ascent: route.ascent, descent: route.descent, day, plan, planKey: linePlanKey(route), at: line?.[line.length >> 1], elevations: route.profile.elevations, hoursOn, hikingDay: check?.day ?? p.wxDay } : undefined}
            disabled={draft.waypoints.length < 2}
            onCopyFailed={onCopyFailed}
          />
          {saved && <IconButton label="Delete" text="Delete" className="danger" onClick={p.onDelete} disabled={p.saving} icon={<DeleteIcon />} />}
        </ModeBar>
      )}
    </>
  )
}

/** The hike's link, selected, to copy by hand. The panel goes to its top: the browser's own scroll to the focus would
 *  leave the field under the panel's head. */
function LinkField({ link }: { link: string }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    for (const box of ['.sheet-body', '.panel']) ref.current?.closest(box)?.scrollTo(0, 0) // a phone scrolls the whole panel
    ref.current?.focus({ preventScroll: true })
  }, [])
  return <input ref={ref} className="my-hikes-link" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Link to this hike" />
}

/**
 * Shares the hike as a link: its points (and its name, when it was given one) are in the link itself, so it
 * opens in anyone's Walter without being stored anywhere. The phone's share sheet where there is one, else the
 * link is copied.
 */
function ShareButton({ link, title, info, disabled, onCopyFailed }: { link: string; title: string; info?: ShareInfo; disabled: boolean; onCopyFailed: (failed: boolean) => void }) {
  const [note, setNote] = useState<'copied' | 'failed' | null>(null)
  useEffect(() => {
    if (!note) return
    const timer = window.setTimeout(() => setNote(null), 2000)
    return () => window.clearTimeout(timer)
  }, [note])
  const copied = note === 'copied'
  const share = async () => {
    const done = await shareLink(title || 'A hike', link, info)
    onCopyFailed(done === 'failed') // the panel then shows the link to copy by hand
    setNote(done === 'copied' || done === 'failed' ? done : null)
  }
  return (
    <IconButton text={copied ? 'Copied' : note ? 'Copy failed' : 'Share'} label={copied ? 'Link copied' : note ? 'Copy failed: the link is in the details, to copy by hand' : hasShareSheet() ? 'Share: a link that opens this hike in Walter' : 'Copy a link that opens this hike in Walter'} onClick={share} disabled={disabled} icon={copied ? <CopiedIcon /> : <ShareIcon />} />
  )
}

type IconButtonProps = { label: string; text?: string; // beside the icon in the mini dock, when there's room
  icon: React.ReactNode; onClick: () => void; disabled?: boolean; className?: string }

/** A button that's only an icon (but for the mini dock's text): its label is the tooltip and what screen readers say */
export function IconButton({ label, text, icon, onClick, disabled, className }: IconButtonProps) {
  return (
    <button className={`icon-button${className ? ` ${className}` : ''}`} onClick={onClick} disabled={disabled} title={label} aria-label={label}>
      {icon}
      {text && <span className="bar-label">{text}</span>}
    </button>
  )
}

function Glyph({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}
export const UndoIcon = () => (
  <Glyph>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Glyph>
)
export const RedoIcon = () => (
  <Glyph>
    <path d="M15 14l5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </Glyph>
)
export const LoopIcon = () => (
  <Glyph>
    <path d="M20 12a8 8 0 1 1-2.3-5.6" />
    <path d="M18 2.5v4.2h-4.2" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" />
  </Glyph>
)
export const ReverseIcon = () => (
  <Glyph>
    <path d="M7 4L3 8l4 4" />
    <path d="M3 8h18" />
    <path d="M17 12l4 4-4 4" />
    <path d="M21 16H3" />
  </Glyph>
)
export const ClearIcon = () => (
  <Glyph>
    <path d="M20 20H9L4.5 15.5a2 2 0 0 1 0-2.8L13 4.2a2 2 0 0 1 2.8 0l4 4a2 2 0 0 1 0 2.8L11 20" />
    <path d="M9 9.5l6.5 6.5" />
  </Glyph>
)
const ExportIcon = () => (
  <Glyph>
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M4 17v3h16v-3" />
  </Glyph>
)
const CopiedIcon = () => (
  <Glyph>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Glyph>
)
const DeleteIcon = () => (
  <Glyph>
    <path d="M4 7h16" />
    <path d="M10 11v6M14 11v6" />
    <path d="M6 7l1 13h10l1-13" />
    <path d="M9 7V4h6v3" />
  </Glyph>
)
const EditIcon = () => (
  <Glyph>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
    <path d="M13.5 6.5l4 4" />
  </Glyph>
)
export const DoneIcon = () => (
  <Glyph>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Glyph>
)
export const CancelIcon = () => (
  <Glyph>
    <path d="M6 6l12 12M18 6L6 18" />
  </Glyph>
)
export const SaveIcon = () => (
  <Glyph>
    <path d="M5 4h11l3 3v13H5z" />
    <path d="M8 4v5h7V4" />
    <path d="M8 20v-6h8v6" />
  </Glyph>
)

type DayPlanProps = {
  route: TrailRoute
  name: string // the hike's, for the calendar
  originName: string | null
  onSettings: () => void
  wxDay: string
  onWxDay?: (day: string) => void
  lightTime: number | null
  weather: LineWeather | null // the line's forecast (MyHikesPanel's, for its small card too)
  onConnections: (data: Connections | null) => void
  onTrack: (track: TripTrack | null) => void
  onStop: Props['onStop']
  onAddStop?: Props['onAddStop'] // only while drawing, the line there
  children: ReactNode // the profile, between the stops and the weather
}

/**
 * Like the stage panel: the stops nearest the start and end, the weather and the Plan Overview. Follows the
 * line as it's drawn, saved or not: moving the start or end looks for new stops and connections.
 */
/** The day plan's key: picked connections belong to the hike's start, end and hiking time */
const linePlanKey = (route: TrailRoute) => {
  const line = route.geometry.coordinates
  const [startLon, startLat] = line[0]
  const [endLon, endLat] = line[line.length - 1]
  return `line:${startLon},${startLat}/${endLon},${endLat}/${route.time_h}`
}

function DayPlan({ route, name, originName, wxDay, onWxDay, lightTime, weather, onConnections, onTrack, onStop, onAddStop, onSettings, children }: DayPlanProps) {
  const noTransit = useNoTransit()
  const [stops, setStops] = useState<(Pick<Connections, 'start_stop' | 'end_stop'> & { for: string }) | null>(null)
  const line = route.geometry.coordinates
  useEffect(() => () => onConnections(null), [onConnections]) // the stops leave the map with the panel

  // Picked connections belong to this start, end and hiking time
  const [startLon, startLat] = line[0]
  const [endLon, endLat] = line[line.length - 1]
  const timeH = route.time_h
  const planKey = linePlanKey(route)
  const keys = drawnEnds([startLon, startLat], [endLon, endLat])
  const { start: startPick, end: endPick } = useStopPicks(keys)
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) =>
      fetchLineConnections([startLon, startLat], [endLon, endLat], timeH, date, pauseMin, backAfter, signal, { drawn: true, picks: { start: startPick, end: endPick } }),
    [startLon, startLat, endLon, endLat, timeH, startPick, endPick],
  )
  const changed = useCallback(
    (data: Connections | null) => {
      // Stops don't change with the day: keep the last ones while another day is asked
      if (!data) return
      setStops({ ...data, for: planKey })
      onConnections(data)
    },
    [onConnections, planKey],
  )
  // Without a start station there are no connections to ask for, but the stops are there all the same
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0) // Try again asks once more
  useEffect(() => {
    if (originName) return
    const controller = new AbortController()
    fetchDrawnStops([startLon, startLat], [endLon, endLat], { start: startPick, end: endPick }, controller.signal)
      .then((found) => {
        setFailed(false)
        setStops({ ...found, for: planKey })
      })
      .catch((e: Error) => e.name !== 'AbortError' && setFailed(true))
    return () => controller.abort()
  }, [originName, startLon, startLat, endLon, endLat, startPick, endPick, planKey, attempt])
  // A stop away from the hike's end can be made its start or end; not one a lift goes from, which isn't walked to, nor
  // the last line's while this one's are looked for
  const addStop = (end: 'start' | 'end', stop?: Stop | null) =>
    onAddStop && stops?.for === planKey && stop && !stop.lift && stop.walk_min > 0 && stop.lon != null && stop.lat != null && (
      <button type="button" className="stop-add" onClick={() => onAddStop(end, [stop.lon!, stop.lat!])}
        title="Adds the walk along the trails and streets to the hike's length, time and profile">
        {end === 'start' ? 'Start from' : 'End at'} {stop.name}
      </button>
    )
  return (
    <>
      {!originName && failed ? (
        <LoadFailed
          text="Could not load the stops."
          onRetry={() => {
            setFailed(false)
            setAttempt((n) => n + 1)
          }}
        />
      ) : (
        <StopRows
          ends={[
            { label: 'Start', stop: stops ? stops.start_stop : undefined, trail: [startLon, startLat], picked: startPick, onPick: (id) => pickStop([keys.start], id), action: addStop('start', stops?.start_stop) },
            { label: 'End', stop: stops ? stops.end_stop : undefined, trail: [endLon, endLat], picked: endPick, onPick: (id) => pickStop([keys.end], id), action: addStop('end', stops?.end_stop) },
          ]}
          what="hike"
          onStop={onStop}
        />
      )}
      {children}
      {weather && <WeatherSection weather={weather.weather} dates={weather.dates} highlight={wxDay} onDay={onWxDay} time={lightTime} />}
      {!originName && !noTransit && <StationHint onSettings={onSettings} />}
      {(originName || noTransit) && (
        <TripPlanner
          planKey={planKey}
          stopsKey={`${startPick ?? ''}~${endPick ?? ''}`}
          hike={{ from_name: stops?.start_stop?.name ?? 'start', to_name: stops?.end_stop?.name ?? 'end', km: Number(route.km.toFixed(1)), ascent: route.ascent, descent: route.descent, time_h: route.time_h, name }}
          color={MY_HIKES_COLOR}
          fetchConnections={connections}
          date={wxDay}
          originName={originName}
          onConnections={changed}
          onTrack={onTrack}
          weather={weather?.weather}
        />
      )}
    </>
  )
}

/**
 * Save the line as a GPX track, with elevations. On a phone the file goes to the share sheet, where the swisstopo
 * app (or another) opens it; where the browser can't share a GPX file (Chrome on Android allows only some types) it
 * is downloaded, to open from the downloads.
 */
async function exportGpx(name: string, route: TrailRoute) {
  const title = name.trim() || 'My hike'
  const escape = (s: string) => s.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`)
  const points = route.geometry.coordinates
    .map(([lon, lat, ele]) => `      <trkpt lat="${lat}" lon="${lon}"><ele>${ele.toFixed(1)}</ele></trkpt>`)
    .join('\n')
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Walter" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${escape(title)}</name></metadata>
  <trk>
    <name>${escape(title)}</name>
    <trkseg>
${points}
    </trkseg>
  </trk>
</gpx>
`
  const fileName = `${title.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'my-hike'}.gpx`
  const blob = new Blob([gpx], { type: 'application/gpx+xml' })
  if (await openShareSheet({ files: [new File([blob], fileName, { type: blob.type })], title })) return
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
