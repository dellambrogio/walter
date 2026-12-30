// A cross-country centre (layers/centres.ts): what's there, its trails and routes, the webcam, the day's weather,
// snow and wind there, and the day there by public transport from the start station.

import { useCallback, useEffect, useState } from 'react'
import type { XcCentre } from '../../data_providers/myswitzerland/api'
import { fetchLineConnections, type Connections } from '../../data_providers/sbb/api'
import {
  fetchLineWeather,
  fetchSnowGrid,
  fetchSnowIndex,
  snowAt,
  snowDay,
  trailWind,
  type LineWeather,
  type WindGrid,
} from '../../data_providers/meteoswiss/api'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { todayIso } from '../shared/dates'
import { Section } from '../sections/Section'
import { WeatherSection } from '../sections/WeatherSection'
import { StationHint } from '../route/RoutePanel'
import { useNoTransit } from '../trip/useNoTransit'
import { SheetBody, SheetFoot, SheetHead, SheetSummary } from '../shared/Sheet'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'
import { TripPlanner, type FetchConnections } from '../trip/TripPlanner'
import { WindSection } from '../trails/WindSection'
import { CENTRE_COLOR } from '../../layers/centres'

const SERVICE_LABEL = { food: 'somewhere to eat', toilets: 'toilets', parking: 'parking', changing: 'showers or changing rooms' } as const
/** A day at a centre, for the connections: there in the morning, back after this many hours */
const DAY_H = 3
const SNOW_REPORT = 'https://snow.myswitzerland.com/schneebericht/langlauf/'

type Props = {
  centre: XcCentre
  trailName: (id: string) => string | undefined // the trail's name, when the trails are loaded
  wxDay: string // '': no hiking day picked
  onWxDay?: (day: string) => void // a click on a forecast day makes it the hiking day
  lightTime: number | null // the hour picked in the dock, in minutes: marked in the forecast; null: its day
  wind: Map<number, WindGrid> | null // the hiking day's wind, by hour
  originName: string | null
  onTrail: (id: string) => void
  onClose: () => void
  onSettings: () => void
  onConnections: (data: Connections | null) => void
  onTrack: (track: TripTrack | null) => void
}

