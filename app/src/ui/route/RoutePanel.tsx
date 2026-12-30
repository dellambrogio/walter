import { useCallback, useEffect, useMemo, useState } from 'react'
import { toWgs84, type LonLat } from '../../data_providers/swisstopo/geo'
import { fetchLineConnections, fetchStageStops, type Picks, type StageStops, type Stop } from '../../data_providers/sbb/api'
import { siteLink } from '../shared/deeplink'
import { formatHours } from '../shared/format'
import { stageKey, type StageDetail } from '../../data_providers/swissmobility/api'
import { dayHours, type Weather } from '../../data_providers/meteoswiss/api'
import { useHours } from '../sections/useHours'
import { ElevationProfile } from '../sections/ElevationProfile'
import { levelColor, levelLabel, WINTER } from '../shared/levels'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { TripSummary } from '../trip/TripSummary'
import { useOpenPlan } from '../trip/openPlan'
import { useNoTransit } from '../trip/useNoTransit'
import { brief, dayFor } from '../../data_providers/meteoswiss/weather'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { WeatherSection } from '../sections/WeatherSection'
import { Section } from '../sections/Section'
import { StopRows, type StopEnd } from './StopRows'
import { shareDay } from '../../sharing/shareDay'
import { DayWarning, DayWarningLine } from './DayWarning'
import { useDayCheck, type DayCheck, type DaySnow } from './dayCheck'
import { LoadFailed } from '../trip/TimetableDown'
import { pickStop, stageEnds } from '../../storage/stopPicks'
import { useStopPicks } from '../shared/useStopPicks'
import { StagePhotos, type MapPhoto, type PhotoPoint } from './StagePhotos'
import { isPhone } from '../shared/platform'
import { hasShareSheet, shareLink, type ShareInfo } from '../../sharing/share'
import { CheckIcon } from '../shared/CheckIcon'
import { CloneIcon, FavouriteIcon, ShareIcon, SwapIcon } from './toolbarIcons'
import { fetchStageInfo, type StageInfo } from '../../data_providers/myswitzerland/api'
import { fetchWinterStatus, type WinterLand, type WinterStatus } from '../../data_providers/schweizmobil/api'
import { FlyoverButton } from '../modes/flyover/FlyoverButton'
import { ModeBar } from '../modes/ModeBar'
import { SheetBody, SheetFoot, SheetHead, SheetSummary } from '../shared/Sheet'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'
import { CloseIcon } from '../shared/CloseIcon'

type Props = {
  stage: StageDetail | null
  originName: string | null
  weather: Weather | null
  wxDay: string // highlighted forecast day
  onWxDay?: (day: string) => void // a click on a forecast day makes it the hiking day
  lightTime: number | null // the hour picked in the dock, in minutes: marked in the forecast; null: its day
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
  onPreview?: () => void // Fly along it; no button without it
  onStops: (stops: { for: string; stops: StageStops } | null) => void // the stops at the stage's ends, for the map
  onStop: (stop: LonLat, trailEnd: LonLat) => void // a stop's button: the map shows it and its trail end
  onCopy: ((stage: StageDetail) => Promise<void>) | null // copy the stage to My Hikes; null without My Hikes
  photos: boolean // the stage's photos (off in some activities)
  favourite: boolean // starred
  onFavourite: (on: boolean) => void // star it, or take the star away
  done: boolean // marked as done
  onDone: (on: boolean) => void // mark it, or take the mark away
  dock: boolean // the stage's mini dock (favourite, done, share, clone, flyover), below its panel: Navigation only
  outOfFog?: boolean | null // on the hiking day, with the Fog layer on; null: no fog forecast
  daySnow?: DaySnow | 'none' | null // the snow on the hiking day, for the day's warning and the card
}

