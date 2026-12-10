import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toWgs84, type LonLat } from '../../data_providers/swisstopo/geo'
import { fetchConnections, fetchStageStops, type StageStops, type Stop } from '../../data_providers/sbb/api'
import { formatHours } from '../shared/format'
import type { StageDetail } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { ElevationProfile } from '../sections/ElevationProfile'
import { levelColor, levelLabel, WINTER } from '../shared/levels'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { WeatherSection } from '../sections/WeatherSection'
import { Section } from '../sections/Section'
import { StagePhotos } from './StagePhotos'
import { isPhone } from '../shared/platform'
import { CloneIcon, FavouriteIcon, ShareIcon } from './toolbarIcons'
import { fetchStageInfo, type StageInfo } from '../../data_providers/myswitzerland/api'
import { fetchWinterStatus, type WinterLand, type WinterStatus } from '../../data_providers/schweizmobil/api'
import { PreviewButton } from '../modes/preview/PreviewBar'
import { ModeBar } from '../modes/ModeBar'

type Props = {
  stage: StageDetail | null
  originName: string | null
  weather: Weather | null
  wxDay: string // highlighted forecast day
  loading: boolean
  error: string | null
  onClose: () => void
  onSelect: (id: string) => void
  onShowRoute: () => void
  onSettings: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onPhotoPoint: (point: LonLat | null) => void // where the hovered photo was taken, for the map
  onTrack: (track: TripTrack | null) => void // the picked connections' line, for the map
  onPreview?: () => void // Preview the day; no button without it
  onStops: (stops: { for: string; stops: StageStops } | null) => void // the stops at the stage's ends, for the map
  onStop: (stop: LonLat, trailEnd: LonLat) => void // a stop's button: the map shows it and its trail end
  onCopy: ((stage: StageDetail) => Promise<void>) | null // copy the stage to My Hikes; null without My Hikes
  photos: boolean // the stage's photos (off in some presets)
  favourite: boolean // starred
  onFavourite: (on: boolean) => void // star it, or take the star away
  dock: boolean // the stage's mini dock (favourite, share, clone, preview) above the layer dock: Navigation only
}

export function RoutePanel({ stage, originName, weather, wxDay, loading, error, onClose, onSelect, onShowRoute, onSettings, onProfilePoint, onPhotoPoint, onTrack, onStops, onStop, onCopy, onPreview, photos, favourite, onFavourite, dock }: Props) {
  // Phone: the bottom sheet folds down to a peek (name and stops) to show more map; a new hike opens it full
  const [peek, setPeek] = useState(false)
  const [peekFor, setPeekFor] = useState(stage?.id)
  if (stage?.id !== peekFor) {
    setPeekFor(stage?.id)
    setPeek(false)
  }
  const dragY = useRef<number | null>(null)
  return (
    <>
      <aside className={`panel${peek ? ' peek' : ''}`} aria-live="polite">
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
            if (next) e.currentTarget.parentElement?.scrollTo({ top: 0 }) // the peek shows the name, not where the sheet was scrolled to
            setPeek(next)
          }}
        />
        {/* The toolbar: stays at the top while the rest scrolls; the stage's actions are in the mini dock */}
        <div className="panel-bar compact" role="toolbar" aria-label="Stage">
          <button className="close" onClick={onClose} aria-label="Close details" title="Close">
            ×
          </button>
        </div>
        {error && <p className="err">Could not load the stage ({error}).</p>}
        {!stage && loading && <p className="muted">Loading…</p>}
        {stage && <Details stage={stage} originName={originName} weather={weather} wxDay={wxDay} onSelect={onSelect} onShowRoute={onShowRoute} onSettings={onSettings} onProfilePoint={onProfilePoint} onPhotoPoint={onPhotoPoint} onTrack={onTrack} onStops={onStops} onStop={onStop} photos={photos} />}
      </aside>
      {stage && dock && (
        <ModeBar mode="navigation" label="Stage actions">
          <StarButton on={favourite} onChange={onFavourite} />
          <ShareButton title={`${stage.route.name}${stage.nr > 0 ? `, stage ${stage.nr}` : ''}: ${stage.from_name} → ${stage.to_name}`} />
          {onCopy && <CloneButton key={stage.id} onCopy={() => onCopy(stage)} />}
          {onPreview && <PreviewButton onPreview={onPreview} />}
        </ModeBar>
      )}
    </>
  )
}

