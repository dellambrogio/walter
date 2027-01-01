import { lazy, Suspense, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { fetchMyHikes, fetchMyHike, setMyHikeDone, type MyHikeCollection, type MyHike } from '../storage/myHikes'
import { windDay } from '../data_providers/meteoswiss/api'
import { placeOf } from '../layers/webcamNeighbours'
import { type Webcam } from '../layers/webcams'
import { sheetLayout } from './shared/sheetLayout'
import { type PlaceCollection, type PlacePick } from '../data_providers/openstreetmap/api'
import type { ClosurePick } from '../layers/trails'
import { type BBox, type LonLat } from '../data_providers/swisstopo/api'
import { fetchOrigin, loadOrigin, loadWeekday, saveWeekday, type Origin } from '../storage/store'
import { suggestWords, trailOuting, type Outing, type Suggests } from './suggest/outing'
import { travelText } from './search/travel'
import { nextWeekday, todayIso, tomorrowIso } from './shared/dates'
import { fetchRoute, fetchStage, stageKey, swapStage, type StageDetail } from '../data_providers/swissmobility/api'
import type { Connections } from '../data_providers/sbb/api'
import type { TripTrack } from '../data_providers/opentransportdata/api'
import { hikeParts, trailParts } from './search/filterText'
import { HikeFilters } from './search/HikeFilters'
import { useHikePresets, useRidePresets, useTrailPresets, withLevels } from './search/presets'
import { TrailFilters } from './search/TrailFiltersForm'
import type { Place } from '../data_providers/geoadmin/api'
import { DEFAULT_LAYERS, loadLayers, saveLayers, type LayerChoice } from '../layers/overlays'
import { readLayers, type Camera } from './shared/deeplink'
import { readParams, withoutWeather, type Filters } from './search/filters'
import { RideFilters } from './search/RideFiltersForm'
import { useRideSearch } from './search/useRideSearch'
const TrailPanel = lazy(() => import('./trails/TrailPanel').then((m) => ({ default: m.TrailPanel })))
import { useTrails } from './trails/useTrails'
import { RidePanel } from './rides/RidePanel'
import { useRide } from './rides/useRide'
import { MapView, type StopWalk } from './map/MapView'
import { useWind } from './map/useWind'
import { useClouds } from './map/useClouds'
import { FEATURES } from './shared/features'
import { useDone } from './shared/useDone'
import { useFavourites } from './shared/useFavourites'
import { splitMarks, useFavouriteRides } from './rides/useRideMarks'
import { setDone } from '../storage/done'
import { setFavourite } from '../storage/favourites'
import { LEVELS } from './shared/levels'
import { BUILT_IN, fitToActivity, isOn, levelsToGoWith, overlaysToGoWith, loadActivity, activityById, saveActivity, type Activity } from './activities/activities'
import { MyHikesPanel, type EndStops } from './my-hikes/MyHikesPanel'
import { addStop, closeLoop, insertAt, redo, undo } from './my-hikes/editing'
const SettingsDialog = lazy(() => import('./dialogs/SettingsDialog').then((m) => ({ default: m.SettingsDialog })))
const MobileShell = lazy(() => import('./mobile/MobileShell').then((m) => ({ default: m.MobileShell })))
const FirstVisit = lazy(() => import('./mobile/FirstVisit').then((m) => ({ default: m.FirstVisit })))
const DeveloperDialog = lazy(() => import('./dialogs/DeveloperDialog').then((m) => ({ default: m.DeveloperDialog })))
const AboutDialog = lazy(() => import('./dialogs/AboutDialog').then((m) => ({ default: m.AboutDialog })))
const DataDialog = lazy(() => import('./dialogs/DataDialog').then((m) => ({ default: m.DataDialog })))
const FeedbackDialog = lazy(() => import('./dialogs/FeedbackDialog').then((m) => ({ default: m.FeedbackDialog })))
import { finishOnboarding, onboardingDue } from '../storage/onboarding'
const PlacePanel = lazy(() => import('./panels/PlacePanel').then((m) => ({ default: m.PlacePanel })))
const ClosurePanel = lazy(() => import('./panels/ClosurePanel').then((m) => ({ default: m.ClosurePanel })))
const ViewpointCarousel = lazy(() => import('./panels/ViewpointCarousel').then((m) => ({ default: m.ViewpointCarousel })))
const WebcamCarousel = lazy(() => import('./panels/WebcamCarousel').then((m) => ({ default: m.WebcamCarousel })))
const ViewpointPanel = lazy(() => import('./panels/ViewpointPanel').then((m) => ({ default: m.ViewpointPanel })))
const WebcamPanel = lazy(() => import('./panels/WebcamPanel').then((m) => ({ default: m.WebcamPanel })))
const PanoramaPanel = lazy(() => import('./panorama/PanoramaPanel').then((m) => ({ default: m.PanoramaPanel })))
import { usePanorama } from './panorama/usePanorama'
import { allows, modeOf } from './modes/mode'
import { Notifications } from './notification/Notifications.tsx'
import { notify, useNotice } from './notification/notifications'
import { buildTimeline } from './modes/flyover/timeline'
import { hikeRoute, rideRoute, stageRoute, trailRoute, type FlyoverRoute } from './modes/flyover/routeLine'
import { useOpenPlan } from './trip/openPlan'
import type { PlacedMyHike } from './mobile/HikesPage'
import type { MenuPage } from './mobile/AppMenu'
import { useCounting } from '../analytics/uses'
const Flyover = lazy(() => import('./modes/flyover/Flyover').then((m) => ({ default: m.Flyover })))
const CentrePanel = lazy(() => import('./centres/CentrePanel').then((m) => ({ default: m.CentrePanel })))
import { useKeyboardInset, useWakeLock } from './shared/phone'
import { isPhone } from './shared/platform'
import { LINK, LINK_CAMERA, LINK_PREVIEW, SHARED_HIKE, activityDefaults, pointsBox } from './app/link'
import type { FirstOuting } from './app/firstOuting'
import { useFirstOuting } from './app/useFirstOuting'
import { useForecast } from './app/useForecast'
import { useLinkHistory } from './app/useLinkHistory'
import { useMapData } from './app/useMapData'
import { useStageList } from './app/useStageList'
import { drawnOnPhone } from './mobile/phoneLayers'
import { useMapWeather, type MapWeatherChoice } from './mobile/mapWeather'
import { foldCard } from './mobile/wholeCard'
import { drawnWay, type PlannedWay } from './mobile/plannedWay'
import { usePlannedWay } from './mobile/usePlannedWay'
import { useDraft } from './my-hikes/useDraft'
import './App.css'

const NO_PLACES: PlaceCollection = { type: 'FeatureCollection', features: [] }
const SWITZERLAND: BBox = [5.95, 45.81, 10.5, 47.81]
const NO_MY_HIKES: PlacedMyHike[] = []
/** Opened without a link, not on a first visit: flat, round the start station if there's one */
const PLAIN = [...LINK.keys()].length === 0 && !onboardingDue(LINK)
const startBox = (): BBox => {
  const home = PLAIN ? loadOrigin() : null
  return home ? [home.lon - 0.25, home.lat - 0.15, home.lon + 0.25, home.lat + 0.15] : SWITZERLAND
}

function App() {
  const activities = BUILT_IN
  // A link's activity (preset= or mode= in older links), if this browser has it; else the one last used here
  const [activity, setActivity] = useState<Activity>(() => activityById(LINK.get('activity') ?? LINK.get('preset') ?? LINK.get('mode'), activities) ?? loadActivity(activities))
  // The levels each activity had this visit, to go back to them
  const activityLevels = useRef<Record<string, Filters['levels']>>({})
  const [filters, setFilters] = useState<Filters>(() => {
    const linked = readParams(LINK)
    const f = withoutWeather(linked) ?? linked // said below
    // No hiking day ahead (none, or one gone by): the next usual weekday, if one is set in the settings, else tomorrow
    const weekday = loadWeekday()
    const wxDay = f.wxDay >= todayIso() ? f.wxDay : weekday !== null ? nextWeekday(weekday) : tomorrowIso()
    return { ...f, wxDay, levels: fitToActivity(activity, f.levels, []).levels }
  })
  useEffect(() => {
    if (withoutWeather(readParams(LINK))) notify('Plan suggests hikes for the day’s weather.', { title: 'This link’s weather filters are no longer there' })
  }, [])
  const [selected, setSelected] = useState<{ id: string; fly: boolean; back?: boolean } | null>(() => { // back: from its end to its start
    const id = LINK.get('stage')
    return id ? { id, fly: !LINK_CAMERA && !LINK.get('route'), back: LINK.get('rev') === '1' } : null
  })
  const [routeShown, setRouteShown] = useState<string | null>(() => LINK.get('route')) // "Show whole route"
  const [camera, setCamera] = useState<Camera | null>(LINK_CAMERA)
  const [stage, setStage] = useState<StageDetail | null>(null)
  const [error, setError] = useState<{ id: string; message: string } | null>(null)
  const [focus, setFocusBox] = useState<BBox | null>(() => (SHARED_HIKE && !LINK_CAMERA ? pointsBox(SHARED_HIKE.waypoints) : null))
  // A new array each time: the map goes there again too, moved away meanwhile
  const setFocus = useCallback((box: BBox) => setFocusBox([...box]), [])
  const [profilePoint, setProfilePoint] = useState<LonLat | null>(null) // hovered in the elevation profile
  const [origin, setOrigin] = useState<Origin | null>(null)
  useKeyboardInset() // a phone's keyboard: the results sheet rises above it
  const [layers, setLayers] = useState<LayerChoice>(() => {
    const usual = loadLayers(activity.id) ?? activityDefaults(activity)
    const choice = readLayers(LINK, usual.base) ?? usual
    return { ...choice, terrain: choice.terrain && !PLAIN, overlays: fitToActivity(activity, [], choice.overlays).overlays }
  })
  const [settingsOpen, setSettingsOpen] = useState(false)
  // The menu, and the page of it that's open. Settings are opened from elsewhere too (settingsOpen): then there's no menu to go back to
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPage, setMenuPage] = useState<MenuPage | null>(null)
  const pageProps = {
    onClose: () => setMenuPage(null),
    onBack: () => {
      setMenuPage(null)
      setMenuOpen(true)
    },
  }
  const [welcomeOpen, setWelcomeOpen] = useState(() => onboardingDue(LINK)) // a first visit, not opened on a shared stage or hike
  const [startDue, setStartDue] = useState(false) // the Welcome is closed: the first hike is to open
  const [firstBox] = useState(startBox)
  const [mapWeatherOn, setMapWeather] = useState<MapWeatherChoice | null>(null) // null: off
  const stationSnow = mapWeatherOn?.conditions.filter((c) => c === 'snow' || c === 'freshsnow').join() // the stations' snow
  const dataFor = useMemo(() => (stationSnow ? [...layers.overlays, ...stationSnow.split(',')] : layers.overlays), [stationSnow, layers.overlays])
  const { lifts, stops, carSharing, webcams, snow, freshSnow, huts, centres, places, sports, winterNumbers } = useMapData(activity, dataFor)
  const [webcam, setWebcam] = useState<Webcam | null>(null) // the one open in the webcam panel
  const [viewFull, setViewFull] = useState<PlacePick | null>(null) // the viewpoint that is full screen: the panel's
  const [carousel, setCarousel] = useState<Webcam | null>(null) // the one the carousel shows, over the whole window: the panel's
  const [place, setPlace] = useState<PlacePick | null>(null) // the one open in the place panel
  const [closure, setClosure] = useState<ClosurePick | null>(null) // the trail closures clicked on
  const [centreId, setCentreId] = useState<string | null>(null) // the one open in the centre panel
  const [myHikes, setMyHikes] = useState<MyHikeCollection | null>(null)
  const map = useRef<maplibregl.Map | null>(null)
  // The hike in the My Hikes panel
  const {
    draft, setDraft, editing, setEditing, drawing, draftRoute, setDraftRoute, draftName, draftPreview, dirty,
    history, stepHistory, editWaypoints, dragWaypoints, routing, unrouted, unreachable, planError, setPlanError, saving,
    hikeDraft, openDraft, leaveDraft, finishEditing, cancelEditing, saveDraft, deleteDraft,
  } = useDraft({ map, onSaved: () => myHikeSaved(), onDeleted: () => myHikeDeleted() })
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null) // the map, once ready, for the hooks that need it
  const panorama = usePanorama(mapInstance) // the view from a point, in a panel of its own
  useNotice('panorama', panorama.picking ? { text: `${matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} where the panorama looks from`, close: { label: 'Cancel', word: true, run: panorama.stop } } : null)
  // The Flyover (mode=preview; spec R8–R18): the route flown along, over the whole app, its day from the open panel's trip planner
  const [preview, setPreview] = useState<FlyoverRoute | null>(null)
  const previewing = preview !== null
  const openPlan = useOpenPlan(preview?.key)
  const mode = modeOf({ previewing, drawing })
  const allowed = allows(mode)
  const mapWeather = useMapWeather(mode === 'navigation' ? mapWeatherOn : null, activity) // drawing a hike or in the Flyover its panel isn't there
  const [planStops, setPlanStops] = useState<EndStops | null>(null) // the stops at the ends of one of My Hikes, for the map
  // What the activity allows, of what the build has
  const canPanorama = FEATURES.panorama
  const canMyHikes = FEATURES.myHikes && isOn(activity, 'my-hikes')
  // An activity with no level and no My Hikes (the other sports) lists nothing: no filters there
  const listsHikes = canMyHikes || LEVELS.some((l) => isOn(activity, l.id))
  // An activity with the ski trails or sledge runs and no hikes (Snow sports) lists those trails instead
  const listsTrails = !listsHikes && (isOn(activity, 'xcski') || isOn(activity, 'sledging'))
  const TRAIL_LAYERS = [['xcski', 'ski'], ['sledging', 'sledge']] as const
  const activityKinds = TRAIL_LAYERS.filter(([layer]) => isOn(activity, layer)).map(([, kind]) => kind)
  const trailKinds = TRAIL_LAYERS.filter(([layer]) => layers.overlays.includes(layer)).map(([, kind]) => kind)
  // What Plan suggests from here: the hikes, those trails, or the rides whose routes are on the map (all, with none on)
  const activityRides = (['cycling', 'mtb', 'skating'] as const).filter((kind) => isOn(activity, kind))
  const ridesOn = activityRides.filter((kind) => layers.overlays.includes(kind))
  const suggests: Suggests | null = listsHikes ? 'hikes' : listsTrails ? 'trails' : activityRides.length ? 'rides' : null
  // The wind, for the hiking day and the fog's hour: on the map, in the trail panel and the Wind filter
  const showWind = layers.overlays.includes('wind')
  const wind = useWind({ layer: showWind, activity: isOn(activity, 'wind'), day: filters.wxDay || todayIso(), lightTime: null })
  // The rain, snow, clouds and storms on the map (the Clouds layer), for the same day and hour
  const showClouds = layers.overlays.includes('clouds')
  // and the sunshine where they leave the sun through (the Sunlight layer), from the same forecast
  const showSunlight = layers.overlays.includes('sunlight')
  const clouds = useClouds({ layer: showClouds || showSunlight, activity: isOn(activity, 'clouds') || isOn(activity, 'sunlight'), day: filters.wxDay || todayIso(), lightTime: null })
  const trails = useTrails({ link: LINK, on: listsTrails, kinds: trailKinds, text: filters.text, origin, onFocus: setFocus, wind: wind.dayGrids })
  const trailId = trails.selectedId
  const rides = useRide({ link: LINK, sports, onFocus: setFocus }) // the open cycling, mountain bike or skating route
  const rideId = rides.id
  const { close: closeListed } = trails
  const { close: closeRide } = rides
  const closeTrail = useCallback(() => {
    closeListed()
    closeRide()
  }, [closeListed, closeRide])
  // A trail or route opened takes the panel's place; a stage, camera, place, closure or hike opened takes the trail's
  const lineId = trailId ?? rideId
  const [lineFor, setLineFor] = useState(lineId)
  if (lineId !== lineFor) {
    setLineFor(lineId)
    if (lineId) {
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
  const myHikesShown = layers.overlays.includes('my-hikes')
  const showMyHikes = FEATURES.myHikes && ((canMyHikes && myHikesShown) || draft !== null)
  // Shadow on: the light of the hour picked, lunch time when none is
  const changeLayers = (choice: LayerChoice, inActivity = activity) => {
    setLayers(choice)
    saveLayers(inActivity.id, choice)
    if (!choice.overlays.includes('webcams')) setWebcam(null) // switching the layer off closes the camera's panel
    if (!choice.overlays.includes('centres')) setCentreId(null) // and the centre's
    setPlace((p) => (p && choice.overlays.includes(p.kind) ? p : null)) // and the place's
    setClosure((c) => (c?.overlays.some((o) => choice.overlays.includes(o)) ? c : null)) // and the closure's
    if (trails.trail && !choice.overlays.includes(trails.trail.kind === 'ski' ? 'xcski' : 'sledging')) closeTrail()
    if (rides.kind && !choice.overlays.includes(rides.kind)) closeRide()
  }

  // Another activity: its own layers as last left (else these on its own base map, less what it turns off) and its levels. The
  // route open (a stage, a trail, one of My Hikes) closes; a hike being drawn stays, as it'd be lost
  const changeActivity = (next: Activity, leaving: 'keep' | 'deleted' = 'keep') => {
    if (next.id === activity.id) return
    setSelected(null)
    setRouteShown(null)
    closeTrail()
    if (draft && !editing) {
      setDraft(null)
      setDraftRoute(null)
    }
    setPreview(null)
    activityLevels.current[activity.id] = filters.levels
    if (leaving === 'keep') saveLayers(activity.id, layers) // as it's left, even if never changed (a link's, or the defaults)
    setActivity(next)
    saveActivity(next)
    const choice = loadLayers(next.id) ?? { ...layers, base: next.baseMap ?? layers.base, overlays: overlaysToGoWith(activity, next, layers.overlays, DEFAULT_LAYERS.overlays) }
    const fit = fitToActivity(next, levelsToGoWith(activity, filters.levels, activityLevels.current[next.id]), choice.overlays)
    setFilters(withLevels(filters, fit.levels))
    changeLayers({ ...choice, overlays: fit.overlays }, next)
  }

  // The custom activities changed in the Activities dialog: saved; the current one, if edited, applied at once (what it turns
  // off dropped from the map), and if deleted, left for summer
  // The usual hiking weekday (null: tomorrow): saved, and the hiking day moved to the next one
  const changeWeekday = (day: number | null) => {
    saveWeekday(day)
    setFilters((f) => ({ ...f, wxDay: day === null ? tomorrowIso() : nextWeekday(day) }))
  }

  useEffect(() => {
    fetchOrigin()
      .then(setOrigin) // optional: without it there are no station distances or connections
  }, [])

  // The forecasts for the hiking day
  const pickDay = useCallback((wxDay: string) => setFilters((f) => ({ ...f, wxDay })), [])
  const planned = usePlannedWay(todayIso(), filters.wxDay, pickDay) // the Plan's
  const dayPlan = useOpenPlan(planned.way?.key)
  const [plannedTrack, setPlannedTrack] = useState<TripTrack | null>(null) // its connections, on the map with its hike
  const shownOverlays = useMemo(() => drawnOnPhone(layers.overlays), [layers.overlays])
  const forecast = useForecast({ activity, overlays: shownOverlays, filters, lightTime: null, stageOpen: !!selected || !!draft || !!planned.way, wind, clouds })
  const {
    weather, showWeather,
    fogIndex, fogShown, showFog,
    snowIndex, snowShown, showSnow, daySnow,
    unavailable,
  } = forecast
  // What the map draws: not those (the Weather layer would show another day's symbols). The layers themselves don't change (nothing of it is kept)
  const weatherLayers = mapWeather.overlays.join()
  const mapLayers = useMemo(
    () => ({ ...layers, overlays: [...shownOverlays.filter((o) => !(o in unavailable)), ...(weatherLayers ? weatherLayers.split(',') : [])] }),
    [layers, shownOverlays, unavailable, weatherLayers],
  )
  // The Flyover's day: the hike's line at the plan's times. Not those of another hike, the one in the phone's Plan
  const timeline = useMemo(
    () => (preview ? buildTimeline({ line: preview.line, hikeHours: preview.hikeHours, pace: preview.pace, plan: openPlan?.plan ?? null, day: filters.wxDay || todayIso() }) : null),
    [preview, openPlan, filters.wxDay],
  )
  const canPreview = FEATURES.preview && allowed.preview
  const startPreview = (route: FlyoverRoute | null) => {
    if (!route) return
    panorama.stop()
    setPreview(route)
  }
  const stopPreview = useCallback(() => setPreview(null), [])

  // My Hikes, for the layer, the results list and the drawing panel's list
  const reloadMyHikes = useCallback(() => {
    fetchMyHikes()
      .then(setMyHikes)
      .catch(() => {}) // the layer and the list just stay empty
  }, [])
  useEffect(() => {
    if (FEATURES.myHikes && !myHikes) reloadMyHikes()
  }, [myHikes, reloadMyHikes])

  const closePanel = useCallback(() => {
    setSelected(null)
    closeTrail()
  }, [closeTrail])
  const previewHike = useMemo(() => (preview?.key.startsWith('hike:') && draft ? { name: draft.name, waypoints: draft.waypoints } : null), [preview, draft])
  const allFavourites = useFavourites()
  const allDone = useDone()
  const { hikes: favourites, rides: favouriteRides } = useMemo(() => splitMarks(allFavourites), [allFavourites])
  const { hikes: done, rides: doneRides } = useMemo(() => splitMarks(allDone), [allDone])
  const rideSearch = useRideSearch({ link: LINK, on: suggests === 'rides', kinds: ridesOn.length ? ridesOn : activityRides, text: filters.text, origin, favourites: favouriteRides, done: doneRides, sports })
  useLinkHistory({
    panelOpen: !!selected || !!lineId, closePanel, previewing, stopPreview,
    selected, trailId, rideId, rideBack: rides.back, routeShown, filters, trailFilters: listsTrails ? trails.filters : null, rideFilters: suggests === 'rides' ? rideSearch.filters : null, camera, layers, activity, previewHike,
  })

  useCounting({
    activity, layers, defaults: activityDefaults(activity), stage: !!selected, trail: !!trailId, myHike: !!draft && draft.id !== null, drawing,
    plan: !!dayPlan?.plan, preview: previewing, panorama: panorama.active, myHikesList: false,
  })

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
  }, [selected, setFocus])

  const favouriteRideLines = useFavouriteRides(favouriteRides, sports)
  // My Hikes on the map: without those done while Hide done is on, as the stages; and whether the one open is
  const myHikesOnMap = useMemo(
    () => (myHikes && filters.hideDone ? { ...myHikes, features: myHikes.features.filter((f) => !f.properties.done) } : myHikes),
    [myHikes, filters.hideDone],
  )
  const myHikesListed = useMemo(() => myHikes?.features.map((f) => ({ ...f.properties, bbox: pointsBox(f.geometry.coordinates) })) ?? NO_MY_HIKES, [myHikes])
  const draftDone = !!draft && !!myHikes?.features.find((f) => f.properties.id === draft.id)?.properties.done
  const pickCanton = useCallback((canton: string) => setFilters((f) => ({ ...f, canton })), [])
  const { stages, stagesError, everywhere, results, mapFilter } = useStageList({ activity, filters, origin, forecast, favourites, done })

  // The filters, for what the activity lists
  const windState = !isOn(activity, 'wind') ? 'off' : wind.index === undefined ? 'loading' : wind.dayGrids ? 'ready' : wind.index && windDay(wind.index, wind.day) ? 'loading' : 'none'
  const changeTrailFilters = (f: typeof trails.filters) => {
    trails.setFilters(f)
    // Ski trails or Sledge runs picked: their layer on, else the list (the kinds on the map) would be empty
    // (only the activity's: Cross-country skiing has no sledge runs)
    const off = TRAIL_LAYERS.filter(([layer, kind]) => isOn(activity, layer) && f.kinds.includes(kind) && !layers.overlays.includes(layer)).map(([layer]) => layer)
    if (off.length) changeLayers({ ...layers, overlays: [...layers.overlays, ...off] })
  }
  const hikesPresets = useHikePresets(filters, hikeParts(filters, { weather: showWeather, fog: showFog, snow: showSnow }).length, setFilters)
  const trailsPresets = useTrailPresets(trails.filters, trailParts(trails.filters, { wind: windState !== 'off', kinds: activityKinds.length > 1 }).length, changeTrailFilters)
  const changeRideFilters = (f: typeof rideSearch.filters) => {
    rideSearch.setFilters(f)
    // One kind picked: its layer on, as the trails'
    const off = activityRides.filter((kind) => f.kinds.length === 1 && f.kinds[0] === kind && !layers.overlays.includes(kind))
    if (off.length) changeLayers({ ...layers, overlays: [...layers.overlays, ...off] })
  }
  const ridesPresets = useRidePresets(rideSearch.filters, changeRideFilters)
  const presets = listsTrails ? trailsPresets : suggests === 'rides' ? ridesPresets : hikesPresets
  const [hovered, setHovered] = useState<string | null>(null) // the hike whose row or card the mouse is on
  // How often something was picked on the map: in a wide window it opens over the list or the plan
  const [mapPicks, setMapPicks] = useState(0)
  const fromMap = <A extends unknown[]>(open: (...what: A) => void) => (...what: A) => {
    if (what[0] !== null) setMapPicks((n) => n + 1) // null: beside everything
    open(...what)
  }
  const trailsOnMap = useMemo(() => ({ ...trails.map, onTrail: (id: string) => { setMapPicks((n) => n + 1); trails.map.onTrail(id) } }), [trails.map])
  const [foundPlace, setFoundPlace] = useState<{ place: Place; seq: number } | null>(null) // seq: picked again, shown again
  // Only show data that belongs to the current selection (fetches finish after it changes)
  const back = !!selected?.back
  const current = useMemo(() => (stage && stage.id === selected?.id ? (back ? swapStage(stage) : stage) : null), [stage, selected?.id, back])
  // The open stage's summary, for its conditions on the hiking day (fog, snow) in the phone's small card
  const currentError = error && error.id === selected?.id ? error.message : null
  // The route previewed is gone (its panel closed, another opened): so is the flyover
  const openRouteKey = current ? stageKey(current) : trailId ? `trail:${trailId}` : draft && !editing ? `hike:${draft.id ?? 'shared'}` : rideId && !draft ? `ride:${rideId}${rides.back ? ':back' : ''}` : null
  const rideFlown = useMemo(() => (rideId && rides.kind && rides.ride ? rideRoute(rideId, rides.kind, rides.ride, rides.stage, rides.back) : null), [rideId, rides.kind, rides.ride, rides.stage, rides.back])
  if (preview && openRouteKey !== preview.key) setPreview(null)
  // A #mode=preview link: the Flyover once its route's line is in. Leaving it, or opening something else first, calls it off
  const [linkPreview, setLinkPreview] = useState(LINK_PREVIEW)
  if (linkPreview) {
    const route = current ? stageRoute(current) : trailId && trails.trail ? trailRoute(trails.trail) : draft && !editing && draftRoute ? hikeRoute(draft.id, draftRoute) : draft ? null : rideFlown
    if (route) {
      setLinkPreview(false)
      setPreview(route)
    }
  }

  // Clicking the map doesn't move it; navigating from the panel or the list does
  // A click on the map leaves the view alone, except on a phone (either way up), where the route panel covers much of it
  const selectFromMap = useCallback(
    (id: string | null) => {
      if (!id && foldCard()) return // nothing there: a whole card on a phone comes small first
      setSelected(id ? { id, fly: matchMedia('(max-width: 720px), (max-height: 500px)').matches } : null)
      setRouteShown(null)
      setWebcam(null)
      setPlace(null)
      setClosure(null)
      setCentreId(null)
      closeTrail()
    },
    [closeTrail],
  )
  // The mini dock's Panorama (a trail open, in Navigation): pick a point; again, it closes
  const togglePanorama = canPanorama && allowed.panorama ? () => (panorama.active ? panorama.stop() : panorama.start()) : undefined
  // A forecast day clicked in a panel's Weather: the hiking day, as from the calendar
  const pickWxDay = (wxDay: string) => setFilters((f) => ({ ...f, wxDay }))
  const newHike = () => {
    if (!leaveDraft()) return false
    selectFromMap(null)
    panorama.stop()
    if (previewing) stopPreview()
    openDraft({ id: null, name: null, waypoints: [] }, null, true)
    return true
  }
  const openMyHike = (id: number, fly = true) => {
    if (!leaveDraft()) return
    panorama.stop()
    if (previewing) stopPreview()
    fetchMyHike(id)
      .then((hike: MyHike) => {
        setSelected(null)
        setWebcam(null)
        setPlace(null)
        setClosure(null)
        openDraft(hikeDraft(hike), hike, false)
        if (fly) setFocus(hike.bbox)
      })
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
  // A hike saved, or some imported: in the list, and on the map
  const myHikeSaved = () => {
    reloadMyHikes()
    if (canMyHikes && !layers.overlays.includes('my-hikes')) changeLayers({ ...layers, overlays: [...layers.overlays, 'my-hikes'] })
  }
  const myHikeDeleted = () => {
    reloadMyHikes()
    if (planned.way && planned.way.id === `hike:${draft?.id}`) planned.plan(null)
  }
  // A SchweizMobil stage as a hike of one's own, looked at in My Hikes once saved
  const stopWalks = useMemo(() => {
    const walk = (stop: Connections['start_stop'], [lon, lat]: number[]): StopWalk[] =>
      stop?.lon != null && stop.lat != null ? [{ name: stop.name, stop: [stop.lon, stop.lat], trail: [lon, lat] }] : []
    const line = draftRoute?.geometry.coordinates
    if (!planStops || !line?.length) return []
    return [...walk(planStops.start_stop, line[0]), ...walk(planStops.end_stop, line[line.length - 1])]
  }, [planStops, draftRoute])
  // A stop's button in the stage panel: the map shows the stop and the trail end it serves
  const focusStop = ([slon, slat]: LonLat, [tlon, tlat]: LonLat) => {
    const pad = 0.002 // ~200 m, so the two aren't on the map's edge
    setFocus([Math.min(slon, tlon) - pad, Math.min(slat, tlat) - pad, Math.max(slon, tlon) + pad, Math.max(slat, tlat) + pad])
  }
  // A place picked in the search: the map shows it (MapView), a peak or village with a pin, and its name stands in the
  // search box until that's typed in or cleared. It's no filter: as words, it would hide every stage there whose name
  // doesn't have it.
  const found = useMemo(() => {
    if (!foundPlace) return null
    const { center, bbox, name } = foundPlace.place
    return { center, bbox, name, seq: foundPlace.seq, pin: !bbox }
  }, [foundPlace])
  const search = (text: string) => {
    setFilters((f) => ({ ...f, text })) // only its own part: Clear also clears the rest in the same tap
    setFoundPlace(null)
  }
  // What was open elsewhere closes; a hike being drawn stays: the place is where to draw it
  const goToPlace = (picked: Place): boolean => {
    if (!editing && !leaveDraft()) return false
    panorama.stop()
    setSelected(null)
    setRouteShown(null)
    setWebcam(null)
    setPlace(null)
    setClosure(null)
    setCentreId(null)
    closeTrail()
    setFilters((f) => ({ ...f, text: '' }))
    setFoundPlace((f) => ({ place: picked, seq: (f?.seq ?? 0) + 1 }))
    return true
  }
  const selectAndFly = (id: string, back = false) => {
    if (!leaveDraft()) return
    setSelected({ id, fly: true, back })
    setRouteShown(null)
    setWebcam(null)
    setPlace(null)
    setClosure(null)
    closeTrail()
  }
  const showWay = (way: PlannedWay, fly: boolean) => {
    if (way.mine) {
      if (way.id === `hike:${draft?.id}`) return fly && setFocus(way.bbox)
      const id = Number(way.id.slice('hike:'.length))
      if (id) openMyHike(id, fly)
    } else if (way.kind === 'ride') {
      rides.openId(way.id, way.back)
      if (fly) setFocus(way.bbox)
    } else if (way.kind !== 'hike') trails.open(way.id, fly)
    else if (fly) selectAndFly(way.id, way.back)
    else setSelected({ id: way.id, fly: false, back: way.back })
  }
  // One of My Hikes as it's looked at, to plan; what's planned goes with a change to it
  const mine = useMemo(() => (draft && !editing && draftRoute && draft.waypoints.length >= 2 ? drawnWay({ id: draft.id, name: draftName, typed: draft.name, waypoints: draft.waypoints }, draftRoute) : null), [draft, editing, draftRoute, draftName])
  const { way: plannedWay, step: plannedStep, plan: planWay } = planned
  const outdated = !!mine && !dirty && plannedWay?.key === mine.key && plannedWay !== mine
  useEffect(() => {
    if (outdated) planWay(mine, plannedStep)
  }, [outdated, mine, plannedStep, planWay])
  // The card of the ride, ski trail or one of My Hikes open (also while it's drawn): the shell shows it, as it leads to its Plan
  const lineCard = draft ? (onPlan: (way: PlannedWay) => void, plannedKey: string | null) => (
    <MyHikesPanel
      draft={draft}
      way={mine}
      planned={plannedKey}
      onPlan={onPlan}
      editing={editing}
      name={draftName}
      route={draftRoute}
      routing={routing}
      error={planError}
      dirty={dirty}
      saving={saving}
      onConnections={setPlanStops}
      onStop={focusStop}
      onAddStop={(end, stop) => editWaypoints((points) => addStop(points, end, stop))}
      onName={(name) => setDraft((d) => d && { ...d, name })}
      onSave={saveDraft}
      onEdit={() => setEditing(true)}
      onFinish={finishEditing}
      onCancel={draft.id !== null ? cancelEditing : leaveDraft}
      unrouted={unrouted}
      tools={{
        points: draft.waypoints.length,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        loop: draft.waypoints.length > 1 && draft.waypoints[0].join() === draft.waypoints[draft.waypoints.length - 1].join(),
        onUndo: () => stepHistory(undo),
        onRedo: () => stepHistory(redo),
        onLoop: () => editWaypoints(closeLoop),
        onReverse: () => editWaypoints((points) => [...points].reverse()),
        onClear: () => editWaypoints(() => []),
      }}
      done={draftDone}
      onDone={(on) => draft.id !== null && void setMyHikeDone(draft.id, on).then(reloadMyHikes)}
      onDelete={deleteDraft}
      onClose={leaveDraft}
      onProfilePoint={setProfilePoint}
      onPreview={canPreview && draft.id !== null && !editing && draftRoute ? () => startPreview(hikeRoute(draft.id!, draftRoute)) : undefined}
      dock={mode === 'navigation'}
    />
  ) : !lineId ? null : (onPlan: (way: PlannedWay) => void, plannedKey: string | null) => (
    <>
      {rideId && (
        <RidePanel id={rides.route!} stage={rides.stage} back={rides.back} onSwap={rides.turn} day={filters.wxDay || todayIso()}
          favourites={favouriteRides} onFavourite={setFavourite} done={doneRides} onDone={setDone} ride={rides.ride} error={rides.error} here={rides.here} onRide={rides.swap} onStage={rides.goTo} onClose={closeRide} onProfilePoint={setProfilePoint} onPreview={canPreview && rideFlown ? () => startPreview(rideFlown) : undefined} planned={plannedKey} onPlan={onPlan} dock={mode === 'navigation'} />
      )}
      {trailId && (
        <Suspense fallback={null}>
        <TrailPanel
          key={trailId}
          trail={trails.trail}
          loading={trails.loading}
          error={trails.error}
          onClose={closeTrail}
          onProfilePoint={setProfilePoint}
          onPreview={canPreview && trails.trail?.geometry.type === 'LineString' ? () => trails.trail && startPreview(trailRoute(trails.trail)) : undefined}
          panoramaOpen={panorama.active}
          onPanorama={togglePanorama}
          planned={plannedKey}
          onPlan={onPlan}
          dock={mode === 'navigation'}
        />
        </Suspense>
      )}
    </>
  )
  const pickSuggestion = (picked: Outing, back = false) => {
    if (suggests !== 'hikes' && !leaveDraft()) return
    if (suggests === 'hikes') selectAndFly(picked.id, back)
    else if (suggests === 'trails') trails.open(picked.id, true)
    else openRide(picked.id, picked.bbox)
  }
  const openRide = (id: string, bbox?: Outing['bbox']) => {
    rides.openId(id)
    if (bbox) setFocus(bbox)
  }
  // A new visitor's first view: a hike, a ride or a ski trail, open and in 3D. Nothing found, or something opened before: as it is
  const trailOutings = useMemo(() => trails.results?.map(trailOuting) ?? null, [trails.results])
  const listed = suggests === 'hikes' ? everywhere : suggests === 'rides' ? rideSearch.results : trailOutings
  const first = useFirstOuting({ on: welcomeOpen || startDue, outings: listed, origin, numbers: winterNumbers })
  if (startDue && (otherPanel || lineId)) setStartDue(false)
  const openFirst = useEffectEvent((found: FirstOuting | null) => {
    setStartDue(false)
    if (!found) return
    const { outing, km } = found
    changeLayers({ ...layers, terrain: true })
    if (suggests === 'hikes') setSelected({ id: outing.id, fly: false })
    else if (suggests === 'trails') trails.open(outing.id, false)
    else rides.openId(outing.id)
    setFocus(outing.bbox) // now, with the tilt: one move
    const one = suggestWords(suggests ?? 'hikes', activityKinds).one
    notify(`${km === null || !origin ? 'One of the country’s famous places.' : `Near ${origin.name}, ${travelText(km)} away.`} More in the list.`, { title: `A ${one} to start with` })
  })
  useEffect(() => {
    if (startDue && first !== undefined) openFirst(first)
  }, [startDue, first])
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

  const setMap = useCallback((m: maplibregl.Map) => {
    map.current = m
    setMapInstance(m)
  }, [setMapInstance])
  // The map on what a card shows, if it isn't in view: on a phone, above the card
  const showAbove = (at: LonLat | null | undefined, card: number) => {
    const m = map.current
    if (!m || !at) return
    const { clientWidth, clientHeight } = m.getContainer()
    const under = sheetLayout() ? card + 56 : 0 // the tabs too
    const { x, y } = m.project(at)
    if (x < 20 || x > clientWidth - 20 || y < 70 || y > clientHeight - under - 20) m.easeTo({ center: at, offset: [0, (60 - under) / 2] })
  }
  const closeCarousel = useCallback(() => setCarousel(null), [])
  // Its Go there: closed too, the map up close on the camera
  const goToWebcam = () => {
    setCarousel(null)
    const at = webcams && webcam && placeOf(webcams, webcam)
    if (at) setFocus([...at, ...at])
  }
  // The same for a viewpoint full screen
  const closeViewFull = useCallback(() => setViewFull(null), [])
  const goToViewpoint = () => {
    setViewFull(null)
    if (place) setFocus([place.lon, place.lat, place.lon, place.lat])
  }
  // My location: where you are now, so the day and the hour are now's too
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
  }, [setFocus])

  useEffect(() => {
    if (mode !== 'navigation') return // Escape leaves the mode instead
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

  const filterFields = suggests === 'rides' ? (
      <RideFilters filters={rideSearch.filters} onChange={changeRideFilters}
        originName={origin?.name ?? null} kinds={activityRides} known={rideSearch.known} anyDone={doneRides.size > 0} />
    ) : listsTrails ? (
      <TrailFilters filters={trails.filters} onChange={changeTrailFilters}
        originName={origin?.name ?? null} kinds={activityKinds} wind={windState} />
    ) : (
      <HikeFilters filters={filters} onChange={setFilters} originName={origin?.name ?? null}
        weather={!showWeather ? 'off' : !weather ? 'loading' : weather.dates.includes(filters.wxDay) ? 'ready' : 'none'}
        fog={showFog ? (fogIndex === undefined ? 'loading' : fogShown ? 'ready' : 'none') : 'off'}
        snow={showSnow ? (snowIndex === undefined ? 'loading' : snowShown ? 'ready' : 'none') : 'off'}
        anyDone={done.size > 0 || !!myHikes?.features.some((f) => f.properties.done)} />
    )

  // On a phone, the screen stays on while a stage, a trail or a saved hike is open: to follow it on the trail
  useWakeLock(isPhone() && !!(selected || lineId || (draft && draft.id !== null && !editing)))

  return (
    <>
      <MapView
        filter={mapFilter}
        favourites={favourites}
        done={done}
        highlightId={hovered}
        stage={current}
        routeNr={current?.route.nr ?? null}
        focus={focus}
        startBox={firstBox}
        layers={mapLayers}
        lifts={lifts}
        stops={stops}
        carSharing={carSharing}
        webcams={webcams}
        webcam={webcam}
        snow={snow}
        freshSnow={freshSnow}
        huts={huts}
        place={place}
        places={places}
        sports={rideSearch.onMap}
        winterNumbers={winterNumbers}
        {...mapWeather.onMap}
        centres={centres}
        centre={centre}
        onCentre={fromMap(openCentre)}
        hikingDay={filters.wxDay}
        camera={LINK_CAMERA}
        onView={(_, view) => {
          if (previewing) return // the Flyover's: not where the map is, nor for the link
          setCamera(view)
        }}
        profileAt={profilePoint}
        found={found}
        onSelect={fromMap(selectFromMap)}
        onWebcam={fromMap(openWebcam)}
        onPlace={fromMap(openPlace)}
        onClosure={fromMap(openClosure)}
        onMap={setMap}
        myHikes={showMyHikes ? myHikesOnMap : null}
        drawing={drawing}
        busy={panorama.active || !allowed.mapClicks}
        editingId={draft?.id ?? null}
        waypoints={drawing && draft ? draft.waypoints : []}
        draftLine={draft && draft.waypoints.length >= 2 ? draftRoute?.geometry ?? null : null}
        onAddWaypoint={(point) => editWaypoints((points) => [...points, point])}
        onMoveWaypoint={(i, point) => editWaypoints((points) => points.map((p, j) => (j === i ? point : p)))}
        onRemoveWaypoint={(i) => editWaypoints((points) => points.filter((_, j) => j !== i))}
        onInsertWaypoint={(leg, point) => editWaypoints((points) => insertAt(points, leg, point))}
        onDragWaypoints={dragWaypoints}
        draftPreview={draftPreview}
        unreachable={unreachable}
        onOpenMyHike={fromMap(openMyHike)}
        stopWalks={stopWalks}
        tripTrack={openRouteKey && planned.way?.key === openRouteKey ? plannedTrack : null}
        trails={trailsOnMap}
        favouriteRides={favouriteRideLines}
        ride={draft ? null : rides.onMap}
        onRides={fromMap((here, at) => {
          if (!leaveDraft()) return
          closeListed()
          rides.open(here, at)
        })}
      />
      <Suspense fallback={null}>
        <MobileShell
          hidden={mode !== 'navigation'}
          welcome={welcomeOpen}
          map={mapInstance}
          zoom={camera?.zoom ?? 7.3}
          menu={{ open: menuOpen, onOpen: setMenuOpen, onPage: (page) => { setMenuOpen(false); setMenuPage(page) } }}
          onSettings={() => setSettingsOpen(true)}
          activity={activity}
          activities={activities}
          onActivity={(m) => changeActivity(m)}
          levels={filters.levels}
          layers={layers}
          onLayers={changeLayers}
          mapWeather={{ value: mapWeatherOn, onChange: setMapWeather, shown: mapWeather }}
          suggests={suggests}
          suggestions={{ trails: trails.results, trailKinds: activityKinds, rideKinds: ridesOn.length ? ridesOn : activityRides, rideIds: rideSearch.ids, origin, numbers: winterNumbers }}
          text={filters.text}
          onText={search}
          place={foundPlace?.place ?? null}
          onPlace={goToPlace}
          stages={stages}
          everywhere={everywhere}
          results={results}
          foundRides={rideSearch.found}
          failed={stagesError}
          canton={filters.canton}
          onCanton={pickCanton}
          onFocus={setFocus}
          presets={presets}
          filterFields={filterFields}
          favourites={favourites}
          favouriteRides={favouriteRides}
          myHikes={canMyHikes ? myHikesListed : NO_MY_HIKES}
          onMyHike={openMyHike}
          onNewHike={canMyHikes && FEATURES.drawHike && isOn(activity, 'draw') ? newHike : undefined}
          onMyHikesChanged={myHikeSaved}
          hasMyHikes={canMyHikes}
          done={done}
          doneRides={doneRides}
          onSelect={pickSuggestion}
          onWay={showWay}
          openKey={openRouteKey}
          lineCard={lineCard}
          onHover={setHovered}
          mapPicks={mapPicks}
          openId={selected?.id ?? lineId ?? (draft ? `hike:${draft.id}` : null)}
          panelOpen={otherPanel || !!lineId}
          onClosePanel={() => {
            if (!leaveDraft()) return
            panorama.stop()
            selectFromMap(null)
          }}
          card={selected && !draft ? {
            stage: current, error: currentError, saved: !!current && favourites.has(current.id), onSave: (on) => current && setFavourite(current.id, on), onClose: close,
            done: !!current && done.has(current.id), onDone: (on) => current && setDone(current.id, on),
            onFlyover: canPreview && current ? () => startPreview(stageRoute(current)) : undefined,
            onSwap: () => setSelected((s) => s && { ...s, fly: false, back: !s.back }), onProfilePoint: setProfilePoint,
          } : null}
          planned={planned}
          day={filters.wxDay}
          onDay={pickWxDay}
          weather={weather}
          daySnow={daySnow}
          originName={origin?.name ?? null}
          onTrack={setPlannedTrack}
        />
      </Suspense>
      <Suspense fallback={null}>
      {webcam && !draft && !selected && !panorama.active && <WebcamPanel key={`${webcam.source}:${webcam.id}`} webcam={webcam} onFull={() => setCarousel(webcam)} onUp={(h) => showAbove(webcams && placeOf(webcams, webcam), h)} onClose={closeWebcam} />}
      {webcam && carousel === webcam && webcams && <WebcamCarousel webcam={webcam} webcams={webcams} onWebcam={carouselTo} onGo={goToWebcam} onClose={closeCarousel} />}
      {closure && !draft && !selected && !panorama.active && <ClosurePanel key={`${closure.lon},${closure.lat}`} pick={closure} onClose={closeClosure} />}
      {place && !draft && !selected && !panorama.active && place.kind !== 'viewpoints' && <PlacePanel key={`${place.kind}:${place.lon},${place.lat}`} pick={place} onUp={(h) => showAbove([place.lon, place.lat], h)} onClose={closePlace} />}
      {place?.kind === 'viewpoints' && !draft && !selected && !panorama.active && (
        <ViewpointPanel key={`${place.lon},${place.lat}`} pick={place} onUp={(h) => showAbove([place.lon, place.lat], h)} onClose={closePlace}
          view={canPanorama && allowed.panorama && mapInstance ? { main: mapInstance, full: viewFull === place, onFull: () => setViewFull(place) } : undefined} />
      )}
      {place && viewFull === place && mapInstance && (
        <ViewpointCarousel pick={place} viewpoints={places.viewpoints ?? NO_PLACES} main={mapInstance} sunAltitude={null} onViewpoint={viewFullTo} onGo={goToViewpoint} onClose={closeViewFull} />
      )}
      {centre && !draft && !selected && (
        <CentrePanel
          key={centre.id}
          centre={centre}
          trailName={(id) => trails.rows?.find((r) => r.id === id)?.name}
          wxDay={filters.wxDay}
          onTrail={(id) => leaveDraft() && trails.open(id, true)}
          onClose={closeCentre}
          dock={mode === 'navigation'}
        />
      )}
      {panorama.at && mapInstance && (
        <PanoramaPanel main={mapInstance} at={panorama.at} startBearing={panorama.startBearing} sunAltitude={null} onFace={panorama.face} onClose={panorama.stop} />
      )}
      {preview && timeline && <Flyover key={preview.key} name={current ? `${current.route.name}: ${current.from_name} → ${current.to_name}` : trails.trail?.name || draft?.name || (rides.ride && [rides.ride.name, rides.stage && `${rides.stage.from} → ${rides.stage.to}`].filter(Boolean).join(': ')) || 'Flyover'} line={preview.line} timeline={timeline} onExit={stopPreview} />}
      {menuPage === 'about' && <AboutDialog {...pageProps} />}
      {menuPage === 'developer' && <DeveloperDialog {...pageProps} />}
      {menuPage === 'data' && <DataDialog onMyHikesChanged={myHikeSaved} {...pageProps} />}
      {menuPage === 'feedback' && <FeedbackDialog activity={activity} {...pageProps} />}
      {menuPage === 'settings' && <SettingsDialog origin={origin} onOrigin={setOrigin} onWeekday={changeWeekday} {...pageProps} />}
      {settingsOpen && (
        <SettingsDialog origin={origin} onOrigin={setOrigin} onWeekday={changeWeekday} onClose={() => setSettingsOpen(false)} />
      )}
      {welcomeOpen && (
        <FirstVisit activities={activities} activity={activity} onActivity={(m) => changeActivity(m)} origin={origin} onOrigin={setOrigin}
          onClose={() => {
            finishOnboarding()
            setWelcomeOpen(false)
            // Not over a link's own view of some place
            setStartDue(!LINK_CAMERA || LINK_CAMERA.zoom < 8.7)
          }} />
      )}
      </Suspense>
      <Notifications />
    </>
  )
}

export default App
