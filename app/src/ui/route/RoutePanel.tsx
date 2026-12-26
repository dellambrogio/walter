import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toWgs84, type LonLat } from '../../data_providers/swisstopo/geo'
import { fetchLineConnections, fetchStageStops, type StageStops, type Stop } from '../../data_providers/sbb/api'
import { formatHours } from '../shared/format'
import { stageKey, type StageDetail } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { ElevationProfile } from '../sections/ElevationProfile'
import { levelColor, levelLabel, WINTER } from '../shared/levels'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { TripSummary } from '../trip/TripSummary'
import { brief, dayFor } from '../../data_providers/meteoswiss/weather'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { WeatherSection } from '../sections/WeatherSection'
import { Section } from '../sections/Section'
import { StagePhotos, type MapPhoto, type PhotoPoint } from './StagePhotos'
import { isPhone } from '../shared/platform'
import { BarLink } from '../modes/BarLink'
import { hasShareSheet, shareLink } from '../shared/share'
import { CheckIcon } from '../shared/CheckIcon'
import { CloneIcon, FavouriteIcon, ShareIcon, SwapIcon } from './toolbarIcons'
import { fetchStageInfo, type StageInfo } from '../../data_providers/myswitzerland/api'
import { fetchWinterStatus, type WinterLand, type WinterStatus } from '../../data_providers/schweizmobil/api'
import { PreviewButton } from '../modes/preview/PreviewBar'
import { CalendarButton } from '../trip/CalendarButton'
import { useOpenPlan } from '../trip/openPlan'
import { ModeBar } from '../modes/ModeBar'
import { SheetHead, SheetSummary } from '../shared/Sheet'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'

type Props = {
  stage: StageDetail | null
  originName: string | null
  weather: Weather | null
  wxDay: string // highlighted forecast day
  onWxDay?: (day: string) => void // a click on a forecast day makes it the hiking day
  loading: boolean
  error: string | null
  onClose: () => void
  onSelect: (id: string) => void
  onShowRoute: () => void
  onSwap: () => void // from its end to its start, or back
  onSettings: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onPhotoPoint: (point: PhotoPoint | null) => void // where the hovered photo was taken (and which way it looks), for the map
  onPhotos: (photos: MapPhoto[]) => void // the stage's photos with a place, for their icons on the map
  photoPick: { key: string } | null // a photo's icon clicked on the map
  onTrack: (track: TripTrack | null) => void // the picked connections' line, for the map
  onPreview?: () => void // Preview the day; no button without it
  onStops: (stops: { for: string; stops: StageStops } | null) => void // the stops at the stage's ends, for the map
  onStop: (stop: LonLat, trailEnd: LonLat) => void // a stop's button: the map shows it and its trail end
  onCopy: ((stage: StageDetail) => Promise<void>) | null // copy the stage to My Hikes; null without My Hikes
  photos: boolean // the stage's photos (off in some activities)
  favourite: boolean // starred
  onFavourite: (on: boolean) => void // star it, or take the star away
  done: boolean // marked as done
  onDone: (on: boolean) => void // mark it, or take the mark away
  dock: boolean // the stage's mini dock (favourite, done, share, clone, preview), below its panel: Navigation only
  outOfFog?: boolean | null // on the hiking day, with the Fog layer on; null: no fog forecast
  snowCm?: number | null // the snow depth on the hiking day, with the Snow layer on
}