export function CentrePanel({ centre, trailName, wxDay, onWxDay, lightTime, wind, originName, onTrail, onClose, onSettings, onConnections, onTrack }: Props) {
  const noTransit = useNoTransit()
  const [lon, lat] = centre.point
  // Phone: a bottom sheet, opened as its summary card (ui/shared/Sheet.tsx)
  const [snap, setSnap] = useSheet(centre.id, 'peek', 'trail')
  const [weather, setWeather] = useState<LineWeather | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetchLineWeather([[lon, lat, 1200]], controller.signal)
      .then(setWeather)
      .catch(() => {}) // optional, as a trail's
    return () => controller.abort()
  }, [lon, lat])
  const [snow, setSnow] = useState<{ day: string; cm: number | null } | null>(null)
  useEffect(() => {
    let live = true
    fetchSnowIndex().then((index) => {
      const day = index && snowDay(index, wxDay || todayIso()) // no day picked: today
      if (!index || !day) return
      fetchSnowGrid(index, day)
        .then((grid) => live && setSnow({ day: wxDay, cm: snowAt(grid, lon, lat) }))
        .catch(() => {})
    })
    return () => {
      live = false
    }
  }, [lon, lat, wxDay])
  useEffect(() => () => onConnections(null), [onConnections])
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) => fetchLineConnections([lon, lat], [lon, lat], DAY_H, date, pauseMin, backAfter, signal),
    [lon, lat],
  )
  const changed = useCallback(
    (data: Connections | null) => {
      if (data) onConnections(data) // returns nothing: TripPlanner calls it as an effect
    },
    [onConnections],
  )
  const atCentre = wind ? trailWind(wind, [centre.point]) : null
  const there = [
    centre.rental?.length ? `ski rental (${centre.rental.join(', ')})` : null,
    ...(centre.services ?? []).map((s) => SERVICE_LABEL[s]),
  ].filter(Boolean)
  const snowCm = snow?.day === wxDay ? snow.cm : null

  return (
    <>
      <aside className={`panel trail-panel centre-panel desk-sheet ${sheetClass(snap)}`} aria-live="polite">
        <SheetHead snap={snap} onSnap={setSnap} snaps={sheetLayout() ? undefined : ['peek', 'full']} onClose={onClose} closeLabel="Close details" what="centre"
          summary={<SheetSummary swatch={CENTRE_COLOR} title={centre.name} line={centre.operator ? `Cross-country centre · ${centre.operator}` : 'Cross-country centre'} />} />
        <SheetBody>
          <p className="eyebrow">
            <span className="swatch" style={{ background: CENTRE_COLOR }} />
            Cross-country centre
          </p>
          <Section className="route-head" title={centre.name}>
            <p className="stage-line">{there.length ? `Within 1 km: ${there.join(', ')}` : 'Nothing known within 1 km in OpenStreetMap'}</p>
            {(centre.operator || centre.website) && (
              <p className="stage-line">
                {centre.operator}
                {centre.operator && centre.website && ' · '}
                {centre.website && (
                  <a href={centre.website} target="_blank" rel="noreferrer">
                    Website ↗
                  </a>
                )}
              </p>
            )}
            {centre.stop && (
              <p className="stage-line">
                🚆 {centre.stop.name}, ~{centre.stop.walk_min} min walk
              </p>
            )}
            {snowCm !== null && <p className="stage-line">Snow (MeteoSwiss model, ~1 km): {snowCm} cm</p>}
            <p className="stage-line">
              <a href={SNOW_REPORT} target="_blank" rel="noreferrer">
                Snow report: trails open and groomed ↗
              </a>
              {centre.webcam?.page && (
                <>
                  {' · '}
                  <a href={centre.webcam.page} target="_blank" rel="noreferrer">
                    Webcam{centre.webcam.name ? `: ${centre.webcam.name}` : ''} ↗
                  </a>
                </>
              )}
            </p>
          </Section>

          {!!centre.trails?.length && (
            <Section title={`Ski trails (${centre.trails.length})`}>
              <ul className="centre-list">
                {centre.trails.map((id) => (
                  <li key={id}>
                    <button className="link-button" onClick={() => onTrail(id)}>
                      {trailName(id) ?? 'Ski trail'}
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {!!centre.routes?.length && (
            <Section title="SchweizMobil routes">
              <ul className="centre-list">
                {centre.routes.map((r) => (
                  <li key={r.number ?? r.name}>
                    {r.number && <span className="muted">{r.number} </span>}
                    {r.schweizmobil ? (
                      <a href={r.schweizmobil} target="_blank" rel="noreferrer">
                        {r.name} ↗
                      </a>
                    ) : (
                      r.name
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {atCentre && <WindSection wind={atCentre} where="at the centre" />}
          {weather && <WeatherSection weather={weather.weather} dates={weather.dates} highlight={wxDay} onDay={onWxDay} time={lightTime} />}
          {!originName && !noTransit && <StationHint onSettings={onSettings} />}
          {(originName || noTransit) && (
            <TripPlanner
              planKey={`centre:${centre.id}`}
              hike={{ from_name: centre.stop?.name ?? centre.name, to_name: centre.stop?.name ?? centre.name, km: 0, ascent: 0, descent: 0, time_h: DAY_H, name: centre.name, activity: 'Skiing' }}
              color={CENTRE_COLOR}
              fetchConnections={connections}
              date={wxDay}
              originName={originName}
              onConnections={changed}
              onTrack={onTrack}
              weather={weather?.weather}
            />
          )}
          <p className="muted trail-note">
            Centre: where SchweizMobil's cross-country routes start (Switzerland Tourism, CC BY-SA), or a centre in OpenStreetMap; what's there: © OpenStreetMap
            contributors. Whether its trails are open and groomed today: the snow report, or ask the centre.
          </p>
        </SheetBody>
        <SheetFoot snap={snap} onSnap={setSnap} what="centre" />
      </aside>
    </>
  )
}
