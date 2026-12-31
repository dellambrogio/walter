import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { TrailDetail } from '../../data_providers/openstreetmap/api'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { formatHours } from '../shared/format'
import { ElevationProfile } from '../sections/ElevationProfile'
import { TrailStatus } from '../route/RoutePanel'
import { fetchTrailRoutes, type XcRoute } from '../../data_providers/myswitzerland/api'
import { KIND_LABEL, STYLE_LABEL, TRAIL_COLOR } from './trailText'
import { FlyoverIcon } from '../modes/flyover/FlyoverButton'
import { PanoramaIcon } from '../panorama/PanoramaButton'
import { trailWay, type PlannedWay } from '../mobile/plannedWay'
import { Known, Share, WayCard } from '../mobile/WayCard'
import { siteLink } from '../shared/deeplink'

type Props = {
  trail: TrailDetail | null
  loading: boolean
  error: string | null
  onClose: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onPreview?: () => void // Fly along it; no button without it
  panoramaOpen?: boolean
  onPanorama?: () => void // the Panorama, from a point picked on the map; no button without it
  planned: string | null // the key of what's being planned
  onPlan: (way: PlannedWay) => void
  dock: boolean // it shows: Navigation only
}

const metres = (m: number) => `${m.toLocaleString('de-CH')} m`

/** A ski trail or sledge run, in a hike's card: its figures; whole, its status and profile. No weather nor trains: those are the Plan's matter */
export function TrailPanel({ trail, loading, error, onClose, onProfilePoint, onPreview, panoramaOpen = false, onPanorama, planned, onPlan, dock }: Props) {
  const points = trail ? (trail.geometry.coordinates.flat(trail.geometry.type === 'LineString' ? 0 : 1) as LonLat[]) : []
  const what = trail?.kind === 'sledge' ? 'sledge run' : 'ski trail'
  const kind = trail && [KIND_LABEL[trail.kind], trail.shape === 'loop' ? 'a loop' : trail.shape === 'network' ? 'a network of trails' : trail.operator].filter(Boolean).join(' · ')
  return (
    <div className="m-shell" hidden={!dock}>
      <WayCard id={trail?.id ?? null} what={what} className="way-card" title={trail?.name ?? null} onClose={onClose}
        line={trail && <><span className="swatch" style={{ background: TRAIL_COLOR[trail.kind] }} /> {kind}</>}
        says={(error || loading) && <p className="m-empty" role="status">{error ? `The trail couldn’t be loaded (${error}).` : 'Loading…'}</p>}
        facts={trail ? facts(trail) : []}
        main={trail ? { label: planned === `trail:${trail.id}` ? 'Back to the plan' : `Plan this ${what}`, onClick: () => onPlan(trailWay(trail)) } : undefined}
        buttons={(open) => trail && (
          <>
            <Share key={trail.id} what={what} title={trail.name} url={() => siteLink(window.location.href)}
              info={{ title: trail.name, km: trail.km, time_h: trail.time_h, ascent: trail.ascent, descent: trail.descent, at: points[points.length >> 1], elevations: trail.profile?.elevations }} />
            {onPreview && <button type="button" className="m-second" onClick={onPreview}><FlyoverIcon />Fly along it</button>}
            {(open || !onPreview) && onPanorama && <button type="button" className="m-second" aria-pressed={panoramaOpen} title="The view from a point on the map" onClick={onPanorama}><PanoramaIcon />{panoramaOpen ? 'Close panorama' : 'Panorama'}</button>}
          </>
        )}>
        {trail && <Details trail={trail} onProfilePoint={onProfilePoint} />}
      </WayCard>
    </div>
  )
}

/** A sledge run's time is walking up and riding down; without a profile, where it lies in place of its climbs */
function facts(trail: TrailDetail): [string, string][] {
  const { ascent, descent, low_m, top_m } = trail
  return [
    [trail.kind === 'sledge' ? 'up and down' : 'skiing', formatHours(trail.time_h)],
    ['long', `${trail.km} km`],
    ...(ascent !== undefined && descent !== undefined
      ? [['up', metres(ascent)], ['down', metres(descent)]] as [string, string][]
      : low_m !== undefined && top_m !== undefined ? [['high', `${low_m.toLocaleString('de-CH')}–${metres(top_m)}`]] as [string, string][] : []),
  ]
}


function Details({ trail, onProfilePoint }: Pick<Props, 'onProfilePoint'> & { trail: TrailDetail }) {
  const line = useMemo(() => (trail.geometry.type === 'LineString' ? trail.geometry.coordinates : null), [trail.geometry])
  const rows: [string, ReactNode][] = [
    ...(trail.difficulty ? [['Difficulty', trail.difficulty]] as [string, string][] : []),
    ...(trail.style ? [['Style', STYLE_LABEL[trail.style]]] as [string, string][] : []),
    ...(trail.steepest !== undefined ? [['Steepest', `${trail.steepest} %`]] as [string, string][] : []),
    ...(trail.lit ? [['In the evening', 'lit']] as [string, string][] : []),
    ...(trail.oneway ? [['Direction', 'one-way']] as [string, string][] : []),
    ...(trail.operator ? [['Run by', trail.operator]] as [string, string][] : []),
  ]
  return (
    <>
      {trail.kind === 'ski' && <RouteStatus trailId={trail.id} />}
      {trail.shape === 'network' && <p className="muted">A network of trails: its length is all of them; pick your own way round.</p>}
      {trail.profile && trail.profile.elevations.length > 1 && (
        <section>
          <h3>Profile</h3>
          <ElevationProfile stepM={trail.profile.step_m} elevations={trail.profile.elevations} color={TRAIL_COLOR[trail.kind]} line={line ?? undefined} onPoint={onProfilePoint} />
        </section>
      )}
      {rows.length > 0 && <Known rows={rows} />}
      {trail.website && <div className="m-grid m-links"><a className="m-second" href={trail.website} target="_blank" rel="noreferrer">Website ↗</a></div>}
      <p className="muted trail-note">
        {!trail.named && 'No name in OpenStreetMap: named after the nearest station. '}
        Trail: © OpenStreetMap contributors. Heights: swissALTI3D © swisstopo. Routes: SchweizMobil via Switzerland Tourism (CC BY-SA). Time: skiing at 8 km/h (10 skating) plus 600 m an hour up; a sledge run walked up (DIN 33466) and ridden down at
        15 km/h. Whether it's groomed or open today: ask the resort.
      </p>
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
