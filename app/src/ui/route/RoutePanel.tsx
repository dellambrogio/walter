import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toWgs84, type LonLat } from '../../data_providers/swisstopo/geo'
import { fetchConnections } from '../../data_providers/sbb/api'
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
import { StarIcon } from '../shared/StarIcon'
import { fetchStageInfo, type StageInfo } from '../../data_providers/myswitzerland/api'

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
  onDay: (day: string) => void // choose the hiking day
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onPhotoPoint: (point: LonLat | null) => void // where the hovered photo was taken, for the map
  onTrack: (track: TripTrack | null) => void // the picked connections' line, for the map
  onCopy: ((stage: StageDetail) => Promise<void>) | null // copy the stage to My Hikes; null without My Hikes
  photos: boolean // the stage's photos (off in some modes)
  favourite: boolean // starred
  onFavourite: (on: boolean) => void // star it, or take the star away
}

export function RoutePanel({ stage, originName, weather, wxDay, loading, error, onClose, onSelect, onShowRoute, onSettings, onDay, onProfilePoint, onPhotoPoint, onTrack, onCopy, photos, favourite, onFavourite }: Props) {
  // Phone: the bottom sheet folds down to a peek (name and stops) to show more map; a new hike opens it full
  const [peek, setPeek] = useState(false)
  const [peekFor, setPeekFor] = useState(stage?.id)
  if (stage?.id !== peekFor) {
    setPeekFor(stage?.id)
    setPeek(false)
  }
  const dragY = useRef<number | null>(null)
  return (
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
      <button className="close" onClick={onClose} aria-label="Close details">
        ×
      </button>
      {error && <p className="err">Could not load the stage ({error}).</p>}
      {!stage && loading && <p className="muted">Loading…</p>}
      {stage && <Details stage={stage} originName={originName} weather={weather} wxDay={wxDay} onSelect={onSelect} onShowRoute={onShowRoute} onSettings={onSettings} onDay={onDay} onProfilePoint={onProfilePoint} onPhotoPoint={onPhotoPoint} onTrack={onTrack} onCopy={onCopy} photos={photos} favourite={favourite} onFavourite={onFavourite} />}
    </aside>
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
  onDay,
  onProfilePoint,
  onPhotoPoint,
  onTrack,
  onCopy,
  photos,
  favourite,
  onFavourite,
}: Pick<Props, 'originName' | 'weather' | 'wxDay' | 'onSelect' | 'onShowRoute' | 'onSettings' | 'onDay' | 'onProfilePoint' | 'onPhotoPoint' | 'onTrack' | 'onCopy' | 'photos' | 'favourite' | 'onFavourite'> & { stage: StageDetail }) {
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
      </p>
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
      <Section className="route-head" title={route.name} extra={<StarButton on={favourite} onChange={onFavourite} />}>
        <p className="stage-line">
          {stage.from_name} → {stage.to_name}
        </p>
        <dl className="stats">
          <div>
            <dt>Distance</dt>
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
        <ElevationProfile stepM={stage.profile.step_m} elevations={stage.profile.elevations} color={color} line={line} onPoint={onProfilePoint} />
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
          onDate={onDay}
          onTrack={onTrack}
        />
      )}

      {photos && <StagePhotos key={stage.id} stageId={stage.id} info={info} onHover={onPhotoPoint} />}

      <div className="actions">
        <ShareButton title={`${route.name}${stage.nr > 0 ? `, stage ${stage.nr}` : ''}: ${stage.from_name} → ${stage.to_name}`} />
        {onCopy && <CopyButton key={stage.id} onCopy={() => onCopy(stage)} />}
        {stage.url && (
          <a href={stage.url} target="_blank" rel="noreferrer">
            schweizmobil.ch ↗
          </a>
        )}
      </div>
    </>
  )
}

/** The star: a favourite (gold) or not (an outline); kept in this browser */
function StarButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const label = on ? 'Remove from favourites' : 'Add to favourites'
  return (
    <button type="button" className="star" aria-pressed={on} aria-label={label} title={label} onClick={() => onChange(!on)}>
      <StarIcon filled={on} />
    </button>
  )
}

/** Shares the page's link (the stage, the filters, the map view, the layers): the phone's share sheet where there is
 *  one, else copied to the clipboard */
function ShareButton({ title }: { title: string }) {
  const [note, setNote] = useState<string | null>(null)
  const share = async () => {
    const url = window.location.href
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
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
    <button className="share" onClick={share} title="Share a link to this hike, as you see it" aria-label={note ?? 'Share'}>
      {/* a box with an arrow up out of it */}
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 10V2M5 4.5 8 1.5l3 3M5.5 7H4v7.5h8V7h-1.5" />
      </svg>
      {note && <span>{note}</span>}
    </button>
  )
}

/** Copies the stage to My Hikes, as a hike of one's own to change */
function CopyButton({ onCopy }: { onCopy: () => Promise<void> }) {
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
      <button onClick={copy} disabled={busy} title="A copy of this stage in My Hikes, to change as you like">
        {busy ? 'Copying…' : 'Copy to My Hikes'}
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
