import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { TrailDetail } from '../../data_providers/openstreetmap/api'
import { fetchLineConnections, type Connections } from '../../data_providers/sbb/api'
import { fetchLineWeather, type LineWeather } from '../../data_providers/meteoswiss/api'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { formatHours } from '../shared/format'
import { ElevationProfile } from '../sections/ElevationProfile'
import { Section } from '../sections/Section'
import { WeatherSection } from '../sections/WeatherSection'
import { ShareButton, StationHint, TrailStatus } from '../route/RoutePanel'
import { fetchTrailRoutes, type XcRoute } from '../../data_providers/myswitzerland/api'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { KIND_LABEL, STYLE_LABEL, TRAIL_COLOR, dayEnds } from './trailText'
import { WindSection } from './WindSection'
import type { TrailWind } from '../../data_providers/meteoswiss/api'
import { PreviewButton } from '../modes/preview/PreviewBar'

type Props = {
  trail: TrailDetail | null
  loading: boolean
  error: string | null
  originName: string | null
  wxDay: string
  wind: TrailWind | null // its wind over the hiking day; null: none (no forecast, or the preset has no wind)
  onClose: () => void
  onSettings: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onConnections: (data: Connections | null) => void // the stops, for the map
  onTrack: (track: TripTrack | null) => void // the picked connections' line, for the map
  onPreview?: () => void // Preview the day; no button without it
}

/** A ski trail or sledge run, like a stage: its facts, profile, weather and the day there by public transport */
export function TrailPanel({ trail, loading, error, originName, wxDay, wind, onClose, onSettings, onProfilePoint, onConnections, onTrack, onPreview }: Props) {
  // Phone: the bottom sheet folds down to a peek (the name) to show more map; another trail opens it full
  const [peek, setPeek] = useState(false)
  const [peekFor, setPeekFor] = useState(trail?.id)
  if (trail?.id !== peekFor) {
    setPeekFor(trail?.id)
    setPeek(false)
  }
  const dragY = useRef<number | null>(null)
  return (
    <aside className={`panel trail-panel${peek ? ' peek' : ''}`} aria-live="polite">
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
      <div className="panel-bar" role="toolbar" aria-label="Trail">
        {trail && <ShareButton title={trail.name} what={trail.kind === 'ski' ? 'ski trail' : 'sledge run'} />}
        {trail && onPreview && <PreviewButton onPreview={onPreview} />}
        <button className="close" onClick={onClose} aria-label="Close details" title="Close">
          ×
        </button>
      </div>
      {error && <p className="err">Could not load the trail ({error}).</p>}
      {!trail && loading && <p className="muted">Loading…</p>}
      {trail && <Details trail={trail} originName={originName} wxDay={wxDay} wind={wind} onSettings={onSettings} onProfilePoint={onProfilePoint} onConnections={onConnections} onTrack={onTrack} />}
    </aside>
  )
}

function Details({ trail, originName, wxDay, wind, onSettings, onProfilePoint, onConnections, onTrack }: Omit<Props, 'trail' | 'loading' | 'error' | 'onClose' | 'onPreview'> & { trail: TrailDetail }) {
  const color = TRAIL_COLOR[trail.kind]
  const line = useMemo(() => (trail.geometry.type === 'LineString' ? trail.geometry.coordinates : null), [trail.geometry])
  const drop = trail.top_m !== undefined && trail.low_m !== undefined ? trail.top_m - trail.low_m : null
  const traits = [
    trail.difficulty,
    trail.style && STYLE_LABEL[trail.style],
    trail.lit && 'lit in the evening',
    trail.oneway && 'one-way',
    trail.shape === 'loop' && 'a loop',
    trail.shape === 'network' && 'a network of trails',
  ].filter(Boolean)
  return (
    <>
      <p className="eyebrow">
        <span className="swatch" style={{ background: color }} />
        {KIND_LABEL[trail.kind]}
        {trail.operator && <span> · {trail.operator}</span>}
        {trail.website && (
          <a className="link-button" href={trail.website} target="_blank" rel="noreferrer">
            Website ↗
          </a>
        )}
      </p>
      <Section className="route-head" title={trail.name}>
        {traits.length > 0 && <p className="stage-line">{traits.join(' · ')}</p>}
        <dl className="stats">
          <div>
            <dt>Length</dt>
            <dd>{trail.km} km</dd>
          </div>
          <div title={trail.kind === 'sledge' ? 'Walking up and riding down' : trail.shape === 'network' ? 'Every trail of the network once' : undefined}>
            <dt>Time</dt>
            <dd>{formatHours(trail.time_h)}</dd>
          </div>
          {trail.ascent !== undefined && trail.descent !== undefined ? (
            <>
              <div>
                <dt>Ascent</dt>
                <dd>↑{trail.ascent.toLocaleString('de-CH')} m</dd>
              </div>
              <div>
                <dt>Descent</dt>
                <dd>↓{trail.descent.toLocaleString('de-CH')} m</dd>
              </div>
            </>
          ) : (
            drop !== null && (
              <div title="Between its lowest and highest point">
                <dt>Heights</dt>
                <dd>
                  {trail.low_m!.toLocaleString('de-CH')}–{trail.top_m!.toLocaleString('de-CH')} m
                </dd>
              </div>
            )
          )}
          {trail.steepest !== undefined && (
            <div title={trail.slope !== undefined ? `On average ${trail.slope} %` : undefined}>
              <dt>Steepest</dt>
              <dd>{trail.steepest} %</dd>
            </div>
          )}
        </dl>
        {trail.kind === 'ski' && <RouteStatus trailId={trail.id} />}
        {!trail.named && <p className="muted">No name in OpenStreetMap: named after the nearest station.</p>}
        {trail.shape === 'network' && <p className="muted">A network of trails: its length is all of them; pick your own way round.</p>}
      </Section>

      {trail.profile && trail.profile.elevations.length > 1 && (
        <Section title="Elevation">
          <ElevationProfile stepM={trail.profile.step_m} elevations={trail.profile.elevations} color={color} line={line ?? undefined} onPoint={onProfilePoint} />
        </Section>
      )}

      {wind && <WindSection wind={wind} />}
      <DayOut trail={trail} originName={originName} wxDay={wxDay} onSettings={onSettings} onConnections={onConnections} onTrack={onTrack} />
      <p className="muted trail-note">
        Trail: © OpenStreetMap contributors. Heights: swissALTI3D © swisstopo. Routes: SchweizMobil via Switzerland Tourism (CC BY-SA). Time: skiing at 8 km/h (10 skating) plus 600 m an hour up; a sledge run walked up (DIN 33466) and ridden down at
        15 km/h. Whether it's groomed or open today: ask the resort.
      </p>
    </>
  )
}