export function RoutePanel({ stage, originName, weather, wxDay, loading, error, onClose, onSelect, onShowRoute, onSwap, onSettings, onProfilePoint, onPhotoPoint, onPhotos, photoPick, onTrack, onStops, onStop, onCopy, onPreview, photos, favourite, onFavourite, done, onDone, dock, onWxDay, outOfFog = null, snowCm = null }: Props) {
  // Phone: a bottom sheet, opened as its summary card (ui/shared/Sheet.tsx); desktop: the panel whole or folded to
  // the card. Either opens at the height last picked (useSheet's remember).
  const [snap, setSnap] = useSheet(stage?.id, 'peek', 'stage')
  // The day planned below (TripPlanner publishes it), for Add to calendar; not the stage's before, while this one's loads
  const open = useOpenPlan()
  const plan = stage && open?.key === stageKey(stage) ? open.plan : null
  return (
    <>
      <aside className={`panel stage-panel desk-sheet ${sheetClass(snap)}`} aria-live="polite">
        <SheetHead snap={snap} onSnap={setSnap} snaps={sheetLayout() ? undefined : ['peek', 'full']} onClose={onClose} closeLabel="Close details" what="stage"
          summary={stage ? (
            <SheetSummary swatch={levelColor(stage.route.level)} title={<>{stage.route.name}{stage.nr > 0 && <span className="muted"> · {stage.nr}</span>}</>}
              line={`${stage.km} km · ${formatHours(stage.time_h)} · ↑${stage.ascent.toLocaleString('de-CH')} m · ${stage.from_name} → ${stage.to_name}`}
              extra={<TripSummary planKey={stageKey(stage)} day={wxDay} conditions={(day) => {
                const wx = dayFor(weather, stage.id, day)
                const hikingDay = day === wxDay // fog and snow are the hiking day's
                return [wx && brief(wx), hikingDay && outOfFog === false && '🌫 in fog', hikingDay && !!snowCm && `❄ ${snowCm} cm`]
              }} />} />
          ) : error ? <SheetSummary title="Could not load the stage" line={error} /> : loading && <SheetSummary title="Loading…" line={null} />} />
        {/* The toolbar: stays at the top while the rest scrolls; the stage's actions are in the mini dock */}
        <div className="panel-bar compact" role="toolbar" aria-label="Stage">
          <button className="close disc" onClick={onClose} aria-label="Close details" title="Close">
            ×
          </button>
        </div>
        {error && <p className="err">Could not load the stage ({error}).</p>}
        {!stage && loading && <p className="muted">Loading…</p>}
        {stage && <Details stage={stage} originName={originName} weather={weather} wxDay={wxDay} onWxDay={onWxDay} onSelect={onSelect} onShowRoute={onShowRoute} onSwap={onSwap} onSettings={onSettings} onProfilePoint={onProfilePoint} onPhotoPoint={onPhotoPoint} onPhotos={onPhotos} photoPick={photoPick} onTrack={onTrack} onStops={onStops} onStop={onStop} photos={photos} />}
      </aside>
      {stage && dock && (
        <ModeBar mode="navigation" label="Stage actions">
          <StarButton on={favourite} onChange={onFavourite} />
          <DoneButton on={done} onChange={onDone} />
          <ShareButton title={`${stage.route.name}${stage.nr > 0 ? `, stage ${stage.nr}` : ''}: ${stage.from_name} → ${stage.to_name}`} />
          {onCopy && <CloneButton key={stage.id} onCopy={() => onCopy(stage)} />}
          <SwapButton swapped={!!stage.swapped} onSwap={onSwap} bar />
          {onPreview && <PreviewButton onPreview={onPreview} />}
          <CalendarButton plan={plan} bar />
          {stage.url && (
            <BarLink href={stage.url} text="SchweizMobil" title={isPhone() ? 'Open in the SchweizMobil app (schweizmobil.ch without it)' : 'Open on schweizmobil.ch'}
              icon={<img className="schweizmobil-mark" src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />} />
          )}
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
  onWxDay,
  onSelect,
  onShowRoute,
  onSwap,
  onSettings,
  onProfilePoint,
  onPhotoPoint,
  onPhotos,
  photoPick,
  onTrack,
  onStops,
  onStop,
  photos,
}: Pick<Props, 'originName' | 'weather' | 'wxDay' | 'onWxDay' | 'onSelect' | 'onShowRoute' | 'onSwap' | 'onSettings' | 'onProfilePoint' | 'onPhotoPoint' | 'onPhotos' | 'photoPick' | 'onTrack' | 'onStops' | 'onStop' | 'photos'> & {
  stage: StageDetail
}) {
  const { route } = stage
  const color = levelColor(route.level)
  const line = useMemo(() => stage.line.map(toWgs84), [stage.line])
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) => fetchLineConnections(stage.start, stage.end, stage.time_h, date, pauseMin, backAfter, signal),
    [stage.start, stage.end, stage.time_h],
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
        <div className="stage-ends">
          <p className="stage-line">
            {stage.from_name} → {stage.to_name}
          </p>
          <SwapButton swapped={!!stage.swapped} onSwap={onSwap} />
        </div>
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

      <StopButtons key={`stops:${stageKey(stage)}`} stage={stage} onStops={onStops} onStop={onStop} />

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
        <WeatherSection weather={weather.stages[stage.id]} dates={weather.dates} highlight={wxDay} onDay={onWxDay} />
      )}

      {!originName && <StationHint onSettings={onSettings} />}
      {originName && (
        <TripPlanner
          planKey={stageKey(stage)}
          hike={stage}
          fetchConnections={connections}
          date={wxDay}
          originName={originName}
          onTrack={onTrack}
          calendar={false}
        />
      )}

      {/* the photos only as icons on the map, a click opening one: no Photos section in the panel */}
      {photos && <StagePhotos key={stage.id} stageId={stage.id} info={info} onHover={onPhotoPoint} onPhotos={onPhotos} pick={photoPick} carousel={false} />}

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
    fetchStageStops(stage.id, !!stage.swapped, controller.signal)
      .then((found) => {
        setStops(found)
        onStops({ for: stage.id, stops: found })
      })
      .catch((e: Error) => e.name !== 'AbortError' && setStops('failed'))
    return () => {
      controller.abort()
      onStops(null)
    }
  }, [stage.id, stage.swapped, onStops])
  if (stops === 'failed') return null
  const loop = stage.from_name === stage.to_name && stops?.start?.id === stops?.end?.id
  const found = (stop?: Stop | null) => (stops ? (stop ?? null) : undefined)
  const ends: StopEnd[] = loop
    ? [{ label: 'Start and end', stop: found(stops?.start), trail: stage.start }]
    : [
        { label: 'Start', stop: found(stops?.start), trail: stage.start },
        { label: 'End', stop: found(stops?.end), trail: stage.end },
      ]
  return <StopRows ends={ends} what="stage" onStop={onStop} />
}

