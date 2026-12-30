import { useMemo, type ReactNode } from 'react'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import type { Ride, RideAlong, RideFacts, RideKind, RideStage, RideTraffic, RideWay } from '../../data_providers/openstreetmap/api'
import type { RideAt } from '../../layers/sports'
import { FlyoverButton } from '../modes/flyover/FlyoverButton'
import { ModeBar } from '../modes/ModeBar'
import { ShareButton } from '../route/RoutePanel'
import { ElevationProfile } from '../sections/ElevationProfile'
import { Section } from '../sections/Section'
import { formatHours } from '../shared/format'
import { SheetBody, SheetFoot, SheetHead, SheetSummary } from '../shared/Sheet'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'
import { RideClosures, RideClosuresLine } from './RideClosures'
import { useRideClosures } from './closedRide'
import { rideStrips } from '../../sharing/rideShare'
import { shareDay } from '../../sharing/shareDay'
import { useRideWeather } from './useRideWeather'
import { HEAT, PACE, TRAFFIC_ABOUT, TRAFFIC_LABEL, WAY_LABEL, busiestText, rideColor, rideHours, rideLabel, rideLegs, rideOf, ridePage, rideSurfaces, rideTraffic, type Part } from './rideText'

type Props = {
  id: string // the route's: "cycling.1"
  stage: RideStage | null // the one of its stages open; null: the whole route
  day: string // the day picked, for its closures
  ride: Ride | null // null: loading, or failed
  error: string | null
  here: RideAt[] // every route where the map was clicked, this one too
  at: LonLat | null // where it is, for the shared picture
  onRide: (id: string) => void
  onStage: (nr: number | null) => void // null: the whole route
  onClose: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onPreview?: () => void // fly along it; no button without it
  dock: boolean // its mini dock (Flyover, Share): Navigation only
}

const metres = (m: number) => `${m.toLocaleString('de-CH')} m`
const about = (kind: RideKind, facts: RideFacts) => `~${formatHours(rideHours(kind, facts))}`

/** One of SchweizMobil's cycling, mountain bike or skating routes, or a stage of it, like a trail: its facts, the other routes
 *  on the road clicked, its profile, what it runs on and how busy its roads are; the whole route's stages, each opening in its place */
