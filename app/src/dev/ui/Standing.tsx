// The elements that stand against the window (the dock, the drawers, the panels…), each alone in a frame of the gallery
// (Gallery.tsx) at ?ui=<id>: together on one page they'd make room for one another, as in the app.

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchWeather } from '../../data_providers/meteoswiss/api'
import type { Weather } from '../../data_providers/meteoswiss/types'
import { fetchStage, fetchStages, type StageDetail, type StageSummary } from '../../data_providers/swissmobility/api'
import type { Level } from '../../data_providers/swissmobility/types'
import type { LayerChoice } from '../../layers/overlays'
import type { Webcam } from '../../layers/webcams'
import { BUILT_IN, type Activity } from '../../ui/activities/activities'
import { AppMenu } from '../../ui/dock/AppMenu'
import { LayerDock } from '../../ui/dock/LayerDock'
import { LayersDrawer } from '../../ui/dock/LayersDrawer'
import { LoadingIndicator } from '../../ui/dock/LoadingIndicator'
import { MapButtons } from '../../ui/map/MapControls'
import { MapDrawers } from '../../ui/map/MapDrawers'
import { MapLegend } from '../../ui/map/MapLegend'
import { EditBar } from '../../ui/modes/EditBar'
import { PreviewBar } from '../../ui/modes/preview/PreviewBar'
import { MyHikesList } from '../../ui/my-hikes/MyHikesList'
import { Carousel } from '../../ui/panels/Carousel'
import { ClosurePanel } from '../../ui/panels/ClosurePanel'
import type { Look } from '../../ui/panels/look'
import { LookSwitch } from '../../ui/panels/LookSwitch'
import { PlacePanel } from '../../ui/panels/PlacePanel'
import { WebcamCarousel } from '../../ui/panels/WebcamCarousel'
import { WebcamPanel } from '../../ui/panels/WebcamPanel'
import { TurnButtons } from '../../ui/panorama/TurnButtons'
import { RoutePanel } from '../../ui/route/RoutePanel'
import { FilterPanel } from '../../ui/search/FilterPanel'
import { DEFAULT_FILTERS, type Filters } from '../../ui/search/filters'
import { track } from '../../ui/shared/loading'
import { CLOSURES, HIKES, PLACE, SKY, stillPlayer, TIMELINE, WEBCAM, WEBCAMS } from './samples'

const none = () => {}
const NONE: ReadonlySet<string> = new Set()

function Dock() {
  const [activity, setActivity] = useState<Activity>(BUILT_IN[0])
  const [weather, setWeather] = useState<Weather | null>(null)
  const [day, setDay] = useState('')
  const [time, setTime] = useState<number | null>(null)
  const [overlays, setOverlays] = useState(['weather'])
  const [shadow, setShadow] = useState(false)
  const [terrain, setTerrain] = useState(false)
  useEffect(() => void fetchWeather().then(setWeather, none), [])
  return (
    <LayerDock activity={activity} activities={BUILT_IN} onActivity={setActivity} onEditActivities={none} weatherDates={weather?.dates ?? null} wxDay={day} onWxDay={setDay} lightTime={time} onLightTime={setTime}
      overlays={overlays} onOverlay={(id) => setOverlays((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))} unavailable={{}} shadow={shadow} onShadow={setShadow} onMoreLayers={none}
      mapView={{ terrain, onTerrain: setTerrain, map: null, onNorth: none, onZoom: none }} />
  )
}