/** "26 min walk", "Mornera cable car, 16 min", "about 5 min walk" when it's only the straight line's */
function walkText({ lift, walk_min, walk_estimated }: Stop): string {
  const time = `${walk_estimated ? 'about ' : ''}${walk_min < 60 ? `${walk_min} min` : formatHours(walk_min / 60)}`
  return lift ? `${lift.name}, ${time}` : `${time} walk`
}

type StopEnd = { label: string; stop: Stop | null | undefined; trail: LonLat; action?: ReactNode } // stop undefined: still looking; null: none near

/** The stops at a hike's ends, a button each (a stage's, one of My Hikes') */
export function StopRows({ ends, what, onStop }: { ends: StopEnd[]; what: string; onStop: (stop: LonLat, trailEnd: LonLat) => void }) {
  return (
    <div className="stop-buttons" role="group" aria-label="Public transport stops">
      {ends.map(({ label, stop, trail, action }) =>
        stop === undefined ? (
          <span key={label} className="stop-button muted">
            {label}: looking for the stop…
          </span>
        ) : stop?.lon != null && stop.lat != null ? (
          <Fragment key={label}>
            <button type="button" className="stop-button" onClick={() => onStop([stop.lon!, stop.lat!], trail)}
              title={`Show ${stop.name} and the ${label.toLowerCase()} of the ${what} on the map`}>
              <span className="stop-button-icon" aria-hidden="true">🚏</span>
              <span>
                <span className="stop-button-end">{label}</span> {stop.name}
                {stop.walk_min > 0 && (
                  <span className="muted">
                    {' · '}
                    {walkText(stop)}
                  </span>
                )}
              </span>
            </button>
            {action}
          </Fragment>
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
      <span className="bar-label">Favourite</span>
    </button>
  )
}

/** The tick: a stage done (green) or not (an outline); kept in this browser */
function DoneButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const label = on ? 'Done: take the mark away' : 'Mark as done'
  return (
    <button type="button" className="star" aria-pressed={on} aria-label={label} title={label} onClick={() => onChange(!on)}>
      <CheckIcon filled={on} size={18} />
      <span className="bar-label">Done</span>
    </button>
  )
}

/** Shares the page's link (what's open, as it's seen): the phone's share sheet, else the clipboard */
export function ShareButton({ title, what = 'hike' }: { title: string; what?: string }) {
  const [note, setNote] = useState<string | null>(null)
  const sheet = hasShareSheet()
  const share = async () => {
    const done = await shareLink(`${title} · Walter`, window.location.href)
    if (done === 'shared') return
    setNote(done === 'copied' ? 'Copied' : 'Copy failed')
    window.setTimeout(() => setNote(null), 2000)
  }
  return (
    <button className="share" onClick={share} title={sheet ? `Share a link to this ${what}, as you see it` : `Copy a link to this ${what}, as you see it`} aria-label={(note === 'Copied' ? 'Link copied' : note) ?? (sheet ? 'Share' : 'Copy link')}>
      <ShareIcon />
      <span className="bar-label">{note ?? 'Share'}</span>
    </button>
  )
}

/** Swaps the stage's start and end: beside them, or in the mini dock (`bar`: its text below its icon) */
function SwapButton({ swapped, onSwap, bar = false }: { swapped: boolean; onSwap: () => void; bar?: boolean }) {
  return (
    <button type="button" className={bar ? undefined : 'swap-ends'} onClick={onSwap} aria-pressed={swapped} aria-label="Swap start and end"
      title={swapped ? 'Swap start and end: back to the usual direction' : 'Swap start and end: the stage the other way round'}>
      <SwapIcon />
      {bar && <span className="bar-label">Swap</span>}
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
        <span className="bar-label">Clone</span>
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
