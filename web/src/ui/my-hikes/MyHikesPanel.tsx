// One of My Hikes in a hike's card (mobile/WayCard.tsx): looked at, or drawn on the map with the tools in the card

import { useEffect, useMemo, useRef, useState } from 'react'
import { ClosedToday } from '../mobile/ClosedToday'
import { wayPicture, type PlannedWay } from '../../selection/plannedWay'
import { nextLabel } from '../../selection/useSelectedHike'
import { useClosedToday } from '../mobile/useClosedToday'
import { fetchDrawnStops, type Connections, type Stop } from '../../data_providers/sbb/api'
import { formatHours } from '../shared/format'
import type { LonLat, TrailRoute } from '../../data_providers/swisstopo/api'
import { ElevationProfile } from '../sections/ElevationProfile'
import { StopRows } from '../route/StopRows'
import { LoadFailed } from '../trip/TimetableDown'
import { drawnEnds, pickStop } from '../../storage/stopPicks'
import { useStopPicks } from '../shared/useStopPicks'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { hikeLink } from '../shared/deeplink'
import { isPhone } from '../shared/platform'
import { openShareSheet, pictureFigures } from '../../sharing/share'
import { FlyoverIcon } from '../modes/flyover/FlyoverButton'
import { Done, Known, Share, WayCard } from '../mobile/WayCard'
import { DrawTools, Glyph, type Tools } from './DrawTools'

const TOUCH = matchMedia('(hover: none)').matches // no Alt key: a tap on a point opens its menu, with Remove

/** The hike in the panel: unsaved (id null) or one of My Hikes; name null while it's named automatically */
export type Draft = { id: number | null; name: string | null; waypoints: LonLat[] }

export type EndStops = Pick<Connections, 'start_stop' | 'end_stop'>

type Props = {
  draft: Draft // its name is the one typed, null while it's named automatically
  editing: boolean // drawn on the map; else only looked at (a saved hike, until its pencil is pressed)
  name: string // the name it goes by: the typed one, else the automatic one ('' until there is one)
  route: TrailRoute | null
  routing: boolean
  error: string | null
  dirty: boolean // changed since opened or saved
  saving: boolean
  way: PlannedWay | null // the same to plan, once it has its line; null while it's drawn
  day: string // the selected one, '' without: for what the button to the Plan says
  onPlan: (way: PlannedWay) => void
  onConnections: (stops: EndStops | null) => void // the stops, for the map
  onAddStop: (end: 'start' | 'end', stop: LonLat) => void // while drawing: the hike from its stop, or to it
  onStop: (stop: LonLat, trailEnd: LonLat) => void // a stop's button: the map shows it and its trail end
  onName: (name: string | null) => void // null: back to the automatic name
  onSave: () => void // a new hike; or a new name typed while looking at a saved one: saved straight away
  onFinish: () => void // a saved hike drawn: Done, saved if it changed
  onCancel: () => void // drawing left: a saved hike as it was saved, a new one gone (asks first when that loses work)
  unrouted: boolean // a point can't be reached: no line to save
  tools: Tools // to draw with
  onEdit: () => void // a saved hike: drawn on the map
  done: boolean // marked as done
  onDone: (on: boolean) => void // mark it, or take the mark away
  onDelete: () => void
  onClose: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onPreview?: () => void // Fly along it (a saved hike, looked at); no button without it
  dock: boolean // the card shows: Navigation only
}

const timeNote = ({ street_km }: TrailRoute) => `${street_km ? `${street_km.toFixed(1)} km of it on streets. ` : ''}Time: DIN 33466 (4 km/h, 300 m/h up, 500 m/h down), without breaks.`

const factsOf = (route: TrailRoute): [string, string][] => [['walking', formatHours(route.time_h)], ['long', `${route.km.toFixed(1)} km`], ['up', `${route.ascent.toLocaleString('de-CH')} m`], ['down', `${route.descent.toLocaleString('de-CH')} m`]]

export const MyHikesPanel = (p: Props) => (p.editing ? <Drawn {...p} /> : <Looked {...p} />)

function Name(p: Props) {
  const { draft, editing } = p
  const saved = draft.id !== null
  return (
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
  )
}