export function RidePanel({ id, stage, day, ride, error, here, at, onRide, onStage, onClose, onProfilePoint, onPreview, dock }: Props) {
  // Phone: a bottom sheet, opened as its summary card (ui/shared/Sheet.tsx)
  const [snap, setSnap] = useSheet(id, 'peek', 'ride') // the route's: another stage of it keeps the sheet as it is
  const { kind, number } = rideOf(id)!
  const closures = useRideClosures(kind, stage ?? ride, day)
  const part = stage ?? ride // what the panel is about
  const title = ride ? `${number} ${ride.name}` : (here.find((r) => r.id === id)?.title ?? `${rideLabel(kind)} ${number}`)
  const name = stage ? `${title}, stage ${stage.nr}: ${stage.from} → ${stage.to}` : title
  const stages = ride?.stages
  // for the shared picture; not a whole route's with stages: it takes days
  const { weather, hoursOn } = useRideWeather(stages && !stage ? null : part)
  const dayText = shareDay({ id: 'line', weather: weather && { run: '', dates: weather.dates, stages: { line: weather.weather } }, day, check: null, snowCm: null })
  return (
    <>
      <aside className={`panel ride-panel desk-sheet ${sheetClass(snap)}`} aria-live="polite">
        <SheetHead snap={snap} onSnap={setSnap} snaps={sheetLayout() ? undefined : ['peek', 'full']} onClose={onClose} closeLabel="Close details" what="route"
          summary={<SheetSummary swatch={rideColor(kind)} title={title} line={part ? `${stage ? `Stage ${stage.nr}` : rideLabel(kind)} · ${part.km} km · ${stages && !stage ? `${stages.length} stages` : about(kind, part)} · ↑${metres(part.ascent)}` : error ? 'Could not load its details' : 'Loading…'} extra={ride && <RideClosuresLine closures={closures} />} />} />
        <SheetBody>
          <p className="eyebrow">
            <span className="swatch" style={{ background: rideColor(kind) }} />
            {rideLabel(kind)}
            <a className="link-button schweizmobil-link" href={ridePage(kind, number)} target="_blank" rel="noreferrer" title="Open on schweizmobil.ch">
              <img className="schweizmobil-mark" src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />
              SchweizMobil ↗
            </a>
          </p>
          {stages && stage && (
            <nav className="neighbours" aria-label="Stages of the route">
              <Neighbour stage={stages[stages.indexOf(stage) - 1]} back onStage={onStage} />
              <button type="button" onClick={() => onStage(null)} title={`All ${stages.length} stages`}>Whole route</button>
              <Neighbour stage={stages[stages.indexOf(stage) + 1]} onStage={onStage} />
            </nav>
          )}
          <Section className="route-head" title={title}>
            {error && <p className="err">Could not load the route's details ({error}).</p>}
            {!ride && !error && <p className="muted">Loading…</p>}
            {ride && part && <Facts kind={kind} ride={ride} stage={stage} />}
            {ride && <RideClosures key={`${id}.${stage?.nr}`} closures={closures} day={day} />}
          </Section>
          {stages && !stage && (
            <Section title={`${stages.length} stages`}>
              <ul className="centre-list">
                {stages.map((s) => (
                  <li key={s.nr}>
                    <button type="button" className="ride-stage" onClick={() => onStage(s.nr)}>
                      {s.nr}. {s.from} → {s.to}
                      <span>{s.km} km · {about(kind, s)} · ↑{metres(s.ascent)} · ↓{metres(s.descent)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {here.length > 1 && (
            <Section title="Also on this road">
              <ul className="centre-list">
                {here.filter((r) => r.id !== id).map((r) => (
                  <li key={r.id}>
                    <button type="button" className="ride-other" onClick={() => onRide(r.id)}>
                      <span className="swatch" style={{ background: rideColor(rideOf(r.id)!.kind) }} />
                      {r.title}
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {part && <Along key={`${id}.${stage?.nr}`} kind={kind} ride={part} onPoint={onProfilePoint} />}
          {ride && (
            <p className="muted trail-note">
              Route and closures: © FEDRO / SchweizMobil. Heights: swissTLM3D © swisstopo.{part?.traffic && ' Traffic: © ARE, national traffic model 2023, an average day, not a count: more on a fine weekend.'} Time: our estimate without breaks, {PACE[kind].kmh} km/h on the flat plus an hour for every {PACE[kind].climb} m up.
            </p>
          )}
        </SheetBody>
        <SheetFoot snap={snap} onSnap={setSnap} what="route" />
      </aside>
      {part && dock && (
        <ModeBar mode="navigation" label="Route actions">
          {onPreview && <FlyoverButton onFlyover={onPreview} />}
          <ShareButton title={name} what={stage ? 'stage' : 'route'} info={{ title: name, type: rideLabel(kind), km: part.km, ...(stages && !stage ? { stages: stages.length } : { time_h: rideHours(kind, part) }), ascent: part.ascent, descent: part.descent, at, elevations: part.profile.elevations, strips: rideStrips(kind, part), day: dayText, hoursOn, hikingDay: day }} />
        </ModeBar>
      )}
    </>
  )
}

function Neighbour({ stage, back, onStage }: { stage?: RideStage; back?: boolean; onStage: Props['onStage'] }) {
  if (!stage) return null
  return (
    <button type="button" onClick={() => onStage(stage.nr)} title={`${stage.from} → ${stage.to}`}>
      {back ? `← Stage ${stage.nr}` : `Stage ${stage.nr} →`}
    </button>
  )
}

function Facts({ kind, ride, stage }: { kind: RideKind; ride: Ride; stage: RideStage | null }) {
  const part: RideFacts = stage ?? ride
  const traits = [`Fitness: ${ride.fitness}`, ride.technique && `technique: ${ride.technique}`, ride.oneway && 'one-way'].filter(Boolean)
  return (
    <>
      <p className="stage-line">{stage && <strong>Stage {stage.nr}: </strong>}{part.from === part.to ? `Round trip from ${part.from}` : `${part.from} → ${part.to}`}</p>
      <p className="muted ride-traits">{traits.join(' · ')}</p>
      <dl className="stats">
        <div>
          <dt>Length</dt>
          <dd>{part.km} km</dd>
        </div>
        {ride.stages && !stage ? (
          <div>
            <dt>Stages</dt>
            <dd>{ride.stages.length}</dd>
          </div>
        ) : (
          <div title="Estimated, without breaks">
            <dt>Time</dt>
            <dd>{about(kind, part)}</dd>
          </div>
        )}
        <div>
          <dt>Ascent</dt>
          <dd>↑{metres(part.ascent)}</dd>
        </div>
        <div>
          <dt>Descent</dt>
          <dd>↓{metres(part.descent)}</dd>
        </div>
      </dl>
    </>
  )
}

/** The route from its start to its end: its heights, and below them, on the same scale, what it runs on and how busy its roads are */
function Along({ kind, ride, onPoint }: { kind: RideKind; ride: RideAlong; onPoint: Props['onProfilePoint'] }) {
  const color = rideColor(kind)
  const legs = useMemo(() => rideLegs(ride), [ride])
  return (
    <>
      <Section title="Elevation">
        <ElevationProfile stepM={ride.profile.step_m} elevations={ride.profile.elevations} color={color} line={ride.line} onPoint={onPoint} legs={legs} />
      </Section>
      <Section title="Surface">
        <Strip runs={ride.ways} parts={rideSurfaces(ride)} label={WAY_LABEL} look={(way) => wayLook(way, color)} />
      </Section>
      {ride.traffic && (
        <Section title="Traffic">
          <Strip runs={ride.traffic.runs} parts={rideTraffic(ride.traffic)} label={TRAFFIC_LABEL} about={TRAFFIC_ABOUT} look={trafficLook}>
            {ride.traffic.busiest && <p className="muted ride-busiest">Busiest road: {busiestText(ride.traffic.busiest)}</p>}
          </Strip>
        </Section>
      )}
    </>
  )
}

type Look = { stroke: string; strokeWidth: number; strokeOpacity?: number; strokeDasharray?: string }
type StripProps<K extends string> = {
  runs: [kind: K, steps: number][]
  parts: Part<K>[]
  label: Record<K, string>
  about?: Record<K, string>
  look: (kind: K) => Look
  children?: ReactNode
}

/** A bar as wide as the profile's plot, so the same place is above, and the km and share of each kind on it */
function Strip<K extends string>({ runs, parts, label, about, look, children }: StripProps<K>) {
  const steps = runs.reduce((sum, [, n]) => sum + n, 0)
  const starts = runs.map((_, i) => runs.slice(0, i).reduce((sum, [, n]) => sum + n, 0))
  return (
    <>
      <svg className="ride-ways" height={10} aria-hidden>
        {runs.map(([kind, n], i) => (
          <line key={i} x1={`${(starts[i] / steps) * 100}%`} x2={`${((starts[i] + n) / steps) * 100}%`} y1={5} y2={5} {...look(kind)} />
        ))}
      </svg>
      <ul className="ride-surfaces">
        {parts.map(({ kind, km, share }) => (
          <li key={kind} title={about?.[kind]}>
            <svg width={28} height={10} aria-hidden>
              <line x1={0} x2={28} y1={5} y2={5} {...look(kind)} />
            </svg>
            {label[kind]}
            <span>{km} km{share && ` · ${share}`}</span>
          </li>
        ))}
      </ul>
      {children}
    </>
  )
}

/** By bus, train or lift: dashed, as the profile is there */
const carried = (color: string): Look => ({ stroke: color, strokeWidth: 1.5, strokeDasharray: '4 4' })

/** The rougher, the paler */
function wayLook(way: RideWay, color: string): Look {
  if (way === 'transport') return carried(color)
  if (way === 'unknown') return { stroke: 'var(--border)', strokeWidth: 8 }
  return { stroke: color, strokeWidth: 8, strokeOpacity: { paved: 1, unpaved: 0.55, singletrail: 0.25 }[way] }
}

/** Cold to hot; grey beside a road */
function trafficLook(traffic: RideTraffic): Look {
  if (traffic === 'transport') return carried('var(--muted)')
  if (traffic === 'beside') return { stroke: 'var(--muted)', strokeWidth: 3, strokeOpacity: 0.6 }
  return { stroke: HEAT[traffic], strokeWidth: 8 }
}
