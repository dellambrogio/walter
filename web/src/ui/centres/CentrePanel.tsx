// A cross-country centre (layers/centres.ts): what's there, its trails and routes, the webcam and the day's snow there.

import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { XcCentre } from '../../data_providers/myswitzerland/api'
import {
  fetchSnowGrid,
  fetchSnowIndex,
  snowAt,
  snowDay,
} from '../../data_providers/meteoswiss/api'
import { todayIso } from '../shared/dates'
import { Known, WayCard } from '../mobile/WayCard'
import { CENTRE_COLOR } from '../../layers/centres'

const SERVICE_LABEL = { food: 'somewhere to eat', toilets: 'toilets', parking: 'parking', changing: 'showers or changing rooms' } as const
const SNOW_REPORT = 'https://snow.myswitzerland.com/schneebericht/langlauf/'

type Props = {
  centre: XcCentre
  trailName: (id: string) => string | undefined // the trail's name, when the trails are loaded
  wxDay: string // '': no hiking day picked
  onTrail: (id: string) => void
  onClose: () => void
  dock: boolean // it shows: Navigation only
}

export function CentrePanel({ centre, trailName, wxDay, onTrail, onClose, dock }: Props) {
  const [lon, lat] = centre.point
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
  const services = (centre.services ?? []).map((s) => SERVICE_LABEL[s])
  const snowCm = snow?.day === wxDay ? snow.cm : null
  const { trails = [], routes = [], stop, webcam, website, rental } = centre
  const facts: [string, string][] = [
    ...(trails.length ? [[trails.length === 1 ? 'ski trail' : 'ski trails', String(trails.length)]] as [string, string][] : []),
    ...(snowCm !== null ? [['snow', `${snowCm} cm`]] as [string, string][] : []),
    ...(stop ? [['from the stop', `~${stop.walk_min} min`]] as [string, string][] : []),
  ]
  return (
    <div className="m-shell" hidden={!dock}>
      <WayCard id={centre.id} what="centre" className="way-card" title={centre.name} onClose={onClose}
        line={<><span className="swatch" style={{ background: CENTRE_COLOR }} /> Cross-country centre</>}
        facts={facts}
        buttons={() => (
          <>
            <a className="m-second" href={SNOW_REPORT} target="_blank" rel="noreferrer" title="Which trails are open and groomed">Snow report ↗</a>
            {webcam?.page && <a className="m-second" href={webcam.page} target="_blank" rel="noreferrer" title={webcam.name}>Webcam ↗</a>}
          </>
        )}>
        {trails.length > 0 && (
          <section>
            <h3>Ski trails</h3>
            <ul className="m-menu">
              {trails.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => onTrail(id)}><span className="m-row-name">{trailName(id) ?? 'Ski trail'}</span><ChevronRight size={20} aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {routes.length > 0 && (
          <section>
            <h3>SchweizMobil routes</h3>
            <ul className="m-menu">
              {routes.map((r) => {
                const name = <span className="m-row-name">{r.number && `${r.number} `}{r.name}{r.schweizmobil && ' ↗'}</span>
                return <li key={r.number ?? r.name}>{r.schweizmobil ? <a href={r.schweizmobil} target="_blank" rel="noreferrer">{name}</a> : <div>{name}</div>}</li>
              })}
            </ul>
          </section>
        )}
        <Known rows={[
          ...(stop ? [['Stop', stop.name]] as [string, string][] : []),
          ...(rental?.length ? [['Ski rental', rental.join(', ')]] as [string, string][] : []),
          ['Within 1 km', services.length ? services.join(', ') : 'nothing known in OpenStreetMap'],
          ...(centre.operator ? [['Run by', centre.operator]] as [string, string][] : []),
        ]} />
        {website && <div className="m-grid m-links"><a className="m-second" href={website} target="_blank" rel="noreferrer">Website ↗</a></div>}
        <p className="muted trail-note">
          Centre: where SchweizMobil's cross-country routes start (Switzerland Tourism, CC BY-SA), or a centre in OpenStreetMap; what's there: © OpenStreetMap
          contributors. Snow: MeteoSwiss model, ~1 km. Whether its trails are open and groomed today: the snow report, or ask the centre.
        </p>
      </WayCard>
    </div>
  )
}