export function RoutePanel({ stage, originName, weather, wxDay, lightTime, loading, error, onClose, onSelect, onShowRoute, onSwap, onSettings, onProfilePoint, onPhotoPoint, onPhotos, photoPick, onTrack, onStops, onStop, onCopy, onPreview, photos, favourite, onFavourite, done, onDone, dock, onWxDay, outOfFog = null, daySnow = null }: Props) {
  // Phone: a bottom sheet, opened as its summary card (ui/shared/Sheet.tsx); desktop: the panel whole or folded to
  // the card. Either opens at the height last picked (useSheet's remember).
  const [snap, setSnap] = useSheet(stage?.id, 'peek', 'stage')
  const stageLine = stage?.line
  const line = useMemo(() => stageLine?.map(toWgs84) ?? null, [stageLine])
  const onSnow = !!stage && WINTER.includes(stage.route.level)
  const { check, snowCm } = useDayCheck({ planKey: stage ? stageKey(stage) : '', wxDay, line, elevations: stage?.profile.elevations ?? null, snow: daySnow, onSnow })
  const openPlan = useOpenPlan()
  const plan = stage && openPlan?.key === stageKey(stage) ? openPlan.plan : null
  const stageWx = stage && weather?.stages[stage.id]
  const hoursFile = useHours(stageWx?.point_key ?? null) // for the shared picture
  const hoursOn = (day: string) => (hoursFile && stageWx ? dayHours(hoursFile, stageWx, day, { date: '', hour: 0 }) : [])
  const shareTitle = stage ? `${stage.route.name}${stage.nr > 0 ? `, stage ${stage.nr}` : ''}: ${stage.from_name} → ${stage.to_name}` : ''
  return (
    <>
      <aside className={`panel stage-panel desk-sheet ${sheetClass(snap)}`} aria-live="polite">
        <SheetHead snap={snap} onSnap={setSnap} snaps={sheetLayout() ? undefined : ['peek', 'full']} onClose={onClose} closeLabel="Close details" what="stage"
          summary={stage ? (
            <SheetSummary swatch={levelColor(stage.route.level)} title={<>{stage.route.name}{stage.nr > 0 && <span className="muted"> · {stage.nr}</span>}</>}
              line={`${stage.km} km · ${formatHours(stage.time_h)} · ↑${stage.ascent.toLocaleString('de-CH')} m · ${stage.from_name} → ${stage.to_name}`}
              extra={<><DayWarningLine check={check} /><TripSummary planKey={stageKey(stage)} day={wxDay} conditions={(day) => {
                const wx = dayFor(weather, stage.id, day)
                const hikingDay = day === wxDay // the fog is the hiking day's
                return [wx && brief(wx), hikingDay && outOfFog === false && '🌫 in fog', onSnow && !!snowCm && `❄ ${Math.round(snowCm)} cm`] // a summer trail's is in the warning
              }} /></>} />
          ) : error ? <SheetSummary title="Could not load the stage" line={error} /> : loading && <SheetSummary title="Loading…" line={null} />} />
        <SheetBody>
          {/* The toolbar: stays at the top while the rest scrolls; the stage's actions are in the mini dock */}
          <div className="panel-bar compact" role="toolbar" aria-label="Stage">
            <button className="close pill" onClick={onClose} aria-label="Close details" title="Close">
              <CloseIcon />
            </button>
          </div>
          {error && <p className="err">Could not load the stage ({error}).</p>}
          {!stage && loading && <p className="muted">Loading…</p>}
          {stage && <Details stage={stage} originName={originName} weather={weather} wxDay={wxDay} onWxDay={onWxDay} lightTime={lightTime} onSelect={onSelect} onShowRoute={onShowRoute} onSwap={onSwap} onSettings={onSettings} onProfilePoint={onProfilePoint} onPhotoPoint={onPhotoPoint} onPhotos={onPhotos} photoPick={photoPick} onTrack={onTrack} onStops={onStops} onStop={onStop} photos={photos} check={check} />}
        </SheetBody>
        <SheetFoot snap={snap} onSnap={setSnap} what="stage" />
      </aside>
      {stage && dock && (
        <ModeBar mode="navigation" label="Stage actions">
          <StarButton on={favourite} onChange={onFavourite} />
          <DoneButton on={done} onChange={onDone} />
          {onCopy && <CloneButton key={stage.id} onCopy={() => onCopy(stage)} />}
          {onPreview && <FlyoverButton onFlyover={onPreview} />}
          <ShareButton title={shareTitle} info={{ title: shareTitle, type: onSnow ? levelLabel(stage.route.level) : null, day: shareDay({ id: stage.id, weather, day: wxDay, inFog: outOfFog === false, check, snowCm }), km: stage.km, time_h: stage.time_h, ascent: stage.ascent, descent: stage.descent, plan, planKey: stageKey(stage), at: line?.[line.length >> 1], elevations: stage.profile.elevations, hoursOn, hikingDay: check?.day ?? wxDay }} />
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
  onWxDay, lightTime,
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
  check,
}: Pick<Props, 'originName' | 'weather' | 'wxDay' | 'onWxDay' | 'lightTime' | 'onSelect' | 'onShowRoute' | 'onSwap' | 'onSettings' | 'onProfilePoint' | 'onPhotoPoint' | 'onPhotos' | 'photoPick' | 'onTrack' | 'onStops' | 'onStop' | 'photos'> & {
  stage: StageDetail
  check: DayCheck | null
}) {
  const noTransit = useNoTransit()
  const { route } = stage
  const color = levelColor(route.level)
  const line = useMemo(() => stage.line.map(toWgs84), [stage.line])
  const picks = useStopPicks(stageEnds(stage.id, !!stage.swapped))
  const { start: startPick, end: endPick } = picks
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) =>
      fetchLineConnections(stage.start, stage.end, stage.time_h, date, pauseMin, backAfter, signal, { picks: { start: startPick, end: endPick } }),
    [stage.start, stage.end, stage.time_h, startPick, endPick],
  )
  const info = useStageInfo(stage.id)
  return (
    <>
      <p className="eyebrow">
        <span className="swatch" style={{ background: color }} />
        <span className="stage-route">
          <span>{levelLabel(route.level)} {WINTER.includes(route.level) ? 'trail' : 'route'} {route.number}</span>
          {stage.nr > 0 && <span>Stage {stage.nr} of {route.stage_count}</span>}
        </span>
        {stage.url && (
          <a className="link-button schweizmobil-link" href={stage.url} target="_blank" rel="noreferrer" title={isPhone() ? 'Open in the SchweizMobil app (schweizmobil.ch without it)' : 'Open on schweizmobil.ch'}>
            <img className="schweizmobil-mark" src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />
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
      <DayWarning check={check} />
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

      <StopButtons key={`stops:${stageKey(stage)}`} stage={stage} picks={picks} onStops={onStops} onStop={onStop} />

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
        <WeatherSection weather={weather.stages[stage.id]} dates={weather.dates} highlight={wxDay} onDay={onWxDay} time={lightTime} />
      )}

      {!originName && !noTransit && <StationHint onSettings={onSettings} />}
      {(originName || noTransit) && (
        <TripPlanner
          planKey={stageKey(stage)}
          stopsKey={`${startPick ?? ''}~${endPick ?? ''}`}
          hike={stage}
          color={color}
          fetchConnections={connections}
          date={wxDay}
          originName={originName}
          onTrack={onTrack}
          weather={weather?.stages[stage.id]}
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
function StopButtons({ stage, picks, onStops, onStop }: { stage: StageDetail; picks: Picks; onStops: Props['onStops']; onStop: Props['onStop'] }) {
  const [stops, setStops] = useState<StageStops | null | 'failed'>(null)
  const [attempt, setAttempt] = useState(0) // Try again asks once more
  const { start: startPick, end: endPick } = picks
  useEffect(() => {
    const controller = new AbortController()
    fetchStageStops(stage.id, !!stage.swapped, { start: startPick, end: endPick }, controller.signal)
      .then((found) => {
        setStops(found)
        onStops({ for: stage.id, stops: found })
      })
      .catch((e: Error) => e.name !== 'AbortError' && setStops('failed'))
    return () => controller.abort()
  }, [stage.id, stage.swapped, startPick, endPick, onStops, attempt])
  useEffect(() => () => onStops(null), [onStops]) // the pins leave the map with the panel, not between two picks
  if (stops === 'failed')
    return (
      <LoadFailed
        text="Could not load the stops."
        onRetry={() => {
          setStops(null)
          setAttempt((n) => n + 1)
        }}
      />
    )
  const keys = stageEnds(stage.id, !!stage.swapped)
  const loop = stage.from_name === stage.to_name && stops?.start?.id === stops?.end?.id
  const found = (stop?: Stop | null) => (stops ? (stop ?? null) : undefined)
  const ends: StopEnd[] = loop
    ? [{ label: 'Start and end', stop: found(stops?.start), trail: stage.start, picked: startPick ?? endPick, onPick: (id) => pickStop([keys.start, keys.end], id) }]
    : [
        { label: 'Start', stop: found(stops?.start), trail: stage.start, picked: startPick, onPick: (id) => pickStop([keys.start], id) },
        { label: 'End', stop: found(stops?.end), trail: stage.end, picked: endPick, onPick: (id) => pickStop([keys.end], id) },
      ]
  return <StopRows ends={ends} what="stage" onStop={onStop} />
}

/** The star: a favourite (gold) or not (an outline); kept in this browser */
export function StarButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const label = on ? 'Remove from favourites' : 'Add to favourites'
  return (
    <button type="button" className="star" aria-pressed={on} aria-label={label} title={label} onClick={() => onChange(!on)}>
      <FavouriteIcon on={on} />
      <span className="bar-label">Favourite</span>
    </button>
  )
}

/** The tick: a stage or one of My Hikes hiked, a ride ridden (`word`), green, or not (an outline); kept in this browser */
export function DoneButton({ on, onChange, word = 'Hiked' }: { on: boolean; onChange: (on: boolean) => void; word?: string }) {
  const label = on ? `${word}: take the mark away` : `Mark as ${word.toLowerCase()}`
  return (
    <button type="button" className="star" aria-pressed={on} aria-label={label} title={label} onClick={() => onChange(!on)}>
      <CheckIcon filled={on} size={18} />
      <span className="bar-label">{word}</span>
    </button>
  )
}

/** Shares the page's link (what's open, as it's seen): the phone's share sheet, else the clipboard */
export function ShareButton({ title, what = 'hike', info }: { title: string; what?: string; info?: ShareInfo }) {
  const [note, setNote] = useState<string | null>(null)
  const sheet = hasShareSheet()
  const share = async () => {
    const done = await shareLink(`${title} · Walter`, siteLink(window.location.href), info)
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

/** Swaps the stage's start and end, beside them */
function SwapButton({ swapped, onSwap }: { swapped: boolean; onSwap: () => void }) {
  return (
    <button type="button" className="swap-ends" onClick={onSwap} aria-pressed={swapped} aria-label="Swap start and end"
      title={swapped ? 'Swap start and end: back to the usual direction' : 'Swap start and end: the stage the other way round'}>
      <SwapIcon />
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
