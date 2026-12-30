import { useCallback, useEffect, useMemo, useState } from 'react'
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
import { FlyoverButton } from '../modes/flyover/FlyoverButton'
import { PanoramaButton } from '../panorama/PanoramaButton'
import { ModeBar } from '../modes/ModeBar'
import { SheetBody, SheetFoot, SheetHead, SheetSummary } from '../shared/Sheet'
import { TripSummary } from '../trip/TripSummary'
import { useOpenPlan } from '../trip/openPlan'
import { useNoTransit } from '../trip/useNoTransit'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'

type Props = {
  trail: TrailDetail | null
  loading: boolean
  error: string | null
  originName: string | null
  wxDay: string
  onWxDay?: (day: string) => void // a click on a forecast day makes it the hiking day
  lightTime: number | null // the hour picked in the dock, in minutes: marked in the forecast; null: its day
  wind: TrailWind | null // its wind over the hiking day; null: none (no forecast, or the activity has no wind)
  onClose: () => void
  onSettings: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onConnections: (data: Connections | null) => void // the stops, for the map
  onTrack: (track: TripTrack | null) => void // the picked connections' line, for the map
  onPreview?: () => void // Fly along it; no button without it
  panoramaOpen?: boolean
  onPanorama?: () => void // the Panorama, from a point picked on the map; no button without it
  dock: boolean // the trail's mini dock (share, flyover) above the layer dock: Navigation only
}

/** A ski trail or sledge run, like a stage: its facts, profile, weather and the day there by public transport */
export function TrailPanel({ trail, loading, error, originName, wxDay, onWxDay, lightTime, wind, onClose, onSettings, onProfilePoint, onConnections, onTrack, onPreview, panoramaOpen = false, onPanorama, dock }: Props) {
  // Phone: a bottom sheet, opened as its summary card (ui/shared/Sheet.tsx)
  const [snap, setSnap] = useSheet(trail?.id, 'peek', 'trail')
  const openPlan = useOpenPlan()
  const points = trail ? (trail.geometry.coordinates.flat(trail.geometry.type === 'LineString' ? 0 : 1) as LonLat[]) : []
  const plan = trail && openPlan?.key === `trail:${trail.id}` ? openPlan.plan : null
  return (
    <>
      <aside className={`panel trail-panel desk-sheet ${sheetClass(snap)}`} aria-live="polite">
        <SheetHead snap={snap} onSnap={setSnap} snaps={sheetLayout() ? undefined : ['peek', 'full']} onClose={onClose} closeLabel="Close details" what="trail"
          summary={trail ? (
            <SheetSummary swatch={TRAIL_COLOR[trail.kind]} title={trail.name}
              line={[KIND_LABEL[trail.kind], `${trail.km} km`, formatHours(trail.time_h), trail.ascent !== undefined && `↑${trail.ascent.toLocaleString('de-CH')} m`].filter(Boolean).join(' · ')}
              extra={<TripSummary planKey={`trail:${trail.id}`} day={wxDay} conditions={(day) => [day === wxDay && wind && `💨 ${wind.gust} km/h`]} />} />
          ) : error ? <SheetSummary title="Could not load the trail" line={error} /> : loading && <SheetSummary title="Loading…" line={null} />} />
        <SheetBody>
          {error && <p className="err">Could not load the trail ({error}).</p>}
          {!trail && loading && <p className="muted">Loading…</p>}
          {trail && <Details trail={trail} originName={originName} wxDay={wxDay} onWxDay={onWxDay} lightTime={lightTime} wind={wind} onSettings={onSettings} onProfilePoint={onProfilePoint} onConnections={onConnections} onTrack={onTrack} />}
        </SheetBody>
        <SheetFoot snap={snap} onSnap={setSnap} what="trail" />
      </aside>
      {trail && dock && (
        <ModeBar mode="navigation" label="Trail actions">
          <ShareButton
            title={trail.name}
            what={trail.kind === 'ski' ? 'ski trail' : 'sledge run'}
            info={{ title: trail.name, km: trail.km, time_h: trail.time_h, ascent: trail.ascent, descent: trail.descent, plan, planKey: `trail:${trail.id}`, at: points[points.length >> 1], elevations: trail.profile?.elevations }}
          />
          {onPreview && <FlyoverButton onFlyover={onPreview} />}
          {onPanorama && <PanoramaButton open={panoramaOpen} onPanorama={onPanorama} />}
        </ModeBar>
      )}
    </>
  )
}

function Details({ trail, originName, wxDay, onWxDay, lightTime, wind, onSettings, onProfilePoint, onConnections, onTrack }: Omit<Props, 'trail' | 'loading' | 'error' | 'onClose' | 'onPreview' | 'panoramaOpen' | 'onPanorama' | 'dock'> & { trail: TrailDetail }) {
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
      <DayOut trail={trail} originName={originName} wxDay={wxDay} onWxDay={onWxDay} lightTime={lightTime} onSettings={onSettings} onConnections={onConnections} onTrack={onTrack} />
      <p className="muted trail-note">
        Trail: © OpenStreetMap contributors. Heights: swissALTI3D © swisstopo. Routes: SchweizMobil via Switzerland Tourism (CC BY-SA). Time: skiing at 8 km/h (10 skating) plus 600 m an hour up; a sledge run walked up (DIN 33466) and ridden down at
        15 km/h. Whether it's groomed or open today: ask the resort.
      </p>
    </>
  )
}

function DayOut({ trail, originName, wxDay, onWxDay, lightTime, onSettings, onConnections, onTrack }: Pick<Props, 'originName' | 'wxDay' | 'onWxDay' | 'lightTime' | 'onSettings' | 'onConnections' | 'onTrack'> & { trail: TrailDetail }) {
  const noTransit = useNoTransit()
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
      {weather && <WeatherSection weather={weather.weather} dates={weather.dates} highlight={wxDay} onDay={onWxDay} time={lightTime} />}
      {!originName && !noTransit && <StationHint onSettings={onSettings} />}
      {(originName || noTransit) && (
        <TripPlanner
          planKey={`trail:${trail.id}`}
          hike={{ from_name: stops?.start_stop?.name ?? 'the trail', to_name: stops?.end_stop?.name ?? 'the trail', km: trail.km, ascent: trail.ascent ?? 0, descent: trail.descent ?? 0, time_h: trail.time_h, name: trail.name, activity: trail.kind === 'ski' ? 'Skiing' : 'Sledging' }}
          color={TRAIL_COLOR[trail.kind]}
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
