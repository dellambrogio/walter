import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchLineConnections, type Connections, type Stop } from '../../data_providers/sbb/api'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { fetchLineWeather, type LineWeather } from '../../data_providers/meteoswiss/api'
import { formatHours } from '../shared/format'
import type { LonLat, TrailRoute } from '../../data_providers/swisstopo/api'
import type { MyHikeCollection } from '../../storage/myHikes'
import { ElevationProfile } from '../sections/ElevationProfile'
import { StationHint } from '../route/RoutePanel'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { WeatherSection } from '../sections/WeatherSection'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { hikeLink } from '../shared/deeplink'

const TOUCH = matchMedia('(hover: none)').matches // no Alt key: a tap on a point removes it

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
  myHikes: MyHikeCollection | null
  originName: string | null
  onSettings: () => void
  wxDay: string // highlighted forecast day
  onConnections: (data: Connections | null) => void // the stops, for the map
  onTrack: (track: TripTrack | null) => void // the picked connections' line, for the map
  onName: (name: string | null) => void // null: back to the automatic name
  onUndo: () => void
  onReverse: () => void
  onClear: () => void
  onSave: () => void // a new hike: saved, then looked at
  onEdit: () => void // a saved hike: drawn on the map
  onDone: () => void // its changes saved, back to looking at it
  onCancel: () => void // its changes dropped, back to looking at it
  onDelete: () => void
  onOpen: (id: number) => void
  onNew: () => void
  onClose: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
}

