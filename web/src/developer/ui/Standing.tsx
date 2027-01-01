// The elements that stand against the window (the tabs, the cards, the sheets…), each alone in a frame of the gallery
// (Gallery.tsx) at ?ui=<id>: together on one page they'd make room for one another, as in the app.
// What's picked here stays here: the plan, the favourites and the filters are not the visitor's.

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchWeather } from '../../data_providers/meteoswiss/api'
import type { Weather } from '../../data_providers/meteoswiss/types'
import { fetchRide, fetchTrail, fetchTrailRows, type Ride, type TrailDetail } from '../../data_providers/openstreetmap/api'
import { fetchStage, fetchStages, swapStage, type StageDetail, type StageSummary } from '../../data_providers/swissmobility/api'
import { toWgs84, type LonLat } from '../../data_providers/swisstopo/geo'
import type { TrailRoute } from '../../data_providers/swisstopo/types'
import type { LayerChoice } from '../../layers/overlays'
import type { Webcam } from '../../layers/webcams'
import { drawnWay, hikeWay, type PlannedWay } from '../../selection/plannedWay'
import type { PlanStep } from '../../selection/useSelectedHike'
import type { PlanLunch, Travel } from '../../selection/useSelectedTravel'
import { loadOrigin, type Origin } from '../../storage/store'
import { BUILT_IN, type Activity } from '../../ui/activities/activities'
import { CentrePanel } from '../../ui/centres/CentrePanel'
import { FirstVisit } from '../../ui/mobile/FirstVisit'
import { HikeCard } from '../../ui/mobile/HikeCard'
import { LayersSheet } from '../../ui/mobile/LayersSheet'
import { useMapWeather, weatherDays, type MapWeatherChoice } from '../../ui/mobile/mapWeather'
import { MobileShell } from '../../ui/mobile/MobileShell'
import { MyHikesPanel } from '../../ui/my-hikes/MyHikesPanel'
import { Notifications } from '../../ui/notification/Notifications'
import { useNotice } from '../../ui/notification/notifications'
import { Carousel } from '../../ui/panels/Carousel'
import { ClosurePanel } from '../../ui/panels/ClosurePanel'
import { PlacePanel } from '../../ui/panels/PlacePanel'
import { ViewpointPanel } from '../../ui/panels/ViewpointPanel'
import { WebcamCarousel } from '../../ui/panels/WebcamCarousel'
import { WebcamPanel } from '../../ui/panels/WebcamPanel'
import { TurnButtons } from '../../ui/panorama/TurnButtons'
import { RidePanel } from '../../ui/rides/RidePanel'
import { DEFAULT_FILTERS, matches } from '../../ui/search/filters'
import { hikeParts } from '../../ui/search/filterText'
import { HikeFilters } from '../../ui/search/HikeFilters'
import { useHikePresets } from '../../ui/search/presets'
import { todayIso } from '../../ui/shared/dates'
import { DEFAULT_LEVELS } from '../../ui/shared/levels'
import { splashReached } from '../../ui/shared/splash'
import { TrailPanel } from '../../ui/trails/TrailPanel'
import { CENTRE, CLOSURES, HIKES, PLACE, SKY, WEBCAM, WEBCAMS } from './samples'

export const STAGE = '1.11' // Via Alpina, Grindelwald – Lauterbrunnen
const RIDE = 'cycling.1' // the Rhone Route
const none = () => {}
const NONE: ReadonlySet<string> = new Set()
const HIKING = BUILT_IN[0]

/** What a file of the bundle holds: null until it's there; error: it can't be loaded */
function useLoaded<T>(load: () => Promise<T>): { data: T | null; error: string | null } {
  const [found, setFound] = useState<{ data: T | null; error: string | null }>({ data: null, error: null })
  const [once] = useState(() => load)
  useEffect(() => {
    let live = true
    once().then((data) => live && setFound({ data, error: null }), (e: Error) => live && setFound({ data: null, error: e.message }))
    return () => {
      live = false
    }
  }, [once])
  return found
}

type Tab = 'Explore' | 'Weather' | 'Hikes' | 'Plan'