function Details({
  stage,
  originName,
  weather,
  wxDay,
  onSelect,
  onShowRoute,
  onSettings,
  onProfilePoint,
  onPhotoPoint,
  onTrack,
  onStops,
  onStop,
  photos,
}: Pick<Props, 'originName' | 'weather' | 'wxDay' | 'onSelect' | 'onShowRoute' | 'onSettings' | 'onProfilePoint' | 'onPhotoPoint' | 'onTrack' | 'onStops' | 'onStop' | 'photos'> & {
  stage: StageDetail
}) {
  const { route } = stage
  const color = levelColor(route.level)
  const line = useMemo(() => stage.line.map(toWgs84), [stage.line])
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) => fetchConnections(stage.id, date, pauseMin, backAfter, signal),
    [stage.id],
  )
  const info = useStageInfo(stage.id)
  return (
    <>
      <p className="eyebrow">
        <span className="swatch" style={{ background: color }} />
        {WINTER.includes(route.level) ? `${levelLabel(route.level)} trail` : `${levelLabel(route.level)} route`}
        {route.number && ` ${route.number}`}
        {stage.nr > 0 && <span> · stage {stage.nr} of {route.stage_count}</span>}
        {stage.url && (
          <a className="link-button schweizmobil-link" href={stage.url} target="_blank" rel="noreferrer" aria-label={isPhone() ? 'Open in the SchweizMobil app' : 'Open on schweizmobil.ch'} title={isPhone() ? 'Open in the SchweizMobil app (schweizmobil.ch without it)' : 'Open on schweizmobil.ch'}>
            <img src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />
            SchweizMobil ↗
          </a>
        )}
      </p>
      {WINTER.includes(route.level) && route.number && <TrailStatus key={route.nr} land={route.level === 'snowshoe' ? 'snowshoe' : 'winterhiking'} number={route.number} />}
      {route.stage_count > 1 && (
        <nav className="neighbours" aria-label="Stages of the route">
          {stage.prev && (
            <button onClick={() => onSelect(stage.prev!.id)} title={`${stage.prev.from_name} → ${stage.prev.to_name}`}>
              ← Stage {stage.prev.nr}
            </button>
          )}
          <button onClick={onShowRoute} title={`All ${route.stage_count} stages on the map`}>
            Whole route
          </button>
          {stage.next && (
            <button onClick={() => onSelect(stage.next!.id)} title={`${stage.next.from_name} → ${stage.next.to_name}`}>
              Stage {stage.next.nr} →
            </button>
          )}
        </nav>
      )}
      <Section className="route-head" title={route.name}>
        <p className="stage-line">
          {stage.from_name} → {stage.to_name}
        </p>
        <dl className="stats">
          <div>
            <dt>Length</dt>
            <dd>{stage.km} km</dd>
          </div>
          <div title={`back ${formatHours(stage.time_back_h)}`}>
            <dt>Time</dt>
            <dd>{formatHours(stage.time_h)}</dd>
          </div>
          <div>
            <dt>Ascent</dt>
            <dd>↑{stage.ascent.toLocaleString('de-CH')} m</dd>
          </div>
          <div>
            <dt>Descent</dt>
            <dd>↓{stage.descent.toLocaleString('de-CH')} m</dd>
          </div>
        </dl>
      </Section>

      <StopButtons key={`stops:${stage.id}`} stage={stage} onStops={onStops} onStop={onStop} />

      {info?.text && (
        <p className="stage-text">
          {info.text}{' '}
          <span className="muted">
            Text: SchweizMobil
            {info.url && (
              <>
                {' '}·{' '}
                <a href={info.url} target="_blank" rel="noreferrer">
                  MySwitzerland ↗
                </a>
              </>
            )}
          </span>
        </p>
      )}

      <Section title="Elevation">
        <ElevationProfile stepM={stage.profile.step_m} elevations={stage.profile.elevations} color={color} line={line} onPoint={onProfilePoint} legs={stage.legs} />
      </Section>

      {weather?.stages[stage.id] && (
        <WeatherSection weather={weather.stages[stage.id]} dates={weather.dates} highlight={wxDay} />
      )}

      {!originName && <StationHint onSettings={onSettings} />}
      {originName && (
        <TripPlanner
          planKey={`stage:${stage.id}`}
          hike={stage}
          fetchConnections={connections}
          date={wxDay}
          originName={originName}
          onTrack={onTrack}
        />
      )}

      {photos && <StagePhotos key={stage.id} stageId={stage.id} info={info} onHover={onPhotoPoint} />}

    </>
  )
}

/** A winter trail's status today, as its resort reports it (SchweizMobil's snow report), and the report's page.
 *  Nothing while it loads, or if schweizmobil.ch can't be reached. */
export function TrailStatus({ land, number }: { land: WinterLand; number: string }) {
  const [status, setStatus] = useState<WinterStatus | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetchWinterStatus(land, number, controller.signal)
      .then(setStatus)
      .catch(() => {}) // aborted, or not reachable: no status shown
    return () => controller.abort()
  }, [land, number])
  if (!status) return null
  const text = { open: 'Open today', closed: 'Closed today', noinfo: 'No status today', none: 'No live snow report' }[status.status ?? 'none']
  return (
    <p className={`trail-status ${status.status ?? 'none'}`}>
      <span className="trail-status-dot" aria-hidden="true" />
      <span title="As the resort reports it to the Swiss snow report (via SchweizMobil)">{text}</span>
      {status.report && (
        <>
          {' · '}
          <a href={status.report} target="_blank" rel="noreferrer">
            Snow report ↗
          </a>
        </>
      )}
    </p>
  )
}