function Search() {
  const [stages, setStages] = useState<StageSummary[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  useEffect(() => {
    fetchStages().then((all) => setStages(all.slice(0, 40)), () => setFailed(true))
    document.querySelector<HTMLElement>('.results-toggle[aria-expanded="false"]')?.click() // the results shown at first
  }, [])
  return (
    <FilterPanel filters={filters} onChange={setFilters} results={stages} listed={stages} inViewOnly={false} onInViewOnly={none} loadError={failed} total={stages?.length ?? 0} selectedId={null} onSelect={none} onHover={none}
      originName={null} weather={null} weatherOn={false} fog="off" snow="off" myHikes={[]} onOpenMyHike={none} favourites={NONE} done={NONE} lists place={null} onText={(text) => setFilters((f) => ({ ...f, text }))}
      onPlace={() => false} panelOpen={false} menu={<AppMenu onSettings={none} onAbout={none} onData={none} onFeedback={none} />} />
  )
}

function Drawers() {
  const [open, setOpen] = useState<'layers' | 'legend' | 'my-hikes' | null>('layers')
  const [layers, setLayers] = useState<LayerChoice>({ base: 'light', overlays: ['trails', 'lifts', 'weather'], terrain: false })
  const [levels, setLevels] = useState<Level[]>(['national', 'regional'])
  const [shadow, setShadow] = useState(false)
  const [shown, setShown] = useState(true)
  return (
    <MapDrawers open={open} onOpen={setOpen}
      layers={<LayersDrawer open={open === 'layers'} activity={BUILT_IN[0]} value={layers} onChange={setLayers} levels={levels} onLevels={setLevels} shadow={shadow} onShadow={setShadow} unavailable={{}} />}
      legend={(on) => <MapLegend map={null} fog={null} wind={null} clouds={null} sunlight={null} terrain={false} layers={{ ...layers, levels, favourites: true }} open={on} onClose={() => setOpen(null)} />}
      myHikes={<MyHikesList hikes={HIKES} onOpen={none} onNew={none} onData={none} shown={shown} onShown={setShown} />} />
  )
}

function Stage() {
  const [stage, setStage] = useState<StageDetail | null>(null)
  const [weather, setWeather] = useState<Weather | null>(null)
  const [failed, setFailed] = useState(false)
  const [day, setDay] = useState('')
  const [starred, setStarred] = useState(false)
  const [done, setDone] = useState(false)
  useEffect(() => {
    fetchStage('1.11').then(setStage, () => setFailed(true)) // Via Alpina, Grindelwald – Lauterbrunnen
    fetchWeather().then(setWeather, none)
  }, [])
  return (
    <RoutePanel stage={stage} originName={null} weather={weather} wxDay={day} onWxDay={setDay} lightTime={null} loading={!stage && !failed} error={failed ? 'The stage couldn’t be loaded' : null} onClose={none} onSelect={none}
      onShowRoute={none} onSwap={none} onSettings={none} onProfilePoint={none} onPhotoPoint={none} onPhotos={none} photoPick={null} onTrack={none} onStops={none} onStop={none} onCopy={null} onPreview={none} photos
      favourite={starred} onFavourite={setStarred} done={done} onDone={setDone} dock />
  )
}

function Preview() {
  const player = useMemo(() => stillPlayer(), [])
  return <PreviewBar player={player} timeline={TIMELINE} onExit={none} />
}

function Loading() {
  useEffect(() => void track('An example', new Promise(none)), []) // never done: the indicator stays
  return <div className="ui-loading"><LoadingIndicator /></div>
}

function MapButton() {
  const [terrain, setTerrain] = useState(false)
  return <MapButtons terrain={terrain} onTerrain={setTerrain} map={null} onNorth={none} onZoom={none} />
}

function WebcamFull() {
  const [webcam, setWebcam] = useState<Webcam>(WEBCAM)
  return <WebcamCarousel webcam={webcam} webcams={WEBCAMS} onWebcam={setWebcam} onGo={none} onClose={none} />
}

/** ViewpointCarousel's parts over a plain picture: its panorama is drawn from the app's map, and there's none here */
function ViewpointFull() {
  const [look, setLook] = useState<Look>('panorama')
  const to = (name: string, distance_m: number) => ({ name, distance_m, go: none })
  const around = { north: to('Example ridge', 4200), east: to('Example summit', 7800), south: to('Example pass', 12400), west: null }
  return (
    <Carousel what="viewpoint" label="Full-screen panorama" className="viewpoint-carousel" name="Example viewpoint" credit={<span>2’230 m</span>} at={[7.94, 46.61]} around={around} dots={[[7.94, 46.61], [8.6, 46.65], [7.9, 46.2]]} closest={() => null}
      onShiftArrow={none} onGo={none} onClose={none}>
      <div className="webcam-carousel-picture"><img src={SKY} alt="" /></div>
      <TurnButtons labels={look === 'panorama' ? ['Turn left', 'Turn right'] : ['Previous photo', 'Next photo']} onTurn={none} />
      <LookSwitch look={look} photos={null} onLook={setLook} />
    </Carousel>
  )
}

const STANDING: Record<string, () => ReactNode> = {
  dock: () => <><Dock /><MapButton /></>,
  loading: () => <Loading />,
  search: () => <Search />,
  drawers: () => <Drawers />,
  stage: () => <Stage />,
  place: () => <PlacePanel pick={PLACE} onClose={none} />,
  webcam: () => <WebcamPanel webcam={WEBCAM} onFull={none} onClose={none} />,
  'webcam-full': () => <WebcamFull />,
  'viewpoint-full': () => <ViewpointFull />,
  closure: () => <ClosurePanel pick={{ closures: CLOSURES, lon: 7.9, lat: 46.6 }} onClose={none} />,
  edit: () => (
    <EditBar points={4} saved={false} named unrouted={false} dirty saving={false} canUndo canRedo={false} loop={false} onUndo={none} onRedo={none} onLoop={none} onReverse={none} onClear={none} onSave={none} onDone={none} onCancel={none} onStop={none} />
  ),
  preview: () => <Preview />,
}

export function Standing({ id }: { id: string }) {
  return <div className="ui-standing">{STANDING[id]?.() ?? <p>No element called “{id}”.</p>}</div>
}