export function MyHikesPanel(p: Props) {
  const { draft, route, editing } = p
  const saved = draft.id !== null
  const line = useMemo(() => route?.geometry.coordinates.map(([lon, lat]): LonLat => [lon, lat]), [route])
  const others = p.myHikes?.features.filter((f) => f.properties.id !== draft.id) ?? []
  const link = hikeLink({ name: draft.name, waypoints: draft.waypoints })
  const [showLink, setShowLink] = useState(false) // when the link can't be copied for the visitor
  // Phone: the bottom sheet folds down to a peek (name and buttons) to leave the map for drawing; drawing
  // starts folded, looking at a hike full
  const [peek, setPeek] = useState(editing)
  const sheetKey = `${draft.id}:${editing}`
  const [peekFor, setPeekFor] = useState(sheetKey)
  if (sheetKey !== peekFor) {
    setPeekFor(sheetKey)
    setPeek(editing)
  }
  const valid = draft.waypoints.length >= 2 && !!p.name
  const dragY = useRef<number | null>(null)
  return (
    <aside className={`panel my-hikes-panel${peek ? ' peek' : ''}`} aria-live="polite">
      <button
        className="sheet-handle"
        aria-label={peek ? 'Show details' : 'Show more map'}
        aria-expanded={!peek}
        onPointerDown={(e) => (dragY.current = e.clientY)}
        onClick={(e) => {
          // a swipe sets the state by its direction, a tap toggles it
          const dy = dragY.current === null ? 0 : e.clientY - dragY.current
          dragY.current = null
          const next = dy > 20 ? true : dy < -20 ? false : !peek
          if (next) e.currentTarget.parentElement?.scrollTo({ top: 0 })
          setPeek(next)
        }}
      />
      <button className="close" onClick={p.onClose} aria-label={editing ? 'Stop drawing' : 'Close hike'}>
        ×
      </button>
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
      <div className="actions my-hikes-tools">
        {editing ? (
          <span>
            <IconButton label="Undo" onClick={p.onUndo} disabled={!draft.waypoints.length} icon={<UndoIcon />} />
            <IconButton label="Reverse" onClick={p.onReverse} disabled={draft.waypoints.length < 2} icon={<ReverseIcon />} />
            <IconButton label="Clear all points" onClick={p.onClear} disabled={!draft.waypoints.length} icon={<ClearIcon />} />
          </span>
        ) : (
          <span>
            <IconButton label="Edit: move, add or remove its points on the map" onClick={p.onEdit} icon={<EditIcon />} />
          </span>
        )}
        <span>
          <IconButton label="Export GPX" onClick={() => route && downloadGpx(p.name, route)} disabled={!route || draft.waypoints.length < 2} icon={<ExportIcon />} />
          <ShareButton link={link} title={p.name} disabled={draft.waypoints.length < 2} onCopyFailed={setShowLink} />
        </span>
        <span>
          {saved && !editing && <IconButton label="Delete" className="danger" onClick={p.onDelete} disabled={p.saving} icon={<DeleteIcon />} />}
          {saved && editing && <IconButton label="Cancel: back to it as saved" onClick={p.onCancel} disabled={p.saving} icon={<CancelIcon />} />}
          {saved && editing && (
            <IconButton
              label={!p.name ? 'Give it a name first' : p.saving ? 'Saving…' : p.dirty ? 'Done: save the changes' : 'Done'}
              className="primary"
              onClick={p.onDone}
              disabled={p.saving || (p.dirty && !valid)}
              icon={<DoneIcon />}
            />
          )}
          {!saved && (
            <IconButton
              label={!p.name ? 'Give it a name first' : p.saving ? 'Saving…' : 'Save to My Hikes'}
              className="primary"
              onClick={p.onSave}
              disabled={p.saving || !valid}
              icon={<SaveIcon />}
            />
          )}
        </span>
      </div>
      {showLink && draft.waypoints.length >= 2 && (
        <input className="my-hikes-link" readOnly value={link} autoFocus onFocus={(e) => e.target.select()} aria-label="Link to this hike" />
      )}

      {editing && draft.waypoints.length < 2 && (
        <p className="muted my-hikes-hint">
          {TOUCH
            ? 'Tap the map to add points: the line follows the hiking trails between them. Drag a point to move it, tap it to remove it.'
            : 'Click the map to add points: the line follows the hiking trails between them. Drag a point to move it, Alt+click it to remove it.'}
        </p>
      )}
      {p.error && <p className="err">{p.error}</p>}

      {route && draft.waypoints.length >= 2 && (
        <>
          <dl className={`stats${p.routing ? ' stale' : ''}`}>
            <div>
              <dt>Distance</dt>
              <dd>{route.km.toFixed(1)} km</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{formatHours(route.time_h)}</dd>
            </div>
            <div>
              <dt>Points</dt>
              <dd>{draft.waypoints.length}</dd>
            </div>
            <div>
              <dt>Ascent</dt>
              <dd>{route.ascent.toLocaleString('de-CH')} m</dd>
            </div>
            <div>
              <dt>Descent</dt>
              <dd>{route.descent.toLocaleString('de-CH')} m</dd>
            </div>
          </dl>
          {route.profile.elevations.length > 1 && (
            <>
              <h3>Elevation</h3>
              <ElevationProfile stepM={route.profile.step_m} elevations={route.profile.elevations} color={MY_HIKES_COLOR} line={line} onPoint={p.onProfilePoint} />
            </>
          )}
          <p className="muted my-hikes-note">Time: DIN 33466 (4 km/h, 300 m/h up, 500 m/h down), without breaks.</p>
        </>
      )}


      {route && draft.waypoints.length >= 2 && (
        <DayPlan route={route} originName={p.originName} wxDay={p.wxDay} onConnections={p.onConnections} onTrack={p.onTrack} onSettings={p.onSettings} />
      )}

      <h3 className="my-hikes-list-head">
        My Hikes
        {draft.id !== null && (
          <button className="reset" onClick={p.onNew}>
            New
          </button>
        )}
      </h3>
      {!p.myHikes && <p className="muted">Loading…</p>}
      {p.myHikes && !others.length && <p className="muted">{draft.id === null ? 'None saved yet.' : 'No others.'}</p>}
      <ul className="my-hikes-list">
        {others.map(({ properties: h }) => (
          <li key={h.id}>
            <button onClick={() => p.onOpen(h.id)}>
              <span>{h.name}</span>
              <span className="muted">
                {h.km.toFixed(1)} km · {formatHours(h.time_h)} · ↑{h.ascent} m
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}

/**
 * Shares the hike as a link: its points (and its name, when it was given one) are in the link itself, so it
 * opens in anyone's Walter without being stored anywhere. The phone's share sheet where there is one, else the
 * link is copied.
 */
function ShareButton({ link, title, disabled, onCopyFailed }: { link: string; title: string; disabled: boolean; onCopyFailed: (failed: boolean) => void }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])
  const share = async () => {
    if (navigator.share && matchMedia('(hover: none)').matches) {
      try {
        return await navigator.share({ title: title || 'A hike', url: link })
      } catch (e) {
        if ((e as Error).name === 'AbortError') return // closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(link)
      onCopyFailed(false)
      setCopied(true)
    } catch {
      onCopyFailed(true) // the panel shows the link to copy by hand
    }
  }
  return (
    <IconButton label={copied ? 'Link copied' : 'Share: a link that opens this hike in Walter'} onClick={share} disabled={disabled} icon={copied ? <CopiedIcon /> : <ShareIcon />} />
  )
}

type IconButtonProps = { label: string; icon: React.ReactNode; onClick: () => void; disabled?: boolean; className?: string }

/** A button that's only an icon: its label is the tooltip and what screen readers say */
function IconButton({ label, icon, onClick, disabled, className }: IconButtonProps) {
  return (
    <button className={`icon-button${className ? ` ${className}` : ''}`} onClick={onClick} disabled={disabled} title={label} aria-label={label}>
      {icon}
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
const UndoIcon = () => (
  <Glyph>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Glyph>
)
const ReverseIcon = () => (
  <Glyph>
    <path d="M7 4L3 8l4 4" />
    <path d="M3 8h18" />
    <path d="M17 12l4 4-4 4" />
    <path d="M21 16H3" />
  </Glyph>
)
const ClearIcon = () => (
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
const ShareIcon = () => (
  <Glyph>
    <circle cx="18" cy="5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="19" r="2.5" />
    <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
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
const DoneIcon = () => (
  <Glyph>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Glyph>
)
const CancelIcon = () => (
  <Glyph>
    <path d="M6 6l12 12M18 6L6 18" />
  </Glyph>
)
const SaveIcon = () => (
  <Glyph>
    <path d="M5 4h11l3 3v13H5z" />
    <path d="M8 4v5h7V4" />
    <path d="M8 20v-6h8v6" />
  </Glyph>
)

type DayPlanProps = {
  route: TrailRoute
  originName: string | null
  onSettings: () => void
  wxDay: string
  onConnections: (data: Connections | null) => void
  onTrack: (track: TripTrack | null) => void
}

/**
 * Like the stage panel: the stops nearest the start and end, the weather and the Plan Overview. Follows the
 * line as it's drawn, saved or not: moving the start or end looks for new stops and connections.
 */
function DayPlan({ route, originName, wxDay, onConnections, onTrack, onSettings }: DayPlanProps) {
  const [weather, setWeather] = useState<LineWeather | null>(null)
  const [stops, setStops] = useState<Pick<Connections, 'start_stop' | 'end_stop'> | null>(null)
  const line = route.geometry.coordinates
  useEffect(() => {
    const controller = new AbortController()
    fetchLineWeather(line, controller.signal)
      .then(setWeather)
      .catch(() => {}) // optional, like the stages' forecast
    return () => controller.abort()
  }, [line])
  useEffect(() => () => onConnections(null), [onConnections]) // the stops leave the map with the panel

  // Picked connections belong to this start, end and hiking time
  const [startLon, startLat] = line[0]
  const [endLon, endLat] = line[line.length - 1]
  const timeH = route.time_h
  const planKey = `line:${startLon},${startLat}/${endLon},${endLat}/${timeH}`
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) =>
      fetchLineConnections([startLon, startLat], [endLon, endLat], timeH, date, pauseMin, backAfter, signal),
    [startLon, startLat, endLon, endLat, timeH],
  )
  const changed = useCallback(
    (data: Connections | null) => {
      // Stops don't change with the day: keep the last ones while another day is asked
      if (!data) return
      setStops(data)
      onConnections(data)
    },
    [onConnections],
  )
  return (
    <>
      <h3>Stops</h3>
      {!originName && <StationHint onSettings={onSettings} />}
      {originName && !stops && <p className="muted">Looking for stops…</p>}
      {stops && (
        <ul className="my-hikes-stops">
          <StopLine label="Start" stop={stops.start_stop} />
          <StopLine label="End" stop={stops.end_stop} />
        </ul>
      )}
      {weather && <WeatherSection weather={weather.weather} dates={weather.dates} highlight={wxDay} />}
      {originName && (
        <TripPlanner
          planKey={planKey}
          hike={{ from_name: stops?.start_stop?.name ?? 'start', to_name: stops?.end_stop?.name ?? 'end', km: Number(route.km.toFixed(1)), ascent: route.ascent, descent: route.descent, time_h: route.time_h }}
          fetchConnections={connections}
          date={wxDay}
          originName={originName}
          onConnections={changed}
          onTrack={onTrack}
        />
      )}
    </>
  )
}

function StopLine({ label, stop }: { label: string; stop: Stop | null }) {
  return (
    <li>
      <span className="muted">{label}</span>{' '}
      {stop ? (
        <>
          <strong>{stop.name}</strong>{' '}
          <span className="muted">
            {stop.lift
              ? `· ${stop.distance_m.toLocaleString('de-CH')} m to the lift ${stop.lift.name}, ${stop.walk_min} min with the ride`
              : `· ${stop.distance_m.toLocaleString('de-CH')} m, ${stop.walk_min} min walk`}
          </span>
        </>
      ) : (
        <span className="muted">no stop within 1.5 km</span>
      )}
    </li>
  )
}

/** Save the line as a GPX track, with elevations */
function downloadGpx(name: string, route: TrailRoute) {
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
  const url = URL.createObjectURL(new Blob([gpx], { type: 'application/gpx+xml' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${title.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'my-hike'}.gpx`
  link.click()
  URL.revokeObjectURL(url)
}
