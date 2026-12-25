import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { copyToMyHikes, deleteMyHike, fetchMyHikes, fetchMyHike, type MyHikeCollection, type MyHike, saveMyHike } from '../storage/myHikes'
import { fetchFreshSnow, fetchSnow, fetchSnowGrid, fetchSnowIndex, fetchWebcams, hikeSnow, snowDay, windDay, type SnowCollection, type SnowGrid, type SnowIndex } from '../data_providers/meteoswiss/api'
import { fetchCrawledWebcams } from '../data_providers/webcams/api'
import { fetchStops, type StopRow } from '../data_providers/bav/api'
import { placeOf } from '../layers/webcamNeighbours'
import { mergeWebcams, type Webcam, type WebcamMapCollection } from '../layers/webcams'
import { fetchPlaces, fetchSacHuts, fetchSports, type HutCollection, type PlaceCollection, type PlaceKind, type PlacePick, type SportCollection, type SportKind } from '../data_providers/openstreetmap/api'
import type { ClosurePick } from '../layers/trails'
import { PLACES } from '../layers/places'
import { SPORT_LINES } from '../layers/sports'
import { fetchCarSharing, type CarSharingCollection } from '../data_providers/sharedmobility/api'
import { fetchLifts, type BBox, type LiftCollection, type LonLat, routeTrails, type TrailRoute } from '../data_providers/swisstopo/api'
import { toWgs84 } from '../data_providers/swisstopo/geo'
import { fetchOrigin, loadWeekday, saveWeekday, type Origin } from '../storage/store'
import { nextWeekday, todayIso } from './shared/dates'
import { sunPosition, SWISS_MIDDLE } from './shared/sun'
import { fetchRoute, fetchStage, fetchStages, fetchWinterNumbers, type StageDetail, type StageSummary } from '../data_providers/swissmobility/api'
import { aboveFog, fetchDeckGrid, fetchFogGrid, fetchFogIndex, fetchWeather, fetchWeatherPoints, fogDays, fogHour, type FogGrid, type FogIndex, type Weather, type WeatherPoints } from '../data_providers/meteoswiss/api'
import type { Connections, StageStops } from '../data_providers/sbb/api'
import type { TripTrack } from '../data_providers/opentransportdata/api'
import { FilterPanel } from './search/FilterPanel'
import type { Place } from '../data_providers/geoadmin/api'
import { DEFAULT_LAYERS, loadLayers, saveLayers, type LayerChoice } from '../layers/overlays'
import { isOwnState, ownState, readCamera, readHike, readLayers, writeCamera, writeHike, writeLayers, type Camera } from './shared/deeplink'
import { LayerDock } from './dock/LayerDock'
import { LayersDrawer } from './dock/LayersDrawer'
import { MapDrawers, type Drawer } from './map/MapDrawers'
import { Compass } from './map/MapControls'
import { isOpen, matches, matchesMyHike, readParams, toExpression, usableFilters, writeParams, type Filters, type LayerTests } from './search/filters'
import { writeTrailParams } from './search/trailFilters'
import { TrailFilterPanel } from './search/TrailFilterPanel'
import { TrailPanel } from './trails/TrailPanel'
import { dayEnds } from './trails/trailText'
import { useTrails } from './trails/useTrails'
import { MapView, type StopWalk } from './map/MapView'
import { MapLegend } from './map/MapLegend'
import { useWind } from './map/useWind'
import { useClouds } from './map/useClouds'
import { unavailableLayers } from './dock/forecastDays'
import type { SunSpots } from '../layers/sunSpots'
import { useCloudsSky } from './map/useCloudsSky'
import { whenRendered } from './map/rendered'
import { FEATURES } from './shared/features'
import { useFavourites } from './shared/useFavourites'
import { setFavourite } from '../storage/favourites'
import { LEVELS } from './shared/levels'
import { allActivities, DEFAULT_ACTIVITY, fitToActivity, isOn, loadActivity, activityById, saveActivity, type Activity } from './activities/activities'
import { deleteCustomActivityData, loadCustomActivities, saveCustomActivities } from './activities/customActivities'
import { ActivitiesDialog } from './dialogs/ActivitiesDialog'
import { MyHikesPanel, type Draft } from './my-hikes/MyHikesPanel'
import { MyHikesList } from './my-hikes/MyHikesList'
import { AppMenu } from './dock/AppMenu'
import { closeLoop, insertAt, NO_HISTORY, record, redo, undo, type History } from './my-hikes/editing'
import { hikeName } from './my-hikes/hikeName'
import { SettingsDialog } from './dialogs/SettingsDialog'
import { AboutDialog } from './dialogs/AboutDialog'
import { DataDialog } from './dialogs/DataDialog'
import { WelcomeDialog } from './dialogs/WelcomeDialog'
import { finishOnboarding, onboardingDue } from '../storage/onboarding'
import { RoutePanel } from './route/RoutePanel'
import type { MapPhoto, PhotoPoint } from './route/StagePhotos'
import type { Look } from './panels/look'
import { PlacePanel } from './panels/PlacePanel'
import { ClosurePanel } from './panels/ClosurePanel'
import { ViewpointCarousel } from './panels/ViewpointCarousel'
import { WebcamCarousel } from './panels/WebcamCarousel'
import { WebcamPanel } from './panels/WebcamPanel'
import { PanoramaPanel } from './panorama/PanoramaPanel'
import { usePanorama } from './panorama/usePanorama'
import { allows, modeOf } from './modes/mode'
import { EditBar } from './modes/EditBar'
import { PreviewBar } from './modes/preview/PreviewBar'
import { usePreview } from './modes/preview/usePreview'
import { previewFlat } from './modes/preview/camera'
import { buildTimeline, playAt } from './modes/preview/timeline'
import { hikeRoute, stageRoute, trailRoute, type PreviewRoute } from './modes/preview/routeLine'
import { useOpenPlan } from './trip/openPlan'
import { CentrePanel } from './centres/CentrePanel'
import { fetchXcCentres, type XcCentre } from '../data_providers/myswitzerland/api'
import { useKeyboardInset, useWakeLock } from './shared/phone'
import { isPhone } from './shared/platform'
import './App.css'

// The selected stage, the whole route, the filters, the map view and the layers live in the URL hash
// (#stage=1.02&route=1&km=5-15&map=11/46.6/8.1&base=light&ov=trails), so reloads and shared links restore them
const hashParams = () => new URLSearchParams(window.location.hash.slice(1))
const LINK = hashParams() // as the page was opened
const LINK_CAMERA = readCamera(LINK) // a linked view wins over flying to the stage or the route
// A hike someone shared (#hike=…): opened to be drawn, unsaved, until it's saved to this browser's My Hikes
const NO_PLACES: PlaceCollection = { type: 'FeatureCollection', features: [] }
const SHARED_HIKE = FEATURES.drawHike ? readHike(LINK) : null
// A link that opens straight into Preview (#mode=preview with a stage, trail or hike): once its route is in (R19)
const LINK_PREVIEW = FEATURES.preview && LINK.get('mode') === 'preview'
const NO_PHOTOS: MapPhoto[] = [] // no stage open: no photo icons (one array, so the map's icons aren't redrawn)
const pointsBox = (points: LonLat[]): BBox => {
  const lons = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)]
}