/** Looked at: a hike's card, with the button on to its Plan. Its weather and trains are the Plan's matter */
function Looked(p: Props) {
  const { draft, route } = p
  const saved = draft.id !== null
  const link = hikeLink({ name: draft.name, waypoints: draft.waypoints })
  const [showLink, setShowLink] = useState(0) // how many times in a row the link couldn't be copied for the visitor: shown then
  const way = p.way
  const figures = route && { km: route.km, time_h: route.time_h, ascent: route.ascent, descent: route.descent }
  const title = p.name || (saved ? 'My hike' : 'A hike')
  const edit = <button type="button" className="m-second" title="Move, add or remove its points on the map" onClick={p.onEdit}><EditIcon />Edit</button>
  const remove = saved && <button type="button" className="m-second m-danger" onClick={p.onDelete} disabled={p.saving}><DeleteIcon />Delete</button>
  return (
    <div className="m-shell" hidden={!p.dock}>
      <WayCard id={way ? `hike:${draft.id}` : null} what="hike" className="way-card" title={title} done={p.done ? 'Hiked' : undefined} onClose={p.onClose}
        line={<><span className="swatch" style={{ background: MY_HIKES_COLOR }} /> My Hikes</>}
        says={<><p className="m-empty" role="status">{p.error ?? 'Loading…'}</p>{p.error && <div className="m-grid">{edit}{remove}</div>}</>}
        facts={route && way ? factsOf(route) : []}
        main={way ? { label: nextLabel(p.day), onClick: () => p.onPlan(way) } : undefined}
        buttons={(open) => figures && route && way && (
          <>
            {edit}
            <Share what="hike" url={() => link} onFailed={(failed) => setShowLink((n) => (failed ? n + 1 : 0))}
              info={{ title, ...figures }} picture={() => ({ ...wayPicture(way), ...pictureFigures(figures), title })} />
            {open && saved && <Done on={p.done} word="Hiked" onChange={p.onDone} />}
            {open && p.onPreview && <button type="button" className="m-second" onClick={p.onPreview}><FlyoverIcon />Fly along it</button>}
            {open && <button type="button" className="m-second" title={isPhone() ? 'Send it to the swisstopo app (or another)' : undefined} onClick={() => exportGpx(p.name, route)}><ExportIcon />Export GPX</button>}
            {open && remove}
            {showLink > 0 && <LinkField key={showLink} link={link} />}
          </>
        )}>
        {route && way && <More {...p} route={route} line={way.line} />}
      </WayCard>
    </div>
  )
}

function More(p: Props & { route: TrailRoute; line: LonLat[] }) {
  const { route, line } = p
  const { closed, says } = useClosedToday(line)
  return (
    <>
      {p.error && <p className="err">{p.error}</p>}
      <ClosedToday closed={closed} />
      {route.profile.elevations.length > 1 && (
        <section>
          <h3>Profile</h3>
          <ElevationProfile stepM={route.profile.step_m} elevations={route.profile.elevations} color={MY_HIKES_COLOR} line={line} onPoint={p.onProfilePoint} />
        </section>
      )}
      <section>
        <h3>Stops</h3>
        <Stops route={route} onStop={p.onStop} onStops={p.onConnections} onAddStop={p.editing && !p.routing ? p.onAddStop : undefined} />
      </section>
      <section>
        <h3>Name</h3>
        <Name {...p} />
      </section>
      <Known rows={[['Closures', says]]} />
      <p className="muted trail-note">{timeNote(route)}</p>
    </>
  )
}

