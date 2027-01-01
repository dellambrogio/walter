import { useMemo, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { toLv95, type LonLat } from '../../data_providers/swisstopo/geo'
import type { Ride, RideAlong, RideFacts, RideKind, RideStage, RideTraffic, RideWay } from '../../data_providers/openstreetmap/api'
import type { RideAt } from '../../layers/sports'
import { FlyoverIcon } from '../modes/flyover/FlyoverButton'
import { rideWay, type PlannedWay } from '../../selection/plannedWay'
import { nextLabel } from '../../selection/useSelectedHike'
import { SwapButton } from '../mobile/SwapButton'
import { Done, Favourite, Known, Share, WayCard } from '../mobile/WayCard'
import { ElevationProfile } from '../sections/ElevationProfile'
import { formatHours } from '../shared/format'
import { CheckIcon } from '../shared/CheckIcon'
import { StarIcon } from '../shared/StarIcon'
import { siteLink } from '../shared/deeplink'
import { RideClosures, RideClosuresLine } from './RideClosures'
import { useRideClosures } from './closedRide'
import { pictureFigures } from '../../sharing/share'
import { doneWord } from './useRideMarks'
import { ridePage } from '../../xlinks/swissmobility'
import { HEAT, PACE, TRAFFIC_ABOUT, TRAFFIC_LABEL, WAY_LABEL, busiestText, rideColor, rideHours, rideLabel, rideLegs, rideOf, rideSurfaces, rideTraffic, type Part } from './rideText'

type Props = {
  id: string // the route's: "cycling.1"
  stage: RideStage | null // the one of its stages open; null: the whole route
  back: boolean // the stage, or the route of one, from its end to its start
  onSwap: () => void
  day: string // the day picked, else today, for its closures
  favourites: ReadonlySet<string> // the starred routes and stages
  onFavourite: (id: string, on: boolean) => void
  done: ReadonlySet<string> // those marked as ridden
  onDone: (id: string, on: boolean) => void
  ride: Ride | null // null: loading, or failed
  error: string | null
  here: RideAt[] // every route where the map was clicked, this one too
  onRide: (id: string) => void
  onStage: (nr: number | null) => void // null: the whole route
  onClose: () => void
  onProfilePoint: (point: LonLat | null) => void // the spot hovered in the elevation profile, for the map
  onPreview?: () => void // fly along it; no button without it
  selectedDay: string // '' without: for what the button to the Plan says
  onPlan: (way: PlannedWay) => void
  dock: boolean // it shows: Navigation only
}

const metres = (m: number) => `${m.toLocaleString('de-CH')} m`
const about = (kind: RideKind, facts: RideFacts) => `~${formatHours(rideHours(kind, facts))}`

/** One of SchweizMobil's cycling, mountain bike or skating routes, or a stage of it, in a hike's card: its figures; whole, what's closed, the
 *  whole route's stages, each opening in its place, its profile, what it runs on and how busy its roads are. No weather nor trains: those are the Plan's matter */
export function RidePanel({ id, stage, back, onSwap, day, favourites, onFavourite, done, onDone, ride, error, here, onRide, onStage, onClose, onProfilePoint, onPreview, selectedDay, onPlan, dock }: Props) {
  const { kind, number } = rideOf(id)!
  const closures = useRideClosures(kind, stage ?? ride, day)
  const part = stage ?? ride // what the card is about
  const routeName = ride ? `${number} ${ride.name}` : (here.find((r) => r.id === id)?.title ?? `${rideLabel(kind)} ${number}`)
  const name = stage ? `${routeName}, stage ${stage.nr}: ${stage.from} → ${stage.to}` : routeName
  const stages = ride?.stages
  const way = useMemo(() => ride && rideWay(id, ride, stage, back), [id, ride, stage, back]) // to plan; not a route of several days
  const own = stage ? `${id}.${stage.nr}` : id // the stage's, or the route's
  const word = doneWord(kind)
  const figuresOf = (part: Ride | RideStage) => ({ type: rideLabel(kind), km: part.km, ...(stages && !stage ? { stages: stages.length } : { time_h: rideHours(kind, part) }), ascent: part.ascent, descent: part.descent })
  const others = here.filter((r) => r.id !== id)
  const otherRoutes = others.length > 0 && (
    <section>
      <h3>Also on this road</h3>
      <ul className="m-menu">
        {others.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onRide(r.id)}>
              <span className="swatch" style={{ background: rideColor(rideOf(r.id)!.kind) }} />
              <span className="m-row-name">{r.title}</span>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <div className="m-shell" hidden={!dock}>
      <WayCard id={part ? id : null} page={own} what={stage ? 'stage' : 'route'} className="way-card" done={done.has(own) ? word : undefined} onClose={onClose}
        title={stage ? `${stage.from} → ${stage.to}` : routeName}
        line={<><span className="swatch" style={{ background: rideColor(kind) }} /> {stage && stages ? `${routeName}, stage ${stage.nr} of ${stages.length}` : `${rideLabel(kind)}${part ? ` · ${part.from === part.to ? `round trip from ${part.from}` : `${part.from} → ${part.to}`}` : ''}`}</>}
        says={<><p className="m-empty" role="status">{error ? `The route couldn’t be loaded (${error}).` : 'Loading…'}</p>{error && otherRoutes}</>}
        beside={way?.swap && <SwapButton stage={{ ...way.outing, swapped: back }} onSwap={onSwap} />}
        facts={part ? [
          stages && !stage ? ['stages', String(stages.length)] : [kind === 'skating' ? 'skating' : 'riding', about(kind, part)],
          ['long', `${part.km} km`], ['up', metres(part.ascent)], ['down', metres(part.descent)],
        ] : []}
        note={<RideClosuresLine closures={closures} />}
        main={stages && !stage ? { label: `See the ${stages.length} stages` } : way ? { label: nextLabel(selectedDay), onClick: () => onPlan(way) } : undefined}
        buttons={(open) => part && (
          <>
            {onPreview && <button type="button" className="m-second" onClick={onPreview}><FlyoverIcon key={own} />Fly along it</button>}
            <Share key={own} what={stage ? 'stage' : 'route'} url={() => siteLink(window.location.href)}
              info={{ title: name, ...figuresOf(part) }}
              picture={() => ({ ...pictureFigures(figuresOf(part), true), title: stage ? `${stage.from} → ${stage.to}` : routeName, color: rideColor(kind), lines: [part.line.map((p) => toLv95(p))], winter: false, elevations: part.profile.elevations })} />
            {open && <Done on={done.has(own)} word={word} onChange={(on) => onDone(own, on)} />}
            {(open || !onPreview) && <Favourite on={favourites.has(own)} onChange={(on) => onFavourite(own, on)} />}
          </>
        )}>
        {ride && part && (
          <>
            {stages && stage && (
              <nav className="way-stages" aria-label="Stages of the route">
                <Neighbour stage={stages[stages.findIndex((s) => s.nr === stage.nr) - 1]} back onStage={onStage} />
                <button type="button" className="m-second" onClick={() => onStage(null)}>All stages</button>
                <Neighbour stage={stages[stages.findIndex((s) => s.nr === stage.nr) + 1]} onStage={onStage} />
              </nav>
            )}
            <RideClosures key={`${own} closures`} closures={closures} day={day} />
            {stages && !stage && (
              <section data-main>
                <h3>{stages.length} stages</h3>
                <ul className="m-menu">
                  {stages.map((s) => (
                    <li key={s.nr}>
                      <button type="button" onClick={() => onStage(s.nr)}>
                        <span className="m-row-name">
                          {favourites.has(`${id}.${s.nr}`) && <i className="result-star" title="Favourite"><StarIcon filled size={13} /></i>}
                          {done.has(`${id}.${s.nr}`) && <i className="result-star" title={word}><CheckIcon filled size={13} /></i>}
                          {s.nr}. {s.from} → {s.to}
                          <small>{about(kind, s)} · {s.km} km · ↑ {metres(s.ascent)}</small>
                        </span>
                        <ChevronRight size={20} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <Along key={own} kind={kind} ride={part} onPoint={onProfilePoint} />
            <Known rows={[...(ride.technique ? [['Technique', ride.technique] as [string, string]] : []), ['Fitness', ride.fitness], ...(ride.oneway ? [['Direction', 'one-way'] as [string, string]] : [])]} />
            {otherRoutes}
            <div className="m-grid m-links">
              <a className="m-second" href={ridePage(kind, number)} target="_blank" rel="noreferrer"><img className="schweizmobil-mark" src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />SchweizMobil ↗</a>
            </div>
            <p className="muted trail-note">
              Route and closures: © FEDRO / SchweizMobil. Heights: swissTLM3D © swisstopo.{part.traffic && ' Traffic: © ARE, national traffic model 2023, an average day, not a count: more on a fine weekend.'} Time: our estimate without breaks, {PACE[kind].kmh} km/h on the flat plus an hour for every {PACE[kind].climb} m up.
            </p>
          </>
        )}
      </WayCard>
    </div>
  )
}

function Neighbour({ stage, back, onStage }: { stage?: RideStage; back?: boolean; onStage: Props['onStage'] }) {
  if (!stage) return null
  return (
    <button type="button" className="m-second" title={`${stage.from} → ${stage.to}`} onClick={() => onStage(stage.nr)}>
      {back ? `← Stage ${stage.nr}` : `Stage ${stage.nr} →`}
    </button>
  )
}

/** The route from its start to its end: its heights, and below them, on the same scale, what it runs on and how busy its roads are */
function Along({ kind, ride, onPoint }: { kind: RideKind; ride: RideAlong; onPoint: Props['onProfilePoint'] }) {
  const color = rideColor(kind)
  const legs = useMemo(() => rideLegs(ride), [ride])
  return (
    <>
      <section>
        <h3>Profile</h3>
        <ElevationProfile stepM={ride.profile.step_m} elevations={ride.profile.elevations} color={color} line={ride.line} onPoint={onPoint} legs={legs} />
      </section>
      <section>
        <h3>Surface</h3>
        <Strip runs={ride.ways} parts={rideSurfaces(ride)} label={WAY_LABEL} look={(way) => wayLook(way, color)} />
      </section>
      {ride.traffic && (
        <section>
          <h3>Traffic</h3>
          <Strip runs={ride.traffic.runs} parts={rideTraffic(ride.traffic)} label={TRAFFIC_LABEL} about={TRAFFIC_ABOUT} look={trafficLook}>
            {ride.traffic.busiest && <p className="muted ride-busiest">Busiest road: {busiestText(ride.traffic.busiest)}</p>}
          </Strip>
        </section>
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
