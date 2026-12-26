// The elements that stand against the window (the dock, the drawers, the panels…), each alone in a frame of the gallery
// (Gallery.tsx) at ?ui=<id>: together on one page they'd make room for one another, as in the app.

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { fetchWeather } from '../../data_providers/meteoswiss/api'
import type { Weather } from '../../data_providers/meteoswiss/types'
import { fetchStage, fetchStages, type StageDetail, type StageSummary } from '../../data_providers/swissmobility/api'
import type { Level } from '../../data_providers/swissmobility/types'
import type { LayerChoice } from '../../layers/overlays'
import { BUILT_IN, type Activity } from '../activities/activities'
import { AppMenu } from '../dock/AppMenu'
import { LayerDock } from '../dock/LayerDock'
import { LayersDrawer } from '../dock/LayersDrawer'
import { LoadingIndicator } from '../dock/LoadingIndicator'
import { Compass, MapButtons } from '../map/MapControls'
import { MapDrawers } from '../map/MapDrawers'
import { MapLegend } from '../map/MapLegend'
import { EditBar } from '../modes/EditBar'
import { PreviewBar } from '../modes/preview/PreviewBar'
import { MyHikesList } from '../my-hikes/MyHikesList'
import { ClosurePanel } from '../panels/ClosurePanel'
import { PlacePanel } from '../panels/PlacePanel'
import { WebcamPanel } from '../panels/WebcamPanel'
import { RoutePanel } from '../route/RoutePanel'
import { FilterPanel } from '../search/FilterPanel'
import { DEFAULT_FILTERS, type Filters } from '../search/filters'
import { track } from '../shared/loading'
import { CLOSURES, HIKES, PLACE, stillPlayer, TIMELINE, WEBCAM } from './samples'

const none = () => {}
const NONE: ReadonlySet<string> = new Set()
/** As much of a map as the compass asks for: one turned by 40° */
const TURNED = { getBearing: () => 40, getPitch: () => 0, on: none, off: none } as unknown as maplibregl.Map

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

const STANDING: Record<string, () => ReactNode> = {
  dock: () => <><Dock /><MapButton /></>,
  compass: () => <Compass map={TURNED} onNorth={none} />,
  loading: () => <Loading />,
  search: () => <Search />,
  drawers: () => <Drawers />,
  stage: () => <Stage />,
  place: () => <PlacePanel pick={PLACE} onClose={none} />,
  webcam: () => <WebcamPanel webcam={WEBCAM} onFull={none} onClose={none} />,
  closure: () => <ClosurePanel pick={{ closures: CLOSURES, lon: 7.9, lat: 46.6 }} onClose={none} />,
  edit: () => (
    <EditBar points={4} saved={false} named unrouted={false} dirty saving={false} canUndo canRedo={false} loop={false} onUndo={none} onRedo={none} onLoop={none} onReverse={none} onClear={none} onSave={none} onDone={none} onCancel={none} onStop={none} />
  ),
  preview: () => <Preview />,
}

export function Standing({ id }: { id: string }) {
  return <div className="ui-standing">{STANDING[id]?.() ?? <p>No element called “{id}”.</p>}</div>
}