/** The whole frame, without the map: there's nothing to find on it, and a browser draws only a few */
function Shell({ tab, step = 0, menu = false }: { tab: Tab; step?: PlanStep; menu?: boolean }) {
  const [activity, setActivity] = useState<Activity>(HIKING)
  const [menuOpen, setMenuOpen] = useState(menu)
  const [layers, setLayers] = useState<LayerChoice>({ base: 'light', overlays: ['trails'], terrain: false })
  const [mapWeather, setMapWeather] = useState<MapWeatherChoice | null>(null)
  const shown = useMapWeather(mapWeather, activity)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const presets = useHikePresets(filters, hikeParts(filters).length, setFilters)
  const [day, setDay] = useState(() => weatherDays(todayIso())[1])
  const [way, setWay] = useState<PlannedWay | null>(null)
  const [at, setAt] = useState<PlanStep>(step)
  const [travel, setTravel] = useState<{ travel: Travel | null; lunch: PlanLunch | null }>({ travel: null, lunch: null })
  const [originName] = useState(() => loadOrigin()?.name ?? null) // the visitor's: the connections are from there
  const weather = useLoaded<Weather>(fetchWeather).data
  const { data: stages, error } = useLoaded<StageSummary[]>(fetchStages)
  const everywhere = useMemo(() => stages?.filter((s) => matches({ ...filters, canton: '' }, s, null)) ?? null, [stages, filters])
  const results = useMemo(() => everywhere?.filter((s) => !filters.canton || s.canton === filters.canton) ?? null, [everywhere, filters.canton])
  const plan = (id: string) => void fetchStage(id).then((s) => { setWay(hikeWay(s)); setAt(1) }, none)
  useEffect(() => {
    if (step) fetchStage(STAGE).then((s) => setWay(hikeWay(s)), none)
  }, [step])
  useEffect(() => {
    // the shell keeps its tab to itself: its own button is pressed
    const button = [...document.querySelectorAll<HTMLButtonElement>('.m-tabs button')].find((b) => b.textContent === tab)
    if (button && !button.hasAttribute('aria-current')) button.click()
  }, [tab])
  return (
    <>
      <MobileShell hidden={false} welcome map={null} zoom={8} menu={{ open: menuOpen, onOpen: setMenuOpen, onPage: none }} onSettings={none}
        activity={activity} activities={BUILT_IN} onActivity={setActivity} levels={DEFAULT_LEVELS} layers={layers} onLayers={setLayers} mapWeather={{ value: mapWeather, onChange: setMapWeather, shown }}
        suggests="hikes" suggestions={{ trails: null, trailKinds: [], rideKinds: [], rideIds: null, origin: null }}
        text={filters.text} onText={(text) => setFilters((f) => ({ ...f, text }))} place={null} onPlace={() => false} stages={stages} everywhere={everywhere} results={results} foundRides={null} failed={!!error}
        canton={filters.canton} onCanton={(canton) => setFilters((f) => ({ ...f, canton }))} onFocus={none} presets={presets}
        filterFields={<HikeFilters filters={filters} onChange={setFilters} originName={null} weather="off" fog="off" snow="off" anyDone={false} />}
        favourites={NONE} favouriteRides={NONE} myHikes={HIKES} onMyHike={none} onMyHikesChanged={none} hasMyHikes done={NONE} doneRides={NONE}
        onSelect={(picked) => { plan(picked.id); return false }} onWay={none} openKey={null} openWay={undefined} lineCard={null} onHover={none} mapPicks={0} openId={null} panelOpen={false} onClosePanel={none} card={null}
        planned={{ way, where: 'hikes', step: at, setStep: setAt, select: (next, to = 1) => { setWay(next); setAt(to) }, deselect: () => { setWay(null); setAt(0) } }}
        travel={{ ...travel, selectTravel: (t) => setTravel((k) => ({ ...k, travel: t })), selectLunch: (lunch) => setTravel((k) => ({ ...k, lunch })), clear: () => setTravel({ travel: null, lunch: null }) }}
        day={day} onDay={setDay} weather={weather} daySnow={null} originName={originName} onTrack={none} />
      <Notifications />
    </>
  )
}

function Hike() {
  const { data, error } = useLoaded<StageDetail>(() => fetchStage(STAGE))
  const [back, setBack] = useState(false)
  const [saved, setSaved] = useState(false)
  const [done, setDone] = useState(false)
  return (
    <div className="m-shell">
      <HikeCard stage={data && back ? swapStage(data) : data} error={error} planned={false} onPlan={none} saved={saved} onSave={setSaved} done={done} onDone={setDone} onProfilePoint={none} onSwap={() => setBack(!back)} onFlyover={none} onClose={none} />
    </div>
  )
}