/** The stops at the stage's two ends, as buttons: one shows the stop and its trail end on the map. Also handed up
 *  for the map's stop pins. Shown with or without a start station (the trip planner needs one). */
function StopButtons({ stage, onStops, onStop }: { stage: StageDetail; onStops: Props['onStops']; onStop: Props['onStop'] }) {
  const [stops, setStops] = useState<StageStops | null | 'failed'>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetchStageStops(stage.id, controller.signal)
      .then((found) => {
        setStops(found)
        onStops({ for: stage.id, stops: found })
      })
      .catch((e: Error) => e.name !== 'AbortError' && setStops('failed'))
    return () => {
      controller.abort()
      onStops(null)
    }
  }, [stage.id, onStops])
  if (stops === 'failed') return null
  const loop = stage.from_name === stage.to_name && stops?.start?.id === stops?.end?.id
  const ends: { label: string; stop: Stop | null | undefined; trail: LonLat }[] = loop
    ? [{ label: 'Start and end', stop: stops?.start, trail: stage.start }]
    : [
        { label: 'Start', stop: stops?.start, trail: stage.start },
        { label: 'End', stop: stops?.end, trail: stage.end },
      ]
  return (
    <div className="stop-buttons" role="group" aria-label="Public transport stops">
      {ends.map(({ label, stop, trail }) =>
        stops === null ? (
          <span key={label} className="stop-button muted">
            {label}: looking for the stop…
          </span>
        ) : stop?.lon != null && stop.lat != null ? (
          <button key={label} type="button" className="stop-button" onClick={() => onStop([stop.lon!, stop.lat!], trail)}
            title={`Show ${stop.name} and the ${label.toLowerCase()} of the stage on the map`}>
            <span className="stop-button-icon" aria-hidden="true">🚏</span>
            <span>
              <span className="stop-button-end">{label}</span> {stop.name}
              <span className="muted">
                {' · '}
                {stop.lift ? `${stop.lift.name}, ${stop.walk_min} min` : `${stop.walk_min} min walk`}
              </span>
            </span>
          </button>
        ) : (
          <span key={label} className="stop-button muted">
            {label}: no stop within 1.5 km
          </span>
        ),
      )}
    </div>
  )
}

/** The star: a favourite (gold) or not (an outline); kept in this browser */
function StarButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const label = on ? 'Remove from favourites' : 'Add to favourites'
  return (
    <button type="button" className="star" aria-pressed={on} aria-label={label} title={label} onClick={() => onChange(!on)}>
      <FavouriteIcon on={on} />
    </button>
  )
}

/** Shares the page's link (the stage, the filters, the map view, the layers): the phone's share sheet where there is
 *  one, else copied to the clipboard */
/** Shares the page's link (what's open, as it's seen): the phone's share sheet, else the clipboard */
export function ShareButton({ title, what = 'hike' }: { title: string; what?: string }) {
  const [note, setNote] = useState<string | null>(null)
  const sheet = !!navigator.share && isPhone() // the phone's share sheet, else the clipboard
  const share = async () => {
    const url = window.location.href
    if (navigator.share && isPhone()) {
      try {
        await navigator.share({ title: `${title} · Walter`, url })
      } catch {
        // cancelled
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setNote('Link copied')
    } catch {
      setNote('Copy failed')
    }
    window.setTimeout(() => setNote(null), 2000)
  }
  return (
    <button className="share" onClick={share} title={sheet ? `Share a link to this ${what}, as you see it` : `Copy a link to this ${what}, as you see it`} aria-label={note ?? (sheet ? 'Share' : 'Copy link')}>
      <ShareIcon />
      {note && <span>{note}</span>}
    </button>
  )
}

/** Clones the stage into My Hikes, as a hike of one's own to change */
function CloneButton({ onCopy }: { onCopy: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const copy = () => {
    setBusy(true)
    setFailed(null)
    onCopy()
      .catch((e: Error) => setFailed(e.message))
      .finally(() => setBusy(false))
  }
  return (
    <>
      <button className="clone" onClick={copy} disabled={busy} aria-label={busy ? 'Cloning…' : 'Clone to My Hikes'} title="Clone to My Hikes: a copy of this stage to change as you like">
        <CloneIcon />
      </button>
      {failed && <p className="err copy-err">Not copied. {failed}.</p>}
    </>
  )
}

/** The stage's description and credited photo (Switzerland Tourism), null while loading or when there is none */
function useStageInfo(id: string): StageInfo | null {
  const [info, setInfo] = useState<{ id: string; info: StageInfo | null } | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetchStageInfo(id, controller.signal)
      .then((found) => setInfo({ id, info: found }))
      .catch(() => {}) // aborted: another stage opened
    return () => controller.abort()
  }, [id])
  return info?.id === id ? info.info : null
}

/** Shown instead of the trip planner until a start station is chosen */
export function StationHint({ onSettings }: { onSettings: () => void }) {
  return (
    <section className="station-hint">
      <h3>🚆 Public transport</h3>
      <p>Choose your start station to see trains and buses there and back, on any day.</p>
      <button onClick={onSettings}>Choose start station</button>
    </section>
  )
}