function App() {
  const [customActivities, setCustomActivities] = useState<Activity[]>(loadCustomActivities) // the visitor's own, made in the Activities dialog
  const activities = allActivities(customActivities)
  // A link's activity (preset= or mode= in older links), if this browser has it; else the one last used here
  const [activity, setActivity] = useState<Activity>(() => activityById(LINK.get('activity') ?? LINK.get('preset') ?? LINK.get('mode'), activities) ?? loadActivity(activities))
  // The levels each activity had this visit, to go back to them
  const activityLevels = useRef<Record<string, Filters['levels']>>({})
  const [filters, setFilters] = useState<Filters>(() => {
    const f = readParams(LINK)
    // No hiking day ahead (none, or one gone by): the next usual weekday, if one is set in the settings
    const weekday = loadWeekday()
    const wxDay = weekday !== null && !(f.wxDay >= todayIso()) ? nextWeekday(weekday) : f.wxDay
    return { ...f, wxDay, levels: fitToActivity(activity, f.levels, []).levels }
  })
  const [selected, setSelected] = useState<{ id: string; fly: boolean } | null>(() => {
    const id = LINK.get('stage')
    return id ? { id, fly: !LINK_CAMERA && !LINK.get('route') } : null
  })
  // The time of the hiking day the map's light shows (the slider under the dock's calendar); null: plain daylight
  const [lightTime, setLightTime] = useState<number | null>(null)
  const [shadow, setShadow] = useState(false) // the map lit as at lightTime (the base map folder's Shadow); the hour alone only sets the weather layers'
  const [drawer, setDrawer] = useState<Drawer | null>(null) // the map drawer open on the right (Layers, Legend or My Hikes), one at a time; none at first
  const [dockDrawer, setDockDrawer] = useState<{ drawer: Drawer; over: string } | null>(null) // the one opened from the dock (More layers) over an open panel, which hides the others, and what that panel shows
  const [routeShown, setRouteShown] = useState<string | null>(() => LINK.get('route')) // "Show whole route"
  const [camera, setCamera] = useState<Camera | null>(LINK_CAMERA)
  const [stages, setStages] = useState<StageSummary[] | null>(null)
  const [stagesError, setStagesError] = useState(false)
  const [stage, setStage] = useState<StageDetail | null>(null)
  const [error, setError] = useState<{ id: string; message: string } | null>(null)
  const [focus, setFocus] = useState<BBox | null>(() => (SHARED_HIKE && !LINK_CAMERA ? pointsBox(SHARED_HIKE.waypoints) : null))
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [photoPoint, setPhotoPoint] = useState<PhotoPoint | null>(null)
  const [stagePhotos, setStagePhotos] = useState<MapPhoto[]>([]) // the open stage's photos with a place: icons on the map
  const [photoPick, setPhotoPick] = useState<{ key: string } | null>(null) // one clicked there
  const pickPhoto = useCallback((key: string) => setPhotoPick({ key }), [])
  const [profilePoint, setProfilePoint] = useState<LonLat | null>(null) // hovered in the elevation profile
  const [origin, setOrigin] = useState<Origin | null>(null)
  const [weather, setWeather] = useState<Weather | null>(null)
  const [weatherPoints, setWeatherPoints] = useState<WeatherPoints | null>(null)
  const [fogIndex, setFogIndex] = useState<FogIndex | null | undefined>(undefined) // null: none in the bundle
  useKeyboardInset() // a phone's keyboard: the results sheet rises above it
  const [layers, setLayers] = useState<LayerChoice>(() => {
    const choice = readLayers(LINK) ?? loadLayers(activity.id) ?? activityDefaults(activity)
    return { ...choice, overlays: fitToActivity(activity, [], choice.overlays).overlays }
  })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [activitiesOpen, setActivitiesOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [dataOpen, setDataOpen] = useState(false)
  const appMenu = <AppMenu onSettings={() => setSettingsOpen(true)} onAbout={() => setAboutOpen(true)} onData={() => setDataOpen(true)} />
  const [welcomeOpen, setWelcomeOpen] = useState(() => onboardingDue(LINK)) // a first visit, not opened on a shared stage or hike
  const [lifts, setLifts] = useState<LiftCollection | null>(null)
  const [stops, setStops] = useState<StopRow[] | null | undefined>(undefined) // null: not in the bundle
  const [carSharing, setCarSharing] = useState<CarSharingCollection | null>(null)
  const [webcams, setWebcams] = useState<WebcamMapCollection | null>(null) // MeteoSwiss's and the crawl's
  const [webcam, setWebcam] = useState<Webcam | null>(null) // the one open in the webcam panel
  const [viewFull, setViewFull] = useState<PlacePick | null>(null) // the viewpoint that is full screen: the panel's
  const [viewLook, setViewLook] = useState<Look | null>(null) // its panorama or its photos, as picked; another one from the map starts afresh
  const [carousel, setCarousel] = useState<Webcam | null>(null) // the one the carousel shows, over the whole window: the panel's
  const [snow, setSnow] = useState<SnowCollection | null>(null)
  const [freshSnow, setFreshSnow] = useState<SnowCollection | null>(null)
  const [snowIndex, setSnowIndex] = useState<SnowIndex | null | undefined>(undefined) // the model's; null: none in the bundle
  const [place, setPlace] = useState<PlacePick | null>(null) // the one open in the place panel
  const [closure, setClosure] = useState<ClosurePick | null>(null) // the trail closures clicked on
  const [huts, setHuts] = useState<HutCollection | null>(null)
  const [centres, setCentres] = useState<XcCentre[] | null>(null) // the cross-country centres, once their layer is on
  const [centreId, setCentreId] = useState<string | null>(null) // the one open in the centre panel
  const [places, setPlaces] = useState<Partial<Record<PlaceKind, PlaceCollection>>>({})
  const [sports, setSports] = useState<Partial<Record<SportKind, SportCollection>>>({})
  const [winterNumbers, setWinterNumbers] = useState<Record<string, string> | null>(null) // for the route numbers on the map
  const [view, setView] = useState<BBox | null>(null)
  const [inViewOnly, setInViewOnly] = useState(false)
  const [myHikes, setMyHikes] = useState<MyHikeCollection | null>(null)
  const [draft, setDraft] = useState<Draft | null>(() => SHARED_HIKE && { id: null, ...SHARED_HIKE }) // the hike in the My Hikes panel
  const [editing, setEditing] = useState(!(SHARED_HIKE && LINK_PREVIEW)) // drawing it on the map; a saved hike opens to look at, until its pencil is pressed (a shared one too, opened to preview)
  const drawing = draft !== null && editing
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null) // the map, once ready, for the hooks that need it
  const panorama = usePanorama(mapInstance) // the view from a point, in a panel of its own
  // Preview (spec R8–R18): the route being previewed, its day from the open panel's trip planner
  const [preview, setPreview] = useState<(PreviewRoute & { lightBefore: number | null }) | null>(null) // the light time picked before, put back after
  const previewing = preview !== null
  const openPlan = useOpenPlan()
  const mode = modeOf({ previewing, drawing })
  const allowed = allows(mode)
  const [draftRoute, setDraftRoute] = useState<TrailRoute | null>(null)
  const [history, setHistory] = useState<History>(NO_HISTORY) // the draft's points before each change, to undo it
  if (!draft && history !== NO_HISTORY) setHistory(NO_HISTORY) // the draft left: its changes go with it
  const [routing, setRouting] = useState(false)
  const [autoName, setAutoName] = useState<{ key: string; name: string | null } | null>(null) // the draft's name from its ends
  const [planError, setPlanError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [savedKey, setSavedKey] = useState('') // the draft as last opened or saved, to tell unsaved changes
  const [planStops, setPlanStops] = useState<Connections | null>(null) // the day plan's stops, for the map
  const [stageStops, setStageStops] = useState<{ for: string; stops: StageStops } | null>(null) // the open stage's stops, for the map
  const [tripTrack, setTripTrack] = useState<TripTrack | null>(null) // the picked connections' line, for the map
  const snappedKey = useRef('') // waypoints that came back snapped from the router: no need to route again
  const showLifts = layers.overlays.includes('lifts')
  const showStops = layers.overlays.includes('stops')
  const showCarSharing = layers.overlays.includes('carsharing')
  const showWebcams = layers.overlays.includes('webcams')
  const showSnow = layers.overlays.includes('snow')
  const showFreshSnow = layers.overlays.includes('freshsnow')
  const snowInActivity = isOn(activity, 'snow') // the calendar marks the snow model's days, the layer on or not
  const showHuts = layers.overlays.includes('huts')
  const showWeather = layers.overlays.includes('weather')
  // What the activity allows, of what the build has
  const canDraw = FEATURES.drawHike && isOn(activity, 'draw')
  const canPanorama = FEATURES.panorama
  const canMyHikes = FEATURES.myHikes && isOn(activity, 'my-hikes')
  // An activity with no level and no My Hikes (the other sports) lists nothing: no filters there
  const listsHikes = canMyHikes || LEVELS.some((l) => isOn(activity, l.id))
  // An activity with the ski trails or sledge runs and no hikes (Snow sports) lists those trails instead
  const listsTrails = !listsHikes && (isOn(activity, 'xcski') || isOn(activity, 'sledging'))
  const TRAIL_LAYERS = [['xcski', 'ski'], ['sledging', 'sledge']] as const
  const trailKinds = TRAIL_LAYERS.filter(([layer]) => layers.overlays.includes(layer)).map(([, kind]) => kind)
  // The wind, for the hiking day and the fog's hour: on the map, in the trail panel and the Wind filter
  const showWind = layers.overlays.includes('wind')
  const wind = useWind({ layer: showWind, activity: isOn(activity, 'wind'), day: filters.wxDay || todayIso(), lightTime })
  // The rain, snow, clouds and storms on the map (the Clouds layer), for the same day and hour
  const showClouds = layers.overlays.includes('clouds')
  // and the sunshine where they leave the sun through (the Sunlight layer), from the same forecast
  const showSunlight = layers.overlays.includes('sunlight')
  const clouds = useClouds({ layer: showClouds || showSunlight, activity: isOn(activity, 'clouds') || isOn(activity, 'sunlight'), day: filters.wxDay || todayIso(), lightTime })
  // The dock's Play waits for the map to draw each hour: its tiles and sources, and the wind's and the rain's grids when they're on
  const windLoading = useRef(false)
  useEffect(() => {
    windLoading.current = wind.loading || clouds.loading
  })
  const lightRendered = useCallback(() => whenRendered(mapInstance, () => windLoading.current), [mapInstance])
  const trails = useTrails({ link: LINK, on: listsTrails, kinds: trailKinds, text: filters.text, origin, view, inViewOnly, onFocus: setFocus, wind: wind.dayGrids })
  const [trailStops, setTrailStops] = useState<Connections | null>(null) // the open trail's stops, for the map
  const trailId = trails.selectedId
  // More layers: over the panel, if one is open, until it's closed or another thing opens
  const inPanel = JSON.stringify([selected?.id, trailId, centreId, webcam?.id, place && [place.kind, place.lon, place.lat], closure && [closure.lon, closure.lat], !!draft, panorama.active])
  const drawerOver = dockDrawer?.over === inPanel ? dockDrawer.drawer : null
  const openOver = (d: Drawer | null) => setDockDrawer(d && { drawer: d, over: inPanel })
  const openLayers = () => (document.querySelector('.panel') ? openOver('layers') : setDrawer('layers'))
  const openDrawer = drawerOver ? openOver : setDrawer
  const closeTrail = trails.close
  // A trail opened takes the panel's place; a stage, camera, place, closure or hike opened takes the trail's
  const [trailFor, setTrailFor] = useState(trailId)
  if (trailId !== trailFor) {
    setTrailFor(trailId)
    if (trailId) {
      setSelected(null)
      setRouteShown(null)
      setWebcam(null)
      setPlace(null)
      setClosure(null)
      setCentreId(null)
    }
  }
  const otherPanel = !!selected || !!webcam || !!place || !!closure || !!draft || !!centreId
  useEffect(() => {
    if (otherPanel) closeTrail()
  }, [otherPanel, closeTrail])
  const myHikesShown = layers.overlays.includes('my-hikes') // the Layers drawer's My Hikes, the list's switch
  const showMyHikes = FEATURES.myHikes && ((canMyHikes && myHikesShown) || draft !== null)
  // Shadow on: the light of the hour picked, lunch time when none is
  const changeShadow = (on: boolean) => {
    if (on && lightTime === null) setLightTime(12 * 60)
    setShadow(on)
  }
  const changeLayers = (choice: LayerChoice, inActivity = activity) => {
    setLayers(choice)
    saveLayers(inActivity.id, choice)
    if (!choice.overlays.includes('webcams')) setWebcam(null) // switching the layer off closes the camera's panel
    if (!choice.overlays.includes('centres')) setCentreId(null) // and the centre's
    setPlace((p) => (p && choice.overlays.includes(p.kind) ? p : null)) // and the place's
    if (!choice.overlays.includes('closures')) setClosure(null) // and the closure's
    if (trails.trail && !choice.overlays.includes(trails.trail.kind === 'ski' ? 'xcski' : 'sledging')) closeTrail()
  }

  // Another activity: its own layers as last left (else these on its own base map, less what it turns off) and its levels
  const changeActivity = (next: Activity, leaving: 'keep' | 'deleted' = 'keep') => {
    if (next.id === activity.id) return
    activityLevels.current[activity.id] = filters.levels
    if (leaving === 'keep') saveLayers(activity.id, layers) // as it's left, even if never changed (a link's, or the defaults)
    setActivity(next)
    saveActivity(next)
    const choice = loadLayers(next.id) ?? { ...layers, base: next.baseMap ?? layers.base, overlays: withActivityOverlays(next, layers.overlays) }
    const fit = fitToActivity(next, activityLevels.current[next.id] ?? filters.levels, choice.overlays)
    setFilters({ ...filters, levels: fit.levels })
    changeLayers({ ...choice, overlays: fit.overlays }, next)
  }

  // The custom activities changed in the Activities dialog: saved; the current one, if edited, applied at once (what it turns
  // off dropped from the map), and if deleted, left for summer
  const changeActivities = (next: Activity[]) => {
    const gone = customActivities.filter((m) => !next.some((n) => n.id === m.id))
    gone.forEach((m) => deleteCustomActivityData(m.id))
    saveCustomActivities(next)
    setCustomActivities(next)
    const edited = next.find((m) => m.id === activity.id)
    if (gone.some((m) => m.id === activity.id)) changeActivity(DEFAULT_ACTIVITY, 'deleted')
    else if (edited && edited !== activity) {
      setActivity(edited)
      const fit = fitToActivity(edited, filters.levels, layers.overlays)
      setFilters((f) => ({ ...f, levels: fit.levels }))
      changeLayers({ ...layers, overlays: fit.overlays }, edited)
    }
  }
  // The usual hiking weekday: saved, and the hiking day moved to the next one
  const changeWeekday = (day: number | null) => {
    saveWeekday(day)
    if (day !== null) setFilters((f) => ({ ...f, wxDay: nextWeekday(day) }))
  }

  const [originKnown, setOriginKnown] = useState(false) // asked for, whether there is one or not
  useEffect(() => {
    fetchOrigin()
      .then(setOrigin) // optional: without it there are no station distances or connections
      .finally(() => setOriginKnown(true))
  }, [])

  // The stages again when the start station changes: their distance from it
  useEffect(() => {
    const controller = new AbortController()
    fetchStages(controller.signal)
      .then(setStages)
      .catch((e: Error) => e.name !== 'AbortError' && setStagesError(true))
    return () => controller.abort()
  }, [origin])

  useEffect(() => {
    const controller = new AbortController()
    fetchWeather(controller.signal)
      .then(setWeather)
      .catch(() => {}) // optional: without it there is no weather filter or forecast
    return () => controller.abort()
  }, [])

  // Lifts too
  useEffect(() => {
    if (!showLifts || lifts) return
    const controller = new AbortController()
    fetchLifts(controller.signal)
      .then(setLifts)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showLifts, lifts])

  // The public transport stops, once their layer is first on
  useEffect(() => {
    if (!showStops || stops !== undefined) return
    let live = true
    fetchStops()
      .then((rows) => live && setStops(rows))
      .catch(() => {}) // a network error: tried again when the layer is next switched on
    return () => {
      live = false
    }
  }, [showStops, stops])

  // The car sharing stations
  useEffect(() => {
    if (!showCarSharing || carSharing) return
    const controller = new AbortController()
    fetchCarSharing(controller.signal)
      .then(setCarSharing)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showCarSharing, carSharing])

  // The webcams: MeteoSwiss's weather cameras and the crawl's, as one layer (either alone if the other fails)
  useEffect(() => {
    if (!showWebcams || webcams) return
    const controller = new AbortController()
    Promise.allSettled([fetchWebcams(controller.signal), fetchCrawledWebcams()]).then(([meteo, crawled]) => {
      if (controller.signal.aborted) return
      const ok = <T,>(r: PromiseSettledResult<T>) => (r.status === 'fulfilled' ? r.value : null)
      if (meteo.status === 'fulfilled' || crawled.status === 'fulfilled') setWebcams(mergeWebcams(ok(meteo), ok(crawled)))
    })
    return () => controller.abort()
  }, [showWebcams, webcams])

  // Snow depth at the stations
  useEffect(() => {
    if (!showSnow || snow) return
    const controller = new AbortController()
    fetchSnow(controller.signal)
      .then(setSnow)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showSnow, snow])
  // Fresh snow at the stations
  useEffect(() => {
    if (!showFreshSnow || freshSnow) return
    const controller = new AbortController()
    fetchFreshSnow(controller.signal)
      .then(setFreshSnow)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showFreshSnow, freshSnow])
  // The snow depth model's, for the hiking day
  useEffect(() => {
    if ((showSnow || snowInActivity) && snowIndex === undefined) fetchSnowIndex().then(setSnowIndex)
  }, [showSnow, snowInActivity, snowIndex])

  // The cross-country centres
  const showCentres = layers.overlays.includes('centres')
  useEffect(() => {
    if (showCentres && !centres) fetchXcCentres().then((c) => c && setCentres(c))
  }, [showCentres, centres])
  // The SAC huts
  useEffect(() => {
    if (!showHuts || huts) return
    const controller = new AbortController()
    fetchSacHuts(controller.signal)
      .then(setHuts)
      .catch(() => {}) // the layer just stays empty (the bundle may not have them yet)
    return () => controller.abort()
  }, [showHuts, huts])

  // The places along the way, each kind once it's first switched on
  const placesWanted = PLACES.filter((p) => layers.overlays.includes(p.id) && !places[p.id]).map((p) => p.id).join(',')
  useEffect(() => {
    if (!placesWanted) return
    const controller = new AbortController()
    for (const kind of placesWanted.split(',') as PlaceKind[]) {
      fetchPlaces(kind, controller.signal)
        .then((found) => setPlaces((loaded) => ({ ...loaded, [kind]: found })))
        .catch(() => {}) // the layer just stays empty (the bundle may not have it yet)
    }
    return () => controller.abort()
  }, [placesWanted])

  // The winter trails' numbers, for their labels on the map, once an activity has them
  const winterTrails = isOn(activity, 'snowshoe') || isOn(activity, 'winter')
  useEffect(() => {
    if (!winterTrails || winterNumbers) return
    const controller = new AbortController()
    fetchWinterNumbers(controller.signal)
      .then(setWinterNumbers)
      .catch(() => {}) // the winter trails just show no number
    return () => controller.abort()
  }, [winterTrails, winterNumbers])

  // The ski trails and sledge runs, likewise
  const sportsWanted = SPORT_LINES.filter((s) => layers.overlays.includes(s.id) && !sports[s.id]).map((s) => s.id).join(',')
  useEffect(() => {
    if (!sportsWanted) return
    const controller = new AbortController()
    for (const kind of sportsWanted.split(',') as SportKind[]) {
      fetchSports(kind, controller.signal)
        .then((found) => setSports((loaded) => ({ ...loaded, [kind]: found })))
        .catch(() => {}) // the layer just stays empty (the bundle may not have it yet)
    }
    return () => controller.abort()
  }, [sportsWanted])

  // And the weather points
  useEffect(() => {
    if (!showWeather || weatherPoints) return
    const controller = new AbortController()
    fetchWeatherPoints(controller.signal)
      .then(setWeatherPoints)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showWeather, weatherPoints])
  // The map shows the weather filter's day, or today until one is picked
  const weatherDate = weatherPoints
    ? (weatherPoints.dates.includes(filters.wxDay) ? filters.wxDay : weatherPoints.dates[0] ?? null)
    : null
  const weatherModel = useCloudsSky({ on: showWeather, day: weatherDate, lightTime })

  // And the fog forecast: the hour shown for the weather filter's day
  const showFog = layers.overlays.includes('fog')
  const fogInActivity = isOn(activity, 'fog') // the calendar marks the fog forecast's days, the layer on or not
  useEffect(() => {
    if ((showFog || fogInActivity || showSunlight) && fogIndex === undefined) fetchFogIndex().then(setFogIndex)
  }, [showFog, fogInActivity, showSunlight, fogIndex])
  // the hiking day's (today when none is picked, as the dock's light), at the hour of the dock's light when one is
  // picked (the nearest the forecast has), else the day's usual hour
  const fogDay = filters.wxDay || todayIso()
  const fogDates = useMemo(() => (fogIndex ? fogDays(fogIndex) : undefined), [fogIndex])
  const fogShown = fogIndex ? fogHour(fogIndex, fogDay, lightTime === null ? undefined : Math.floor(lightTime / 60)) : null
  // The layers with no forecast for the hiking day: greyed out in the Layers drawer and the dock's Weather folder.
  // The Weather layer without a day picked shows its first
  const unavailable = useMemo(
    () => unavailableLayers({
      weather: filters.wxDay ? weather?.dates : undefined,
      fog: fogIndex && fogDays(fogIndex),
      wind: wind.index && wind.index.days.filter((d) => d.hours.length).map((d) => d.day),
      clouds: clouds.index && clouds.index.days.filter((d) => d.hours.length).map((d) => d.day),
      sunlight: clouds.index && clouds.index.days.filter((d) => d.hours.length).map((d) => d.day),
    }, filters.wxDay || todayIso()),
    [filters.wxDay, weather, fogIndex, wind.index, clouds.index],
  )
  // What the map draws: not those (the Weather layer would show another day's symbols); and in Preview's flight the
  // terrain as its camera wants it. The layers themselves don't change (nothing of it is kept)
  const mapLayers = useMemo(
    () => ({ ...layers, overlays: layers.overlays.filter((o) => !(o in unavailable)), terrain: previewing ? !previewFlat() : layers.terrain }),
    [layers, unavailable, previewing],
  )
  // The Fog filter: the hour's grid, while the layer is on and the filter picked
  const [fogGrid, setFogGrid] = useState<{ file: string; grid: FogGrid; deck: FogGrid | null } | null>(null)
  // for the Above fog filter, and for an open stage's small card on a phone (RoutePanel: in fog)
  const fogWanted = showFog && (filters.fog || !!selected) && fogIndex && fogShown ? fogShown : null
  useEffect(() => {
    if (!fogWanted || !fogIndex) return
    let live = true
    const deck = fetchDeckGrid(fogIndex, fogWanted)?.catch(() => null) ?? Promise.resolve(null) // none: overcast is never above
    Promise.all([fetchFogGrid(fogIndex, fogWanted), deck])
      .then(([grid, clouds]) => live && setFogGrid({ file: fogWanted.file, grid, deck: clouds }))
      .catch(() => {}) // no grid, no fog filter
    return () => {
      live = false
    }
  }, [fogIndex, fogWanted])
  const fogGridNow = fogWanted && fogGrid?.file === fogWanted.file ? fogGrid : null
  // The Sunlight layer: the clouds' hour, the fog's at the same time (the peaks above it in the sun) and the sun's
  // altitude then (at the time picked, else the forecast's hour)
  const sunSpots = useMemo<SunSpots | null>(() => {
    if (!showSunlight || !clouds.index || !clouds.hour) return null
    const at = clouds.hour.time
    const fogAtHour = fogIndex?.hours.find((h) => h.time === at) ?? null
    const minutes = lightTime ?? clouds.hour.hour * 60
    const { altitude } = sunPosition(clouds.day, minutes, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
    return { clouds: clouds.index, cloudsHour: clouds.hour, fog: fogAtHour ? fogIndex! : null, fogHour: fogAtHour, altitude }
  }, [showSunlight, clouds.index, clouds.hour, clouds.day, fogIndex, lightTime])
  // The Snow filter: the model's day, the same way
  const [snowGrid, setSnowGrid] = useState<{ file: string; grid: SnowGrid } | null>(null)
  // Preview's day: the hike's line, the plan's connections and lines (the plan only once it's for the day shown)
  const timeline = useMemo(
    () => (preview ? buildTimeline({ line: preview.line, hikeHours: preview.hikeHours, plan: openPlan?.plan ?? null, track: openPlan?.track ?? null, day: filters.wxDay || todayIso(), origin: origin?.name, hikeOnly: previewFlat() }) : null), // a phone: the hike alone, no trains and buses
    [preview, openPlan, filters.wxDay, origin?.name],
  )
  // The light follows Preview's clock; the time picked before comes back after
  const player = usePreview(mapInstance, timeline, previewing, setLightTime, !!preview?.skis, lightRendered)
  const canPreview = FEATURES.preview && allowed.preview
  const startPreview = (route: PreviewRoute | null) => {
    if (!route) return
    panorama.stop()
    setPreview({ ...route, lightBefore: lightTime })
  }
  const stopPreview = useCallback(() => {
    setPreview(null)
    if (preview) setLightTime(preview.lightBefore)
  }, [preview])
  const lightDay = (previewing && timeline?.day) || filters.wxDay || todayIso()
  // The sun where the route is while previewing (R12), else over the middle of Switzerland
  const sunAt = preview ? { lon: preview.centre[0], lat: preview.centre[1] } : SWISS_MIDDLE
  const lit = (shadow || previewing) && lightTime !== null // Preview always shows its clock's light
  const sun = useMemo(() => (!lit ? null : sunPosition(lightDay, lightTime, sunAt.lat, sunAt.lon)), [lit, lightDay, lightTime, sunAt.lat, sunAt.lon])
  const snowShown = snowIndex ? snowDay(snowIndex, filters.wxDay || todayIso()) : null // no day picked: today
  // for the Snow filter, and for an open stage's small card on a phone (RoutePanel: its depth)
  const snowWanted = showSnow && (!isOpen('snow', filters.snow) || !!selected) && snowShown ? snowShown : null
  useEffect(() => {
    if (!snowWanted || !snowIndex) return
    let live = true
    fetchSnowGrid(snowIndex, snowWanted)
      .then((grid) => live && setSnowGrid({ file: snowWanted.file, grid }))
      .catch(() => {}) // no grid, no snow filter
    return () => {
      live = false
    }
  }, [snowIndex, snowWanted])
  const snowGridNow = snowWanted && snowGrid?.file === snowWanted.file ? snowGrid.grid : null
  const layerTests = useMemo<LayerTests>(
    () => ({
      fog: fogGridNow ? (s) => aboveFog(fogGridNow.grid, s.bbox, s.top_m, fogGridNow.deck) : undefined,
      snow: snowGridNow ? (s) => hikeSnow(snowGridNow, s.ends, s.bbox) : undefined,
    }),
    [fogGridNow, snowGridNow],
  )

  // My Hikes, for the layer, the results list and the drawing panel's list
  const reloadMyHikes = useCallback(() => {
    fetchMyHikes()
      .then(setMyHikes)
      .catch(() => {}) // the layer and the list just stay empty
  }, [])
  useEffect(() => {
    if (FEATURES.myHikes && !myHikes) reloadMyHikes()
  }, [myHikes, reloadMyHikes])

  // The draft's line along the trails, re-routed whenever its waypoints change
  const waypoints = draft?.waypoints
  useEffect(() => {
    if (!waypoints || waypoints.length < 2) return // the panel and the map show no line then
    if (JSON.stringify(waypoints) === snappedKey.current) return
    const controller = new AbortController()
    setRouting(true)
    routeTrails(waypoints, controller.signal)
      .then((route) => {
        snappedKey.current = JSON.stringify(route.waypoints)
        setDraftRoute(route)
        setPlanError(null)
        setRouting(false) // here: the new waypoints below re-run this effect, aborting it before .finally()
        setDraft((d) => d && { ...d, waypoints: route.waypoints }) // markers move onto the trails
      })
      .catch((e: Error) => e.name !== 'AbortError' && setPlanError(e.message))
      .finally(() => !controller.signal.aborted && setRouting(false))
    return () => controller.abort()
  }, [waypoints])

  // While a point is dragged: the line routed through where it is now, one route at a time and the latest asked
  // for next, dashed over the line as it was faded; then until the line is routed again after the drop
  const [dragging, setDragging] = useState(false)
  const [dragRoute, setDragRoute] = useState<{ route: TrailRoute; index: number } | null>(null)
  const dragAsk = useRef<{ points: LonLat[]; index: number } | null>(null)
  const dragBusy = useRef(false)
  const pumpDrag = useCallback(function pump() {
    const ask = dragAsk.current
    if (dragBusy.current || !ask) return
    dragAsk.current = null
    dragBusy.current = true
    routeTrails(ask.points)
      .then((route) => setDragRoute({ route, index: ask.index }))
      .catch(() => {}) // no way there: the last line it had stays
      .finally(() => {
        dragBusy.current = false
        pump()
      })
  }, [])
  const dragWaypoints = (points: LonLat[] | null, index: number) => {
    if (!points) {
      dragAsk.current = null
      return setDragging(false)
    }
    if (!dragging) setDragRoute(null) // not the last drag's line
    setDragging(true)
    dragAsk.current = { points, index }
    pumpDrag()
  }
  const draftPreview = useMemo(() => {
    if (!drawing || (!dragging && !routing)) return null
    if (!dragRoute) return { line: null, snap: null } // the line faded while it's routed
    const { route, index } = dragRoute
    return { line: route.geometry, snap: dragging ? (route.waypoints[index] ?? null) : null }
  }, [drawing, dragging, routing, dragRoute])

  // Back (a phone's back gesture or button, or the browser's) closes the route panel instead of leaving the site:
  // an open panel has a history entry of its own, dropped again when the panel is closed in the page.
  // Declared before the URL effect below, so the stage goes into the panel's entry and not the one before it.
  // (The back is a tick late, so an effect run again straight away, as StrictMode does, can call it off.)
  const panelOpen = !!selected || !!trailId
  const pendingBack = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (!panelOpen) return
    window.clearTimeout(pendingBack.current)
    if (!window.history.state?.panel) {
      // The entry under it marked as ours first: opened from a link (#stage=…), the page's own entry has no mark yet
      // (the URL effect below runs after this one), and Back onto it would reload the page, the panel open again
      window.history.replaceState(ownState(window.history.state), '', window.location.href)
      window.history.pushState(ownState(null, { panel: true }), '', window.location.href)
    }
    const onBack = (e: PopStateEvent) => {
      if (!isOwnState(e.state)) return // a link opened in this tab: the page loads it afresh (below)
      if (e.state.panel) return // back onto the panel's own entry, from one above it (Preview's): the panel stays
      setSelected(null)
      closeTrail()
    }
    window.addEventListener('popstate', onBack)
    return () => {
      window.removeEventListener('popstate', onBack)
      pendingBack.current = window.setTimeout(() => window.history.state?.panel && window.history.back()) // closed in the page
    }
  }, [panelOpen, closeTrail])

  // Back leaves Preview (R4): it has a history entry of its own above the panel's, dropped again when it's left in
  // the page (×, Escape, its route closed). Declared before the URL effect, so mode=preview goes into that entry.
  const stopPreviewRef = useRef(stopPreview)
  useEffect(() => {
    stopPreviewRef.current = stopPreview
  })
  useEffect(() => {
    if (!previewing) return
    window.history.pushState(ownState(null, { preview: true }), '', window.location.href)
    const onBack = (e: PopStateEvent) => {
      if (isOwnState(e.state) && !e.state.preview) stopPreviewRef.current()
    }
    window.addEventListener('popstate', onBack)
    return () => {
      window.removeEventListener('popstate', onBack)
      if (window.history.state?.preview) window.history.back()
    }
  }, [previewing])

  const url = useRef('')
  const previewHike = useMemo(() => (preview?.key.startsWith('hike:') && draft ? { name: draft.name, waypoints: draft.waypoints } : null), [preview, draft])
  useEffect(() => {
    const params = new URLSearchParams()
    if (selected) params.set('stage', selected.id)
    if (trailId) params.set('trail', trailId)
    if (routeShown) params.set('route', routeShown)
    // Previewing one of My Hikes: the hike itself in the link, as its share link has it (R19)
    if (previewHike) writeHike(previewHike, params)
    writeParams(filters, params)
    if (listsTrails) writeTrailParams(trails.filters, params)
    if (camera) writeCamera(camera, params)
    writeLayers(layers, params)
    params.set('activity', activity.id)
    if (previewing) params.set('mode', 'preview')
    const hash = params.toString().replaceAll('%2C', ',').replaceAll('%2F', '/') // readable: fit=easy,medium map=11/46.6/8.1
    url.current = hash ? `#${hash}` : window.location.pathname
    window.history.replaceState(ownState(window.history.state), '', url.current)
  }, [selected, trailId, routeShown, filters, listsTrails, trails.filters, camera, layers, activity, previewing, previewHike])
  // Back to the entry before the panel: it still has the filters as they were then, so write the current ones.
  // A link typed or pasted into this tab's address bar (#route=1&stage=1.05) is a new entry with no state: the
  // page is read once, at load, so it's loaded afresh, as the link would be in a new tab
  useEffect(() => {
    const rewrite = (e: PopStateEvent) => {
      if (!isOwnState(e.state)) return window.location.reload()
      window.history.replaceState(ownState(window.history.state), '', url.current)
    }
    window.addEventListener('popstate', rewrite)
    return () => window.removeEventListener('popstate', rewrite)
  }, [])

  useEffect(() => {
    if (!selected) return
    const controller = new AbortController()
    fetchStage(selected.id, controller.signal)
      .then((detail) => {
        setStage(detail)
        if (selected.fly) setFocus(detail.bbox)
      })
      .catch((e: Error) => e.name !== 'AbortError' && setError({ id: selected.id, message: e.message }))
    return () => controller.abort()
  }, [selected])

  const favourites = useFavourites()
  // A layer chip that's hidden or greyed out (its layer off, or no forecast for the day) is left out of the query;
  // the chips (FilterPanel) are hidden or greyed out on the same conditions
  const usable = {
    weather: showWeather && !!weather?.dates.includes(filters.wxDay),
    fog: showFog && !!fogShown,
    snow: showSnow && !!snowShown,
  }
  const query = useMemo(
    () => usableFilters(filters, { weather: usable.weather, fog: usable.fog, snow: usable.snow }),
    [filters, usable.weather, usable.fog, usable.snow],
  )
  const results = useMemo(
    () => stages && stages.filter((s) => matches(query, s, weather, favourites, layerTests)),
    [stages, query, weather, favourites, layerTests],
  )
  // Of how many: the stages this activity can list (Hiking's count leaves out the snowshoe and winter trails)
  const activityTotal = useMemo(() => stages?.filter((s) => isOn(activity, s.level)).length ?? 0, [stages, activity])
  // The list follows the map: only matching stages that overlap the visible area
  const listed = useMemo(
    () => (results && inViewOnly && view ? results.filter((s) => overlaps(s.bbox, view)) : results),
    [results, inViewOnly, view],
  )
  // My Hikes in the results: by the search, the distance, time and ascent filters, and the map area like the stages
  const listedMyHikes = useMemo(
    () =>
      (myHikes?.features ?? [])
        .filter((f) => matchesMyHike(filters, f.properties))
        .filter((f) => !inViewOnly || !view || overlaps(pointsBox(f.geometry.coordinates), view))
        .map((f) => f.properties),
    [myHikes, filters, inViewOnly, view],
  )
  const mapFilter = useMemo(() => toExpression(query, stages, weather, favourites, layerTests), [query, stages, weather, favourites, layerTests])

  // Only show data that belongs to the current selection (fetches finish after it changes)
  const current = stage && stage.id === selected?.id ? stage : null
  // The open stage's summary, for its conditions on the hiking day (fog, snow) in the phone's small card
  const currentSummary = useMemo(() => (current && stages?.find((s) => s.id === current.id)) || null, [current, stages])
  const currentError = error && error.id === selected?.id ? error.message : null
  // The route previewed is gone (its panel closed, another opened): so is the preview
  const openRouteKey = current ? `stage:${current.id}` : trailId ? `trail:${trailId}` : draft && !editing ? `hike:${draft.id ?? 'shared'}` : null
  if (preview && openRouteKey !== preview.key) {
    setPreview(null)
    setLightTime(preview.lightBefore)
  }
  // A #mode=preview link: Preview once its route's line is in, and its connections (with a home station; given
  // up on after a while, the hike alone then). Leaving it, or opening something else first, calls it off
  const [linkPreview, setLinkPreview] = useState(LINK_PREVIEW)
  const [linkWaited, setLinkWaited] = useState(false)
  useEffect(() => {
    if (!LINK_PREVIEW) return
    const timer = window.setTimeout(() => setLinkWaited(true), 10_000)
    return () => window.clearTimeout(timer)
  }, [])
  if (linkPreview) {
    const route = current ? stageRoute(current) : trailId && trails.trail ? trailRoute(trails.trail) : draft && !editing && draftRoute ? hikeRoute(draft.id, draftRoute) : null
    if (route && ((originKnown && !origin) || openPlan?.plan || linkWaited)) {
      setLinkPreview(false)
      setPreview({ ...route, lightBefore: lightTime })
    }
  }

  // Clicking the map doesn't move it; navigating from the panel or the list does
  // A click on the map leaves the view alone, except on a phone (either way up), where the route panel covers much of it
  const selectFromMap = useCallback(
    (id: string | null) => {
      setSelected(id ? { id, fly: matchMedia('(max-width: 720px), (max-height: 500px)').matches } : null)
      setRouteShown(null)
      setWebcam(null)
      setPlace(null)
      setClosure(null)
      setCentreId(null)
      setTripTrack(null)
      closeTrail()
    },
    [closeTrail],
  )
  const draftKey = (d: Draft) => JSON.stringify([d.name?.trim() ?? null, d.waypoints])
  // A stored hike as a draft: an automatic name stays automatic (and stays what it was until the ends move)
  const hikeDraft = (hike: MyHike): Draft => {
    if (hike.auto_name) setAutoName({ key: endsKey(hike.geometry.coordinates), name: hike.name })
    return { id: hike.id, name: hike.auto_name ? null : hike.name, waypoints: hike.waypoints }
  }
  const dirty = !!draft && draftKey(draft) !== savedKey
  // Leaving the draft: ask first when that would lose work
  const leaveDraft = () => {
    if (draft && dirty && draft.waypoints.length && !window.confirm('Discard the unsaved hike?')) return false
    setDraft(null)
    setDraftRoute(null)
    setPlanError(null)
    return true
  }
  const openDraft = (next: Draft, route: TrailRoute | null, edit: boolean) => {
    setEditing(edit)
    snappedKey.current = JSON.stringify(next.waypoints)
    setSavedKey(draftKey(next))
    setDraft(next)
    setDraftRoute(route)
    setHistory(NO_HISTORY)
    setPlanError(null)
  }
  // The mini dock's Panorama (a trail or a saved hike open, in Navigation): pick a point; again, it closes
  const togglePanorama = canPanorama && allowed.panorama ? () => (panorama.active ? panorama.stop() : panorama.start()) : undefined
  // A forecast day clicked in a panel's Weather: the hiking day, as from the calendar
  const pickWxDay = (wxDay: string) => setFilters({ ...filters, wxDay })
  const newDraft = () => {
    if (!leaveDraft()) return
    panorama.stop() // Draw and the Panorama exclude each other
    setSelected(null)
    openDraft({ id: null, name: null, waypoints: [] }, null, true)
  }
  const openMyHike = (id: number) => {
    if (!leaveDraft()) return
    fetchMyHike(id)
      .then((hike: MyHike) => {
        setSelected(null)
        setWebcam(null)
        setPlace(null)
        setClosure(null)
        openDraft(hikeDraft(hike), hike, false)
        setFocus(hike.bbox)
      })
      .catch((e: Error) => setPlanError(e.message))
  }
  // Done with editing a saved hike: saved if it changed; Cancel: back to it as saved
  const finishEditing = () => (dirty ? saveDraft() : setEditing(false))
  const cancelEditing = () => {
    if (draft?.id == null) return
    fetchMyHike(draft.id)
      .then((hike) => openDraft(hikeDraft(hike), hike, false))
      .catch((e: Error) => setPlanError(e.message))
  }
  // Looking at a hike, a stage, webcam, place or closure picked on the map takes the panel's place
  const pickKey = [selected?.id, webcam && `${webcam.source}:${webcam.id}`, place && `${place.kind}:${place.lon},${place.lat}`, closure && `${closure.lon},${closure.lat}`].join('|')
  const [pickFor, setPickFor] = useState(pickKey)
  if (pickKey !== pickFor) {
    setPickFor(pickKey)
    if (draft && !editing && (selected || webcam || place || closure)) {
      setDraft(null)
      setDraftRoute(null)
    }
  }
  const editWaypoints = (change: (points: Draft['waypoints']) => Draft['waypoints']) => {
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur() // working on the map: the phone's keyboard goes
    setPlanError(null)
    if (!draft) return
    const next = change(draft.waypoints)
    if (JSON.stringify(next) === JSON.stringify(draft.waypoints)) return // nothing to undo
    setHistory((h) => record(h, draft.waypoints))
    setDraft((d) => d && { ...d, waypoints: next })
  }
  // Undo and Redo: back to the points before the last change, whatever it was, or forward again
  const stepHistory = (step: typeof undo) => {
    if (!draft) return
    const done = step(history, draft.waypoints)
    if (!done) return
    setPlanError(null)
    setHistory(done.history)
    setDraft((d) => d && { ...d, waypoints: done.points })
  }

  const saveDraft = () => {
    if (!draft) return
    setSaving(true)
    saveMyHike(draft.id, draftName, draft.waypoints, draft.name === null)
      .then((hike) => {
        openDraft(hikeDraft(hike), hike, false) // saved: back to looking at it
        reloadMyHikes()
        if (!layers.overlays.includes('my-hikes')) changeLayers({ ...layers, overlays: [...layers.overlays, 'my-hikes'] })
      })
      .catch((e: Error) => setPlanError(e.message))
      .finally(() => setSaving(false))
  }
  // A SchweizMobil stage as a hike of one's own, looked at in My Hikes once saved
  const copyStage = (detail: StageDetail) => {
    const name = detail.from_name === detail.to_name ? detail.route.name : `${detail.from_name} → ${detail.to_name}`
    return copyToMyHikes(name, detail.line.map(toWgs84)).then((hike) => {
      setSelected(null)
      openDraft(hikeDraft(hike), hike, false)
      reloadMyHikes()
      if (!layers.overlays.includes('my-hikes')) changeLayers({ ...layers, overlays: [...layers.overlays, 'my-hikes'] })
    })
  }
  const deleteDraft = () => {
    if (!draft || draft.id === null || !window.confirm(`Delete “${draftName}”?`)) return
    setSaving(true)
    deleteMyHike(draft.id)
      .then(() => {
        reloadMyHikes()
        setDraft(null)
        setDraftRoute(null)
      })
      .catch((e: Error) => setPlanError(e.message))
      .finally(() => setSaving(false))
  }
  const stopWalks = useMemo(() => {
    const walk = (stop: Connections['start_stop'], [lon, lat]: number[]): StopWalk[] =>
      stop?.lon != null && stop.lat != null ? [{ name: stop.name, stop: [stop.lon, stop.lat], trail: [lon, lat] }] : []
    // The open stage's (My Hikes' panel, when open, hides the stage's)
    if (!draft && current && stageStops?.for === current.id) return [...walk(stageStops.stops.start, current.start), ...walk(stageStops.stops.end, current.end)]
    if (!draft && trails.trail && trailStops) {
      const [start, end] = dayEnds(trails.trail)
      return [...walk(trailStops.start_stop, start), ...(trailStops.end_stop?.name === trailStops.start_stop?.name ? [] : walk(trailStops.end_stop, end))]
    }
    const line = draftRoute?.geometry.coordinates
    if (!planStops || !line?.length) return []
    return [...walk(planStops.start_stop, line[0]), ...walk(planStops.end_stop, line[line.length - 1])]
  }, [planStops, draftRoute, draft, current, stageStops, trails.trail, trailStops])
  // A stop's button in the stage panel: the map shows the stop and the trail end it serves
  const focusStop = ([slon, slat]: LonLat, [tlon, tlat]: LonLat) => {
    const pad = 0.002 // ~200 m, so the two aren't on the map's edge
    setFocus([Math.min(slon, tlon) - pad, Math.min(slat, tlat) - pad, Math.max(slon, tlon) + pad, Math.max(slat, tlat) + pad])
  }
  // A place picked in the search: the map shows it (MapView), a peak or village with a pin until the search changes.
  // The pick empties the search (FilterPanel, TrailFilterPanel): kept, its words would hide every stage there whose
  // name doesn't match them.
  const [foundPlace, setFoundPlace] = useState<{ place: Place; seq: number } | null>(null) // seq: picked again, shown again
  const found = useMemo(() => {
    if (!foundPlace) return null
    const { center, bbox, name } = foundPlace.place
    return { center, bbox, name, seq: foundPlace.seq, pin: !bbox && !filters.text.trim() }
  }, [foundPlace, filters.text])
  // Typing again takes the place's pin away
  const [pinText, setPinText] = useState(filters.text)
  if (filters.text !== pinText) {
    setPinText(filters.text)
    if (filters.text.trim() && foundPlace && !foundPlace.place.bbox) setFoundPlace(null)
  }
  const goToPlace = (place: Place) => setFoundPlace((f) => ({ place, seq: (f?.seq ?? 0) + 1 }))
  const selectAndFly = (id: string) => {
    if (!leaveDraft()) return
    setSelected({ id, fly: true })
    setRouteShown(null)
    setWebcam(null)
    setPlace(null)
    setClosure(null)
    setTripTrack(null)
    closeTrail()
  }
  // A weather camera takes the stage panel's place
  const openWebcam = useCallback((w: Webcam) => {
    setSelected(null)
    setRouteShown(null)
    setPlace(null)
    setClosure(null)
    setCentreId(null)
    setWebcam(w)
  }, [])
  const closeWebcam = useCallback(() => setWebcam(null), [])
  // The carousel: a camera picked there is the panel's too, so closing it leaves the last one open, the map on it
  const carouselTo = useCallback((w: Webcam) => {
    setWebcam(w)
    setCarousel(w)
  }, [])
  // So does a place
  const openPlace = useCallback((p: PlacePick) => {
    setSelected(null)
    setRouteShown(null)
    setWebcam(null)
    setClosure(null)
    setCentreId(null)
    setViewLook(null)
    setPlace(p)
  }, [])
  const closePlace = useCallback(() => setPlace(null), [])
  // A viewpoint full screen: one picked there is the panel's too, as in the webcams' carousel
  const viewFullTo = useCallback((p: PlacePick) => {
    setPlace(p)
    setViewFull(p)
  }, [])
  // And a cross-country centre
  const openCentre = useCallback((id: string) => {
    setSelected(null)
    setRouteShown(null)
    setWebcam(null)
    setClosure(null)
    setPlace(null)
    setCentreId(id)
  }, [])
  const closeCentre = useCallback(() => setCentreId(null), [])
  const centre = (centreId && centres?.find((c) => c.id === centreId)) || null
  // And the trail closures under a click
  const openClosure = useCallback((c: ClosurePick) => {
    setSelected(null)
    setRouteShown(null)
    setWebcam(null)
    setPlace(null)
    setCentreId(null)
    setClosure(c)
  }, [])
  const closeClosure = useCallback(() => setClosure(null), [])
  const close = useCallback(() => {
    setSelected(null)
    setRouteShown(null)
    closeTrail()
  }, [closeTrail])
  const map = useRef<maplibregl.Map | null>(null)

  // The draft's automatic name, again whenever its ends move: used until a name is typed (and again once it's left empty)
  const ends = draft && draftRoute && draft.waypoints.length >= 2 ? endsKey(draftRoute.geometry.coordinates) : null
  useEffect(() => {
    if (!ends || !map.current || autoName?.key === ends) return
    const [start, end] = JSON.parse(ends) as [LonLat, LonLat]
    const controller = new AbortController()
    hikeName(map.current, start, end, controller.signal).then((name) => !controller.signal.aborted && setAutoName({ key: ends, name }))
    return () => controller.abort()
  }, [ends, autoName])
  const draftName = (draft?.name ?? (ends && autoName?.key === ends ? autoName.name : null) ?? '').trim()
  const setMap = useCallback((m: maplibregl.Map) => {
    map.current = m
    setMapInstance(m)
  }, [])
  const closeCarousel = useCallback(() => {
    setCarousel(null)
    const at = webcams && webcam && placeOf(webcams, webcam)
    if (at && map.current && !map.current.getBounds().contains(at)) map.current.easeTo({ center: at })
  }, [webcams, webcam])
  // Its Go there: closed too, the map up close on the camera
  const goToWebcam = () => {
    setCarousel(null)
    const at = webcams && webcam && placeOf(webcams, webcam)
    if (at) setFocus([...at, ...at])
  }
  // The same for a viewpoint full screen
  const closeViewFull = useCallback(() => {
    setViewFull(null)
    if (place && map.current && !map.current.getBounds().contains([place.lon, place.lat])) map.current.easeTo({ center: [place.lon, place.lat] })
  }, [place])
  const goToViewpoint = () => {
    setViewFull(null)
    if (place) setFocus([place.lon, place.lat, place.lon, place.lat])
  }
  const northUp = () => void map.current?.easeTo({ bearing: 0, pitch: 0 })
  const zoom = (delta: 1 | -1) => (delta > 0 ? map.current?.zoomIn() : map.current?.zoomOut())
  const showRoute = () => {
    if (!current) return
    setRouteShown(current.route.nr)
    fetchRoute(current.route.nr).then((route) => setFocus(route.bbox))
  }
  // A link to a whole route (#route=5): its first stage opened, unless the link names one, and the whole route in view
  useEffect(() => {
    const nr = LINK.get('route')
    if (!nr) return
    fetchRoute(nr)
      .then((route) => {
        if (!LINK.get('stage') && route.stages[0]) setSelected({ id: route.stages[0].id, fly: false })
        if (!LINK_CAMERA) setFocus(route.bbox)
      })
      .catch(() => setRouteShown(null)) // no such route
  }, [])

  useEffect(() => {
    if (mode !== 'navigation') return // Escape leaves the mode instead (ModeBar)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, mode])
  // Drawing: Ctrl+Z (⌘Z) undoes the last change, Ctrl+Shift+Z or Ctrl+Y redoes it; a text field keeps its own
  useEffect(() => {
    if (mode !== 'edit') return
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      e.preventDefault()
      stepHistory(key === 'y' || e.shiftKey ? redo : undo)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // On a phone, the screen stays on while a stage, a trail or a saved hike is open: to follow it on the trail
  useWakeLock(isPhone() && !!(selected || trailId || (draft && draft.id !== null && !editing)))

  return (
    <>
      <MapView
        filter={mapFilter}
        favourites={favourites}
        highlightId={highlightId}
        stage={current}
        routeNr={current?.route.nr ?? null}
        focus={focus}
        layers={mapLayers}
        lifts={lifts}
        stops={stops}
        carSharing={carSharing}
        webcams={webcams}
        webcam={webcam}
        snow={snow}
        freshSnow={freshSnow}
        snowModel={{ index: snowIndex ?? null, day: snowShown }}
        huts={huts}
        places={places}
        sports={sports}
        winterNumbers={winterNumbers}
        weather={weatherPoints}
        weatherDate={weatherDate}
        weatherModel={weatherModel}
        fog={{ index: fogIndex ?? null, hour: fogShown }}
        wind={wind.grid}
        clouds={clouds.grid}
        sunSpots={sunSpots}
        centres={centres}
        onCentre={openCentre}
        hikingDay={filters.wxDay}
        sun={sun}
        camera={LINK_CAMERA}
        onView={(bounds, view) => {
          if (previewing) return // Preview's flight: not where the map is, nor for the link
          setView(bounds)
          setCamera(view)
        }}
        photoAt={current ? photoPoint : null}
        photos={current ? stagePhotos : NO_PHOTOS}
        onPhoto={pickPhoto}
        profileAt={profilePoint}
        found={found}
        onSelect={selectFromMap}
        onWebcam={openWebcam}
        onPlace={openPlace}
        onClosure={openClosure}
        onMap={setMap}
        myHikes={showMyHikes ? myHikes : null}
        drawing={drawing}
        busy={panorama.active || !allowed.mapClicks}
        editingId={draft?.id ?? null}
        waypoints={drawing ? draft.waypoints : []}
        draftLine={draft && draft.waypoints.length >= 2 ? draftRoute?.geometry ?? null : null}
        onAddWaypoint={(point) => editWaypoints((points) => [...points, point])}
        onMoveWaypoint={(i, point) => editWaypoints((points) => points.map((p, j) => (j === i ? point : p)))}
        onRemoveWaypoint={(i) => editWaypoints((points) => points.filter((_, j) => j !== i))}
        onInsertWaypoint={(leg, point) => editWaypoints((points) => insertAt(points, leg, point))}
        onDragWaypoints={dragWaypoints}
        draftPreview={draftPreview}
        onOpenMyHike={openMyHike}
        stopWalks={stopWalks}
        tripTrack={selected || trailId || draft || centre ? tripTrack : null}
        trails={trails.map}
      />
      <MapDrawers
        open={drawerOver ?? drawer}
        over={!!drawerOver}
        onOpen={openDrawer}
        layers={
          <LayersDrawer
            open={(drawerOver ?? drawer) === 'layers'}
            activity={activity}
            value={layers}
            onChange={changeLayers}
            levels={filters.levels}
            onLevels={(levels) => setFilters({ ...filters, levels })}
            shadow={shadow}
            onShadow={changeShadow}
            unavailable={unavailable}
          />
        }
        legend={(open) => (
          <MapLegend
            map={mapInstance}
            fog={showFog && fogIndex !== undefined ? { index: fogIndex, day: fogDay, hour: fogShown } : null}
            wind={showWind && wind.index !== undefined ? { index: wind.index, day: wind.day, hour: wind.hour } : null}
            clouds={showClouds && clouds.index !== undefined ? { index: clouds.index, day: clouds.day, hour: clouds.hour } : null}
            sunlight={showSunlight && clouds.index !== undefined ? { index: clouds.index, day: clouds.day, hour: clouds.hour } : null}
            terrain={mapLayers.terrain}
            layers={{ levels: filters.levels, overlays: mapLayers.overlays, favourites: favourites.size > 0 }}
            open={open}
            onClose={() => openDrawer(null)}
          />
        )}
        myHikes={canMyHikes && (
          <MyHikesList
            hikes={myHikes ? myHikes.features.map((f) => f.properties) : null}
            onOpen={openMyHike}
            onNew={canDraw && allowed.draw ? newDraft : undefined}
            onSettings={() => setSettingsOpen(true)}
            shown={myHikesShown}
            onShown={(on) => changeLayers({ ...layers, overlays: on ? [...layers.overlays, 'my-hikes'] : layers.overlays.filter((o) => o !== 'my-hikes') })}
          />
        )}
      />
      {listsTrails ? (
        <TrailFilterPanel
          text={filters.text}
          onText={(text) => setFilters({ ...filters, text })}
          onPlace={goToPlace}
          menu={appMenu}
          filters={trails.filters}
          onChange={(f) => {
            trails.setFilters(f)
            // Ski trails or Sledge runs picked: their layer on, else the list (the kinds on the map) would be empty
            // (only the activity's: Cross-country skiing has no sledge runs)
            const off = TRAIL_LAYERS.filter(([layer, kind]) => isOn(activity, layer) && f.kinds.includes(kind) && !layers.overlays.includes(layer)).map(([layer]) => layer)
            if (off.length) changeLayers({ ...layers, overlays: [...layers.overlays, ...off] })
          }}
          results={trails.results}
          listed={trails.listed}
          inViewOnly={inViewOnly}
          onInViewOnly={setInViewOnly}
          loadError={trails.loadError}
          total={trails.total}
          selectedId={trailId}
          onSelect={(id) => leaveDraft() && trails.open(id, true)}
          onHover={trails.setHovered}
          originName={origin?.name ?? null}
          kinds={TRAIL_LAYERS.filter(([layer]) => isOn(activity, layer)).map(([, kind]) => kind)}
          wind={!isOn(activity, 'wind') ? 'off' : wind.index === undefined ? 'loading' : wind.dayGrids ? 'ready' : wind.index && windDay(wind.index, wind.day) ? 'loading' : 'none'}
        />
      ) : (
        <FilterPanel
          filters={filters}
          onChange={setFilters}
          results={results}
          listed={listed}
          inViewOnly={inViewOnly}
          onInViewOnly={setInViewOnly}
          loadError={stagesError}
          total={activityTotal}
          selectedId={selected?.id ?? null}
          onSelect={selectAndFly}
          onHover={setHighlightId}
          originName={origin?.name ?? null}
          weather={weather}
          weatherOn={showWeather}
          fog={showFog ? (fogIndex === undefined ? 'loading' : fogShown ? 'ready' : 'none') : 'off'}
          snow={showSnow ? (snowIndex === undefined ? 'loading' : snowShown ? 'ready' : 'none') : 'off'}
          myHikes={listedMyHikes}
          onOpenMyHike={openMyHike}
          favourites={favourites}
          lists={listsHikes}
          onPlace={goToPlace}
          menu={appMenu}
        />
      )}
      {draft && (
        <MyHikesPanel
          draft={draft}
          editing={editing}
          name={draftName}
          route={draftRoute}
          routing={routing}
          error={planError}
          dirty={dirty}
          saving={saving}
          originName={origin?.name ?? null}
          onSettings={() => setSettingsOpen(true)}
          wxDay={filters.wxDay}
          onWxDay={pickWxDay}
          onConnections={setPlanStops}
          onTrack={setTripTrack}
          onStop={focusStop}
          onName={(name) => setDraft((d) => d && { ...d, name })}
          onSave={saveDraft}
          onEdit={() => setEditing(true)}
          onDelete={deleteDraft}
          onClose={leaveDraft}
          onProfilePoint={setProfilePoint}
          onPreview={canPreview && draft.id !== null && !editing && draftRoute ? () => startPreview(hikeRoute(draft.id!, draftRoute)) : undefined}
          panoramaOpen={panorama.active}
          onPanorama={editing ? undefined : togglePanorama}
          dock={mode === 'navigation'}
        />
      )}
      {mode === 'edit' && draft && (
        <EditBar
          points={draft.waypoints.length}
          saved={draft.id !== null}
          named={!!draftName}
          dirty={dirty}
          saving={saving}
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          loop={draft.waypoints.length > 1 && draft.waypoints[0].join() === draft.waypoints[draft.waypoints.length - 1].join()}
          onUndo={() => stepHistory(undo)}
          onRedo={() => stepHistory(redo)}
          onLoop={() => editWaypoints(closeLoop)}
          onReverse={() => editWaypoints((points) => [...points].reverse())}
          onClear={() => editWaypoints(() => [])}
          onSave={saveDraft}
          onDone={finishEditing}
          onCancel={cancelEditing}
          onStop={leaveDraft}
        />
      )}
      {mode === 'preview' && <PreviewBar player={player} timeline={timeline} activity={preview?.skis ? 'Ski' : 'Hike'} onExit={stopPreview} />}
      {selected && !draft && (
        <RoutePanel
          stage={current}
          originName={origin?.name ?? null}
          weather={weather}
          wxDay={filters.wxDay}
          onWxDay={pickWxDay}
          loading={!current && !currentError}
          error={currentError}
          onClose={close}
          onSelect={selectAndFly}
          onShowRoute={showRoute}
          onSettings={() => setSettingsOpen(true)}
          onProfilePoint={setProfilePoint}
          onPhotoPoint={setPhotoPoint}
          onPhotos={setStagePhotos}
          photoPick={photoPick}
          onTrack={setTripTrack}
          onStops={setStageStops}
          onStop={focusStop}
          onCopy={canMyHikes && isOn(activity, 'copy') ? copyStage : null}
          onPreview={canPreview && current ? () => startPreview(stageRoute(current)) : undefined}
          photos={FEATURES.photos && isOn(activity, 'photos')}
          favourite={!!current && favourites.has(current.id)}
          onFavourite={(on) => current && setFavourite(current.id, on)}
          dock={mode === 'navigation'}
          outOfFog={currentSummary && layerTests.fog ? layerTests.fog(currentSummary) : null}
          snowCm={currentSummary && layerTests.snow ? layerTests.snow(currentSummary) : null}
        />
      )}
      {trailId && !draft && (
        <TrailPanel
          key={trailId}
          trail={trails.trail}
          loading={trails.loading}
          error={trails.error}
          originName={origin?.name ?? null}
          wxDay={filters.wxDay}
          onWxDay={pickWxDay}
          wind={(isOn(activity, 'wind') && trailId && trails.winds?.get(trailId)) || null}
          onClose={closeTrail}
          onSettings={() => setSettingsOpen(true)}
          onProfilePoint={setProfilePoint}
          onConnections={setTrailStops}
          onTrack={setTripTrack}
          onPreview={canPreview && trails.trail?.geometry.type === 'LineString' ? () => trails.trail && startPreview(trailRoute(trails.trail)) : undefined}
          panoramaOpen={panorama.active}
          onPanorama={togglePanorama}
          dock={mode === 'navigation'}
        />
      )}
      {webcam && !draft && !selected && !panorama.active && <WebcamPanel key={`${webcam.source}:${webcam.id}`} webcam={webcam} onCarousel={() => setCarousel(webcam)} onClose={closeWebcam} />}
      {webcam && carousel === webcam && webcams && <WebcamCarousel webcam={webcam} webcams={webcams} onWebcam={carouselTo} onGo={goToWebcam} onClose={closeCarousel} />}
      {closure && !draft && !selected && !panorama.active && <ClosurePanel key={`${closure.lon},${closure.lat}`} pick={closure} onClose={closeClosure} />}
      {place && !draft && !selected && !panorama.active && (
        <PlacePanel key={`${place.kind}:${place.lon},${place.lat}`} pick={place} onClose={closePlace}
          panorama={canPanorama && allowed.panorama && mapInstance ? { main: mapInstance, sunAltitude: sun?.altitude ?? null, look: viewLook, onLook: setViewLook, full: viewFull === place, onFull: (look) => { setViewLook(look); setViewFull(place) } } : undefined} />
      )}
      {place && viewFull === place && mapInstance && (
        <ViewpointCarousel pick={place} viewpoints={places.viewpoints ?? NO_PLACES} main={mapInstance} sunAltitude={sun?.altitude ?? null} look={viewLook} onLook={setViewLook} onViewpoint={viewFullTo} onGo={goToViewpoint} onClose={closeViewFull} />
      )}
      {centre && !draft && !selected && (
        <CentrePanel
          key={centre.id}
          centre={centre}
          trailName={(id) => trails.rows?.find((r) => r.id === id)?.name}
          wxDay={filters.wxDay}
          onWxDay={pickWxDay}
          wind={isOn(activity, 'wind') ? wind.dayGrids : null}
          originName={origin?.name ?? null}
          onTrail={(id) => leaveDraft() && trails.open(id, true)}
          onClose={closeCentre}
          onSettings={() => setSettingsOpen(true)}
          onConnections={setTrailStops}
          onTrack={setTripTrack}
        />
      )}
      <LayerDock
        activity={activity}
        activities={activities}
        onActivity={(m) => changeActivity(m)}
        onEditActivities={() => setActivitiesOpen(true)}
        weatherDates={isOn(activity, 'weather') ? (weather?.dates ?? null) : []}
        fogDates={fogInActivity ? fogDates : undefined}
        snowDates={snowInActivity && snowIndex ? snowIndex.days.map((d) => d.day) : undefined}
        wxDay={filters.wxDay}
        onWxDay={(wxDay) => setFilters({ ...filters, wxDay })}
        lightTime={lightTime}
        onLightTime={previewing ? (minutes) => timeline && minutes !== null && player.seek(playAt(timeline, minutes)) : setLightTime}
        lightRendered={lightRendered}
        overlays={layers.overlays}
        onOverlay={(id) => changeLayers({ ...layers, overlays: layers.overlays.includes(id) ? layers.overlays.filter((o) => o !== id) : [...layers.overlays, id] })}
        unavailable={unavailable}
        shadow={shadow}
        onShadow={changeShadow}
        onMoreLayers={openLayers}
        mapView={{ terrain: layers.terrain, onTerrain: (terrain) => changeLayers({ ...layers, terrain }), map: mapInstance, onNorth: northUp, onZoom: zoom }}
      />
      <Compass map={mapInstance} onNorth={northUp} />
      {panorama.picking && (
        <div className="lookat-bar" role="status" aria-live="polite">
          <span className="lookat-text">{matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} where the panorama looks from</span>
          <button type="button" onClick={panorama.stop}>Cancel</button>
        </div>
      )}
      {panorama.at && mapInstance && (
        <PanoramaPanel main={mapInstance} at={panorama.at} startBearing={panorama.startBearing} sunAltitude={sun?.altitude ?? null} onFace={panorama.face} onClose={panorama.stop} />
      )}
      {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} />}
      {dataOpen && <DataDialog onMyHikesChanged={reloadMyHikes} onClose={() => setDataOpen(false)} />}
      {settingsOpen && (
        <SettingsDialog origin={origin} onOrigin={setOrigin} onWeekday={changeWeekday} onClose={() => setSettingsOpen(false)} />
      )}
      {welcomeOpen && (
        <WelcomeDialog origin={origin} onOrigin={setOrigin} onWeekday={changeWeekday}
          onClose={() => {
            finishOnboarding()
            setWelcomeOpen(false)
          }} />
      )}
      {activitiesOpen && <ActivitiesDialog activities={activities} current={activity} onChange={changeActivities} onClose={() => setActivitiesOpen(false)} />}
    </>
  )
}

/** The overlays on, and those an activity turns on when first chosen (a sport's routes) */
const withActivityOverlays = (activity: Activity, overlays: string[]) => [...new Set([...overlays, ...(activity.overlays ?? [])])]
/** An activity's layers before any choice is kept: the default ones on its own base map, with the routes it turns on */
const activityDefaults = (activity: Activity): LayerChoice => ({ ...DEFAULT_LAYERS, base: activity.baseMap ?? DEFAULT_LAYERS.base, overlays: withActivityOverlays(activity, DEFAULT_LAYERS.overlays) })

/** A line's ends as a key: the automatic name belongs to them */
const endsKey = (line: number[][]) => JSON.stringify([line[0].slice(0, 2), line[line.length - 1].slice(0, 2)])

const overlaps = ([w1, s1, e1, n1]: BBox, [w2, s2, e2, n2]: BBox) => w1 <= e2 && w2 <= e1 && s1 <= n2 && s2 <= n1

export default App