const flip = (on: boolean) => (id: string) => (on ? new Set([id]) : NONE)

function RideCard() {
  const { data, error } = useLoaded<Ride>(() => fetchRide(RIDE))
  const [nr, setNr] = useState<number | null>(1)
  const [back, setBack] = useState(false)
  const [starred, setStarred] = useState(NONE)
  const [ridden, setRidden] = useState(NONE)
  return (
    <RidePanel id={RIDE} ride={data} error={error} stage={data?.stages?.find((s) => s.nr === nr) ?? null} back={back} onSwap={() => setBack(!back)} day={todayIso()} here={[]} onRide={none} onStage={setNr}
      favourites={starred} onFavourite={(id, on) => setStarred(flip(on)(id))} done={ridden} onDone={(id, on) => setRidden(flip(on)(id))} onClose={none} onProfilePoint={none} onPreview={none} planned={null} onPlan={none} dock />
  )
}

function Trail() {
  const { data, error } = useLoaded<TrailDetail>(async () => {
    const rows = await fetchTrailRows()
    const row = rows.find((t) => t.kind === 'ski' && t.shape === 'loop') ?? rows[0]
    if (!row) throw new Error('no ski trails')
    return fetchTrail(row.id)
  })
  return <TrailPanel trail={data} loading={!data && !error} error={error} onClose={none} onProfilePoint={none} onPreview={none} planned={null} onPlan={none} dock />
}

/** A stage as if it were drawn by hand */
function drawnRoute(stage: StageDetail): TrailRoute {
  const { elevations } = stage.profile
  const last = stage.line.length - 1
  const line = stage.line.map(toWgs84)
  return {
    waypoints: [line[0], line[Math.round(last / 2)], line[last]],
    geometry: { type: 'LineString', coordinates: line.map(([lon, lat], i) => [lon, lat, elevations[Math.round((i / last) * (elevations.length - 1))]]) },
    km: stage.km, ascent: stage.ascent, descent: stage.descent, time_h: stage.time_h, bbox: stage.bbox, profile: stage.profile,
  }
}

function MyHike({ editing }: { editing: boolean }) {
  const { data, error } = useLoaded<StageDetail>(() => fetchStage(STAGE))
  const route = useMemo(() => data && drawnRoute(data), [data])
  const [name, setName] = useState<string | null>('Up to the hut')
  const [done, setDone] = useState(false)
  const waypoints: LonLat[] = route?.waypoints ?? []
  const way = useMemo(() => route && !editing ? drawnWay({ id: 2, name: 'Up to the hut', typed: null, waypoints: route.waypoints }, route) : null, [route, editing])
  return (
    <MyHikesPanel draft={{ id: 2, name, waypoints }} editing={editing} name={name ?? ''} route={route} routing={false} error={error} dirty={editing} saving={false} way={way} planned={null} onPlan={none} onConnections={none}
      onAddStop={none} onStop={none} onName={setName} onSave={none} onFinish={none} onCancel={none} unrouted={false} onEdit={none} done={done} onDone={setDone} onDelete={none} onClose={none} onProfilePoint={none} onPreview={none} dock
      tools={{ points: waypoints.length, canUndo: true, canRedo: false, loop: false, onUndo: none, onRedo: none, onLoop: none, onReverse: none, onClear: none }} />
  )
}

function Layers() {
  const [layers, setLayers] = useState<LayerChoice>({ base: 'light', overlays: ['trails', 'lifts', 'webcams'], terrain: false })
  return (
    <>
      <LayersSheet map={null} routes={{ levels: DEFAULT_LEVELS, favourites: true, favouriteRides: [], myHikes: true }} activity={HIKING} zoom={12} value={layers} onChange={setLayers} onClose={none} />
      <Notifications />
    </>
  )
}

function Notice() {
  useNotice('ui-example', { text: 'Bern · 84 hikes', action: { label: 'See list', run: none }, close: { label: 'Clear', run: none } })
  return <Notifications />
}

function WebcamFull() {
  const [webcam, setWebcam] = useState<Webcam>(WEBCAM)
  return <WebcamCarousel webcam={webcam} webcams={WEBCAMS} onWebcam={setWebcam} onGo={none} onClose={none} />
}