/** The stops at its ends, for the Plan too: another one can be picked */
function Stops({ route, onStop, onStops, onAddStop }: { route: TrailRoute; onStop: Props['onStop']; onStops: Props['onConnections']; onAddStop?: Props['onAddStop'] }) {
  const line = route.geometry.coordinates
  const [startLon, startLat] = line[0]
  const [endLon, endLat] = line[line.length - 1]
  const keys = drawnEnds([startLon, startLat], [endLon, endLat])
  const { start: startPick, end: endPick } = useStopPicks(keys)
  const ends = `${keys.start}/${keys.end}`
  const [stops, setStops] = useState<(EndStops & { for: string }) | null>(null) // while drawing, the last ends' stay until these are found
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0) // Try again asks once more
  useEffect(() => {
    const controller = new AbortController()
    fetchDrawnStops([startLon, startLat], [endLon, endLat], { start: startPick, end: endPick }, controller.signal)
      .then((found) => {
        setFailed(false)
        setStops({ ...found, for: ends })
        onStops(found)
      })
      .catch((e: Error) => e.name !== 'AbortError' && setFailed(true))
    return () => controller.abort()
  }, [startLon, startLat, endLon, endLat, startPick, endPick, ends, attempt, onStops])
  useEffect(() => () => onStops(null), [onStops]) // they leave the map with the card
  // A stop away from the hike's end can be made its start or end; not one a lift goes from, which isn't walked to
  const add = (end: 'start' | 'end', stop?: Stop | null) =>
    onAddStop && stops?.for === ends && stop && !stop.lift && stop.walk_min > 0 && stop.lon != null && stop.lat != null && (
      <button type="button" className="m-second stop-add" onClick={() => onAddStop(end, [stop.lon!, stop.lat!])}>
        {end === 'start' ? 'Start from' : 'End at'} {stop.name}
      </button>
    )
  if (failed) return <LoadFailed text="Could not load the stops." onRetry={() => { setFailed(false); setAttempt((n) => n + 1) }} />
  return (
    <StopRows what="hike" onStop={onStop} ends={[
      { label: 'Start', stop: stops ? stops.start_stop : undefined, trail: [startLon, startLat], picked: startPick, onPick: (id) => pickStop([keys.start], id), action: add('start', stops?.start_stop) },
      { label: 'End', stop: stops ? stops.end_stop : undefined, trail: [endLon, endLat], picked: endPick, onPick: (id) => pickStop([keys.end], id), action: add('end', stops?.end_stop) },
    ]} />
  )
}

const HOW = TOUCH
  ? 'Tap the map to add points: the line follows the hiking trails. Drag a point to move it, tap it to remove it.'
  : 'Click the map to add points: the line follows the hiking trails. Drag a point to move it, right-click it to remove it; drag a dot on the line to add one there.'

/** Drawn on the map: the same card, with the tools in it, and its figures as they change with the line. It's left by Cancel */
function Drawn(p: Props) {
  const { draft } = p
  const saved = draft.id !== null
  const drawn = draft.waypoints.length >= 2
  const route = drawn ? p.route : null
  const line = useMemo(() => route?.geometry.coordinates.map(([lon, lat]): LonLat => [lon, lat]), [route])
  const ready = drawn && !!p.name && !p.unrouted
  const says = p.error ?? (!drawn ? HOW : !route ? 'Finding the way…' : null)
  const note = says && <p className={p.error ? 'err' : 'muted'} role="status">{says}</p>
  return (
    <div className="m-shell">
      <WayCard id={`draw:${draft.id}`} what="hike" className={`way-card m-drawing${p.routing ? ' stale' : ''}`} title={p.name || (saved ? 'My hike' : 'New hike')}
        onClose={p.onCancel} cancel={saved ? 'Back to it as saved' : 'Stop drawing'}
        line={<><span className="swatch" style={{ background: MY_HIKES_COLOR }} /> {saved ? `My Hikes · ${p.dirty ? 'not saved yet' : 'editing'}` : 'New hike'}</>}
        facts={route ? factsOf(route) : []}
        note={note}
        main={saved
          ? { label: p.saving ? 'Saving…' : 'Done', onClick: p.onFinish, disabled: p.saving || (p.dirty && !ready) }
          : { label: p.saving ? 'Saving…' : 'Save', onClick: p.onSave, disabled: p.saving || !ready }}
        buttons={() => <DrawTools {...p.tools} />}>
        {route && line ? <More {...p} route={route} line={line} /> : note}
      </WayCard>
    </div>
  )
}

/** The hike's link, selected, to copy by hand. */
function LinkField({ link }: { link: string }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return <input ref={ref} className="my-hikes-link" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Link to this hike" />
}

const ExportIcon = () => (
  <Glyph>
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M4 17v3h16v-3" />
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