function DayOut({ trail, originName, wxDay, onSettings, onConnections, onTrack }: Pick<Props, 'originName' | 'wxDay' | 'onSettings' | 'onConnections' | 'onTrack'> & { trail: TrailDetail }) {
  const [weather, setWeather] = useState<LineWeather | null>(null)
  useEffect(() => {
    // the weather along it, at about its middle height (the line's heights aren't in the file, only its profile)
    const z = trail.top_m !== undefined && trail.low_m !== undefined ? (trail.top_m + trail.low_m) / 2 : 1000
    const points = trail.geometry.type === 'LineString' ? trail.geometry.coordinates : [trail.point]
    const controller = new AbortController()
    fetchLineWeather(points.map(([lon, lat]) => [lon, lat, z] as [number, number, number]), controller.signal)
      .then(setWeather)
      .catch(() => {}) // optional, like the stages' forecast
    return () => controller.abort()
  }, [trail])
  useEffect(() => () => onConnections(null), [onConnections]) // the stops leave the map with the panel

  const [stops, setStops] = useState<Pick<Connections, 'start_stop' | 'end_stop'> | null>(null)
  const changed = useCallback(
    (data: Connections | null) => {
      // stops don't change with the day: keep the last ones while another day is asked
      if (!data) return
      setStops(data)
      onConnections(data)
    },
    [onConnections],
  )
  const [[startLon, startLat], [endLon, endLat]] = dayEnds(trail)
  const timeH = trail.time_h
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) => fetchLineConnections([startLon, startLat], [endLon, endLat], timeH, date, pauseMin, backAfter, signal),
    [startLon, startLat, endLon, endLat, timeH],
  )
  return (
    <>
      {weather && <WeatherSection weather={weather.weather} dates={weather.dates} highlight={wxDay} />}
      {!originName && <StationHint onSettings={onSettings} />}
      {originName && (
        <TripPlanner
          planKey={`trail:${trail.id}`}
          hike={{ from_name: stops?.start_stop?.name ?? 'the trail', to_name: stops?.end_stop?.name ?? 'the trail', km: trail.km, ascent: trail.ascent ?? 0, descent: trail.descent ?? 0, time_h: trail.time_h, name: trail.name, activity: trail.kind === 'ski' ? 'Skiing' : 'Sledging' }}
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

/** The SchweizMobil cross-country routes a ski trail is on, with the first one's status today as its resort reports it
 *  (SchweizMobil's snow report); nothing for a trail on none */
function RouteStatus({ trailId }: { trailId: string }) {
  const [routes, setRoutes] = useState<{ for: string; routes: XcRoute[] } | null>(null)
  useEffect(() => {
    let live = true
    fetchTrailRoutes(trailId).then((found) => live && setRoutes({ for: trailId, routes: found }))
    return () => {
      live = false
    }
  }, [trailId])
  const found = routes?.for === trailId ? routes.routes : []
  const numbered = found.find((r) => r.number)
  if (!found.length) return null
  return (
    <>
      <p className="stage-line">
        SchweizMobil:{' '}
        {found.map((r, i) => (
          <span key={r.number ?? r.name}>
            {i > 0 && ', '}
            {r.schweizmobil ? (
              <a href={r.schweizmobil} target="_blank" rel="noreferrer">
                {r.number ? `${r.number} ` : ''}
                {r.name} ↗
              </a>
            ) : (
              r.name
            )}
          </span>
        ))}
      </p>
      {numbered?.number && <TrailStatus land="crosscountry" number={numbered.number} />}
    </>
  )
}