/** ViewpointCarousel's parts over a plain picture: its panorama is drawn from the app's map, and there's none here */
function ViewpointFull() {
  const to = (name: string, distance_m: number) => ({ name, distance_m, go: none })
  const around = { north: to('Example ridge', 4200), east: to('Example summit', 7800), south: to('Example pass', 12400), west: null }
  return (
    <Carousel what="viewpoint" label="Full-screen panorama" className="viewpoint-carousel" name="Example viewpoint" credit={<span>2’230 m</span>} at={[7.94, 46.61]} around={around} dots={[[7.94, 46.61], [8.6, 46.65], [7.9, 46.2]]} closest={() => null}
      onShiftArrow={none} onGo={none} onClose={none}>
      <div className="webcam-carousel-picture"><img src={SKY} alt="" /></div>
      <TurnButtons labels={['Turn left', 'Turn right']} onTurn={none} />
    </Carousel>
  )
}

const LOGOS = ['black', 'light', 'red', 'green', 'camo', 'camo-pink', 'rainbow'] // as index.html's
const START = [[800, 'code'], [2400, 'style'], [4000, 'layers'], [8500, 'shown']] as const // ms, about as a real start

/** index.html's own splash, which Gallery leaves in this window: the start's steps played over and over */
function Splash() {
  const [round, setRound] = useState(0)
  useEffect(() => {
    const splash = document.getElementById('splash')
    if (!splash) return
    // a new one, so that the line starts empty rather than glides back
    const fresh = splash.cloneNode(true) as HTMLElement
    fresh.style.removeProperty('--progress')
    delete fresh.dataset.step
    fresh.dataset.logo = LOGOS[round % LOGOS.length]
    splash.replaceWith(fresh)
    const timers = START.map(([ms, step]) => window.setTimeout(() => splashReached(step), ms))
    timers.push(window.setTimeout(() => setRound(round + 1), 10500))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [round])
  return null
}

function Welcome() {
  const [activity, setActivity] = useState<Activity>(HIKING)
  const [origin, setOrigin] = useState<Origin | null>(null)
  return <FirstVisit activities={BUILT_IN} activity={activity} onActivity={setActivity} origin={origin} onOrigin={setOrigin} onClose={none} />
}

const STANDING: Record<string, () => ReactNode> = {
  splash: () => <Splash />,
  welcome: () => <Welcome />,
  explore: () => <Shell tab="Explore" />,
  weather: () => <Shell tab="Weather" />,
  hikes: () => <Shell tab="Hikes" />,
  menu: () => <Shell tab="Explore" menu />,
  notification: () => <Notice />,
  layers: () => <Layers />,
  where: () => <Shell tab="Plan" />,
  day: () => <Shell tab="Plan" step={1} />,
  travel: () => <Shell tab="Plan" step={2} />,
  go: () => <Shell tab="Plan" step={3} />,
  hike: () => <Hike />,
  ride: () => <RideCard />,
  trail: () => <Trail />,
  centre: () => <CentrePanel centre={CENTRE} trailName={() => undefined} wxDay="" onTrail={none} onClose={none} dock />,
  'my-hike': () => <MyHike editing={false} />,
  drawing: () => <MyHike editing />,
  place: () => <PlacePanel pick={PLACE} onUp={none} onClose={none} />,
  viewpoint: () => <ViewpointPanel pick={{ ...PLACE, kind: 'viewpoints', place: { ...PLACE.place, name: 'Example viewpoint', detail: undefined, description: 'A made-up viewpoint: on the map its panorama is here.' } }} onUp={none} onClose={none} />,
  webcam: () => <WebcamPanel webcam={WEBCAM} onFull={none} onUp={none} onClose={none} />,
  // an empty shell: with one there, a phone's card is at the bottom
  closure: () => <><div className="m-shell" /><ClosurePanel pick={{ overlays: ['closures'], closures: CLOSURES, lon: 7.9, lat: 46.6 }} onClose={none} /></>,
  'webcam-full': () => <WebcamFull />,
  'viewpoint-full': () => <ViewpointFull />,
}

/** The element beside the ground, not in it: the app's styles look for the shell right under the root */
export function Standing({ id }: { id: string }) {
  return <><div className="ui-standing" />{STANDING[id]?.() ?? <p className="ui-standing">No element called “{id}”.</p>}</>
}
