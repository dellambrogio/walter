import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { copyToMyHikes, fetchMyHikes, fetchMyHike, setMyHikeDone, type MyHikeCollection, type MyHike } from '../storage/myHikes'
import { windDay } from '../data_providers/meteoswiss/api'
import { placeOf } from '../layers/webcamNeighbours'
import { type Webcam } from '../layers/webcams'
import { type PlaceCollection, type PlacePick } from '../data_providers/openstreetmap/api'
import type { ClosurePick } from '../layers/trails'
import { type BBox, type LonLat } from '../data_providers/swisstopo/api'
import { toWgs84 } from '../data_providers/swisstopo/geo'
import { fetchOrigin, loadWeekday, saveWeekday, type Origin } from '../storage/store'
import { markSuggested, suggestDue } from '../storage/suggested'
import { suggestWords, type Outing, type Suggests } from './suggest/outing'
import { dayName, nextWeekday, nowHour, todayIso, tomorrowIso } from './shared/dates'
import { sunPosition, SWISS_MIDDLE } from './shared/sun'
import { fetchRoute, fetchStage, stageKey, swapStage, type StageDetail } from '../data_providers/swissmobility/api'
import type { Connections, StageStops } from '../data_providers/sbb/api'
import type { TripTrack } from '../data_providers/opentransportdata/api'
import { FilterPanel, type ListAsked } from './search/FilterPanel'
import { FiltersDrawer } from './search/FiltersDrawer'
import { foundText, hikeParts, trailParts } from './search/filterText'
import { HikeFilters } from './search/HikeFilters'
import { PresetChip } from './search/PresetChip'
import { useHikePresets, useRidePresets, useTrailPresets, withLevels } from './search/presets'
import { TrailFilters } from './search/TrailFiltersForm'
import type { Place } from '../data_providers/geoadmin/api'
import { DEFAULT_LAYERS, loadLayers, saveLayers, type LayerChoice } from '../layers/overlays'
import { readLayers, type Camera } from './shared/deeplink'
import { LayerDock } from './dock/LayerDock'
import { LayersDrawer } from './dock/LayersDrawer'
import { MapDrawers, type Drawer } from './map/MapDrawers'
import { MapButtons } from './map/MapControls'
import { readParams, type Filters } from './search/filters'
import { TrailFilterPanel } from './search/TrailFilterPanel'
import { RideSearchPanel } from './search/RideSearchPanel'
import { RideFilters } from './search/RideFiltersForm'
import { useRideSearch } from './search/useRideSearch'
const TrailPanel = lazy(() => import('./trails/TrailPanel').then((m) => ({ default: m.TrailPanel })))
import { dayEnds } from './trails/trailText'
import { useTrails } from './trails/useTrails'
import { RidePanel } from './rides/RidePanel'
import { useRide } from './rides/useRide'
import { MapView, type StopWalk } from './map/MapView'
import { MapLegend } from './map/MapLegend'
import { useWind } from './map/useWind'
import { useClouds } from './map/useClouds'
import { whenRendered } from './map/rendered'
import { FEATURES } from './shared/features'
import { useDone } from './shared/useDone'
import { useFavourites } from './shared/useFavourites'
import { splitMarks, useFavouriteRides } from './rides/useRideMarks'
import { setDone } from '../storage/done'
import { setFavourite } from '../storage/favourites'
import { LEVELS } from './shared/levels'
import { allActivities, DEFAULT_ACTIVITY, fitToActivity, isOn, levelsToGoWith, overlaysToGoWith, loadActivity, activityById, saveActivity, type Activity } from './activities/activities'
import { deleteCustomActivityData, loadCustomActivities, saveCustomActivities } from './activities/customActivities'
const ActivitiesDialog = lazy(() => import('./dialogs/ActivitiesDialog').then((m) => ({ default: m.ActivitiesDialog })))
import { MyHikesPanel } from './my-hikes/MyHikesPanel'
import { MyHikesList } from './my-hikes/MyHikesList'
import { AppMenu } from './dock/AppMenu'
import { addStop, closeLoop, insertAt, redo, undo } from './my-hikes/editing'
const SettingsDialog = lazy(() => import('./dialogs/SettingsDialog').then((m) => ({ default: m.SettingsDialog })))
const DeveloperDialog = lazy(() => import('./dialogs/DeveloperDialog').then((m) => ({ default: m.DeveloperDialog })))
const AboutDialog = lazy(() => import('./dialogs/AboutDialog').then((m) => ({ default: m.AboutDialog })))
const DataDialog = lazy(() => import('./dialogs/DataDialog').then((m) => ({ default: m.DataDialog })))
const FeedbackDialog = lazy(() => import('./dialogs/FeedbackDialog').then((m) => ({ default: m.FeedbackDialog })))
import { WelcomeDialog } from './dialogs/WelcomeDialog'
import { finishOnboarding, onboardingDue } from '../storage/onboarding'
import { RoutePanel } from './route/RoutePanel'
import type { MapPhoto, PhotoPoint } from './route/StagePhotos'
const PlacePanel = lazy(() => import('./panels/PlacePanel').then((m) => ({ default: m.PlacePanel })))
const ClosurePanel = lazy(() => import('./panels/ClosurePanel').then((m) => ({ default: m.ClosurePanel })))
const ViewpointCarousel = lazy(() => import('./panels/ViewpointCarousel').then((m) => ({ default: m.ViewpointCarousel })))
const WebcamCarousel = lazy(() => import('./panels/WebcamCarousel').then((m) => ({ default: m.WebcamCarousel })))
const SuggestPanel = lazy(() => import('./suggest/SuggestPanel').then((m) => ({ default: m.SuggestPanel })))
const WebcamPanel = lazy(() => import('./panels/WebcamPanel').then((m) => ({ default: m.WebcamPanel })))
const PanoramaPanel = lazy(() => import('./panorama/PanoramaPanel').then((m) => ({ default: m.PanoramaPanel })))
import { usePanorama } from './panorama/usePanorama'
import { allows, modeOf } from './modes/mode'
import { EditBar } from './modes/EditBar'
import { buildTimeline } from './modes/flyover/timeline'
import { hikeRoute, rideRoute, stageRoute, trailRoute, type FlyoverRoute } from './modes/flyover/routeLine'
import { useOpenPlan } from './trip/openPlan'
import { useCounting } from '../analytics/uses'
const Flyover = lazy(() => import('./modes/flyover/Flyover').then((m) => ({ default: m.Flyover })))
const CentrePanel = lazy(() => import('./centres/CentrePanel').then((m) => ({ default: m.CentrePanel })))
import { useKeyboardInset, useWakeLock } from './shared/phone'
import { isDesktop, isPhone } from './shared/platform'
import { LINK, LINK_CAMERA, LINK_PREVIEW, SHARED_HIKE, activityDefaults, pointsBox } from './app/link'
import { useForecast } from './app/useForecast'
import { useLinkHistory } from './app/useLinkHistory'
import { useMapData } from './app/useMapData'
import { useStageList } from './app/useStageList'
import { useDraft } from './my-hikes/useDraft'
import './App.css'

const NO_PLACES: PlaceCollection = { type: 'FeatureCollection', features: [] }
const NO_PHOTOS: MapPhoto[] = [] // no stage open: no photo icons (one array, so the map's icons aren't redrawn)

function App() {
  const [customActivities, setCustomActivities] = useState<Activity[]>(loadCustomActivities) // the visitor's own, made in the Activities dialog
  const activities = allActivities(customActivities)
  // A link's activity (preset= or mode= in older links), if this browser has it; else the one last used here
  const [activity, setActivity] = useState<Activity>(() => activityById(LINK.get('activity') ?? LINK.get('preset') ?? LINK.get('mode'), activities) ?? loadActivity(activities))
  // The levels each activity had this visit, to go back to them
  const activityLevels = useRef<Record<string, Filters['levels']>>({})
  const [filters, setFilters] = useState<Filters>(() => {
    const f = readParams(LINK)
    // No hiking day ahead (none, or one gone by): the next usual weekday, if one is set in the settings, else tomorrow
    const weekday = loadWeekday()
    const wxDay = f.wxDay >= todayIso() ? f.wxDay : weekday !== null ? nextWeekday(weekday) : tomorrowIso()
    return { ...f, wxDay, levels: fitToActivity(activity, f.levels, []).levels }
  })
  const [selected, setSelected] = useState<{ id: string; fly: boolean; back?: boolean } | null>(() => { // back: from its end to its start
    const id = LINK.get('stage')
    return id ? { id, fly: !LINK_CAMERA && !LINK.get('route'), back: LINK.get('rev') === '1' } : null
  })
  // The time of the hiking day the map's light shows (the slider under the dock's calendar); null: plain daylight
  const [lightTime, setLightTime] = useState<number | null>(null)
  const [shadow, setShadow] = useState(false) // the map lit as at lightTime (the base map folder's Shadow); the hour alone only sets the weather layers'
  const [drawer, setDrawer] = useState<Drawer | null>(null) // the map drawer open on the right (Layers, Legend or My Hikes), one at a time; none at first
  const [dockDrawer, setDockDrawer] = useState<{ drawer: Drawer; over: string } | null>(null) // the one opened over an open panel (not on a desktop), and what that panel shows
  const [routeShown, setRouteShown] = useState<string | null>(() => LINK.get('route')) // "Show whole route"
  const [camera, setCamera] = useState<Camera | null>(LINK_CAMERA)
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
  useKeyboardInset() // a phone's keyboard: the results sheet rises above it
  const [layers, setLayers] = useState<LayerChoice>(() => {
    const choice = readLayers(LINK) ?? loadLayers(activity.id) ?? activityDefaults(activity)
    return { ...choice, overlays: fitToActivity(activity, [], choice.overlays).overlays }
  })
  const [suggesting, setSuggesting] = useState(() => !SHARED_HIKE && suggestDue(LINK, todayIso())) // the good hikes: when no other panel is open
  const [listAsked, setListAsked] = useState<ListAsked>({ seq: 0, open: false })
  const [listShown, setListShown] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [activitiesOpen, setActivitiesOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [developerOpen, setDeveloperOpen] = useState(false)
  const [dataOpen, setDataOpen] = useState<false | 'top' | 'user-data'>(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [welcomeOpen, setWelcomeOpen] = useState(() => onboardingDue(LINK)) // a first visit, not opened on a shared stage or hike
  const { lifts, stops, carSharing, webcams, snow, freshSnow, huts, centres, places, sports, winterNumbers } = useMapData(activity, layers.overlays)
  const [webcam, setWebcam] = useState<Webcam | null>(null) // the one open in the webcam panel
  const [viewFull, setViewFull] = useState<PlacePick | null>(null) // the viewpoint that is full screen: the panel's
  const [carousel, setCarousel] = useState<Webcam | null>(null) // the one the carousel shows, over the whole window: the panel's
  const [place, setPlace] = useState<PlacePick | null>(null) // the one open in the place panel
  const [closure, setClosure] = useState<ClosurePick | null>(null) // the trail closures clicked on
  const [centreId, setCentreId] = useState<string | null>(null) // the one open in the centre panel
  const [view, setView] = useState<BBox | null>(null)
  const [inViewOnly, setInViewOnly] = useState(false)
  const [myHikes, setMyHikes] = useState<MyHikeCollection | null>(null)
  const map = useRef<maplibregl.Map | null>(null)
  // The hike in the My Hikes panel
  const {
    draft, setDraft, editing, setEditing, drawing, draftRoute, setDraftRoute, draftName, draftPreview, dirty,
    history, stepHistory, editWaypoints, dragWaypoints, routing, unrouted, unreachable, planError, setPlanError, saving,
    hikeDraft, openDraft, leaveDraft, finishEditing, cancelEditing, saveDraft, deleteDraft,
  } = useDraft({ map, onSaved: () => myHikeSaved(), onDeleted: () => reloadMyHikes() })
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null) // the map, once ready, for the hooks that need it
  const panorama = usePanorama(mapInstance) // the view from a point, in a panel of its own
  // The Flyover (mode=preview; spec R8–R18): the route flown along, over the whole app, its day from the open panel's trip planner
  const [preview, setPreview] = useState<FlyoverRoute | null>(null)
  const previewing = preview !== null
  const openPlan = useOpenPlan()
  const mode = modeOf({ previewing, drawing })
  const allowed = allows(mode)
  const [planStops, setPlanStops] = useState<Connections | null>(null) // the day plan's stops, for the map
  const [stageStops, setStageStops] = useState<{ for: string; stops: StageStops } | null>(null) // the open stage's stops, for the map
  const [tripTrack, setTripTrack] = useState<TripTrack | null>(null) // the picked connections' line, for the map
  // What the activity allows, of what the build has
  const canDraw = FEATURES.drawHike && isOn(activity, 'draw')
  const canPanorama = FEATURES.panorama
  const canMyHikes = FEATURES.myHikes && isOn(activity, 'my-hikes')
  // An activity with no level and no My Hikes (the other sports) lists nothing: no filters there
  const listsHikes = canMyHikes || LEVELS.some((l) => isOn(activity, l.id))
  // An activity with the ski trails or sledge runs and no hikes (Snow sports) lists those trails instead
  const listsTrails = !listsHikes && (isOn(activity, 'xcski') || isOn(activity, 'sledging'))
  const TRAIL_LAYERS = [['xcski', 'ski'], ['sledging', 'sledge']] as const
  const activityKinds = TRAIL_LAYERS.filter(([layer]) => isOn(activity, layer)).map(([, kind]) => kind)
  const trailKinds = TRAIL_LAYERS.filter(([layer]) => layers.overlays.includes(layer)).map(([, kind]) => kind)
  // What the panel Good hikes has here: the hikes, those trails, or the rides whose routes are on the map (all, with none on)
  const activityRides = (['cycling', 'mtb', 'skating'] as const).filter((kind) => isOn(activity, kind))
  const ridesOn = activityRides.filter((kind) => layers.overlays.includes(kind))
  const suggests: Suggests | null = listsHikes ? 'hikes' : listsTrails ? 'trails' : activityRides.length ? 'rides' : null
  const suggest = suggests ? { label: `Good ${suggestWords(suggests, activityKinds).many}`, day: dayName(filters.wxDay || todayIso()), onOpen: showSuggestions } : undefined
  const appMenu = <AppMenu onSettings={() => setSettingsOpen(true)} onAbout={() => setAboutOpen(true)} onData={() => setDataOpen('top')} onFeedback={() => setFeedbackOpen(true)} onDeveloper={() => setDeveloperOpen(true)} />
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
  const [trailStops, setTrailStops] = useState<Connections | null>(null) // the open trail's or ride's stops, for the map
  const trailId = trails.selectedId
  const rides = useRide({ link: LINK, sports, onFocus: setFocus }) // the open cycling, mountain bike or skating route
  const rideId = rides.id
  // A drawer and an open panel: beside it on a desktop; elsewhere over it, only once asked for there (its tab, More layers), until
  // it's closed or another thing opens. The one open before the panel steps aside for it, and is back when it closes
  const inPanel = JSON.stringify([selected?.id, trailId, rideId, centreId, webcam?.id, place && [place.kind, place.lon, place.lat], closure && [closure.lon, closure.lat], !!draft, panorama.active])
  const drawersOver = !!(selected || trailId || rideId || centreId || webcam || place || closure || draft || panorama.active) && !isDesktop()
  const drawerOver = drawersOver && dockDrawer?.over === inPanel ? dockDrawer.drawer : null
  const drawerOpen = drawersOver ? drawerOver : drawer
  const openDrawer = (d: Drawer | null) => (drawersOver ? setDockDrawer(d && { drawer: d, over: inPanel }) : setDrawer(d))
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
    if (!editing) setTripTrack(null)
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
  const changeActivities = (next: Activity[]) => {
    const gone = customActivities.filter((m) => !next.some((n) => n.id === m.id))
    gone.forEach((m) => deleteCustomActivityData(m.id))
    saveCustomActivities(next)
    setCustomActivities(next)
    const edited = next.find((m) => m.id === activity.id)
    if (gone.some((m) => m.id === activity.id)) changeActivity(DEFAULT_ACTIVITY, 'deleted')
    else if (edited && edited !== activity) {
      setActivity(edited)
      const fit = fitToActivity(edited, levelsToGoWith(activity, filters.levels), layers.overlays)
      setFilters((f) => withLevels(f, fit.levels))
      changeLayers({ ...layers, overlays: fit.overlays }, edited)
    }
  }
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
  const forecast = useForecast({ activity, overlays: layers.overlays, filters, lightTime, stageOpen: !!selected || !!draft, wind, clouds })
  const {
    weather, weatherPoints, weatherDate, weatherModel, showWeather,
    fogIndex, fogDay, fogDates, fogShown, fogInActivity, showFog,
    snowIndex, snowShown, snowInActivity, showSnow, daySnow,
    sunSpots, unavailable, layerTests,
  } = forecast
  // What the map draws: not those (the Weather layer would show another day's symbols). The layers themselves don't change (nothing of it is kept)
  const mapLayers = useMemo(
    () => ({ ...layers, overlays: layers.overlays.filter((o) => !(o in unavailable)), }),
    [layers, unavailable],
  )
  // The Flyover's day: the hike's line at the plan's times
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
  const lightDay = filters.wxDay || todayIso()
  const sunAt = SWISS_MIDDLE
  const lit = shadow && lightTime !== null
  const sun = useMemo(() => (!lit ? null : sunPosition(lightDay, lightTime, sunAt.lat, sunAt.lon)), [lit, lightDay, lightTime, sunAt.lat, sunAt.lon])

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
  const rideSearch = useRideSearch({ link: LINK, on: suggests === 'rides', kinds: ridesOn.length ? ridesOn : activityRides, text: filters.text, origin, view, inViewOnly, favourites: favouriteRides, done: doneRides, sports })
  useLinkHistory({
    panelOpen: !!selected || !!lineId, closePanel, previewing, stopPreview,
    selected, trailId, rideId, routeShown, filters, trailFilters: listsTrails ? trails.filters : null, rideFilters: suggests === 'rides' ? rideSearch.filters : null, camera, layers, activity, previewHike,
  })

  useCounting({
    activity, layers, defaults: activityDefaults(activity), stage: !!selected, trail: !!trailId, myHike: !!draft && draft.id !== null, drawing,
    plan: !!openPlan?.plan, preview: previewing, panorama: panorama.active, myHikesList: drawerOpen === 'my-hikes',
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
  }, [selected])

  const favouriteRideLines = useFavouriteRides(favouriteRides, sports)
  // My Hikes on the map: without those done while Hide done is on, as the stages; and whether the one open is
  const myHikesOnMap = useMemo(
    () => (myHikes && filters.hideDone ? { ...myHikes, features: myHikes.features.filter((f) => !f.properties.done) } : myHikes),
    [myHikes, filters.hideDone],
  )
  const draftDone = !!draft && !!myHikes?.features.find((f) => f.properties.id === draft.id)?.properties.done
  const { stages, stagesError, results, activityTotal, listed, listedMyHikes, mapFilter } = useStageList({ activity, filters, origin, forecast, favourites, done, myHikes, view, inViewOnly })

  // The filters: the chip beside the search, and the Filters drawer, for what the activity lists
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
  const [foundPlace, setFoundPlace] = useState<{ place: Place; seq: number } | null>(null) // seq: picked again, shown again
  // The good hikes: back once the hike picked there is closed; closed by ×, away until tomorrow or their chip
  const closeSuggestions = useCallback(() => {
    markSuggested(todayIso())
    setSuggesting(false)
  }, [])
  // The good hikes, on screen: nothing else is
  const suggestShown = suggesting && !!suggests && !listShown && !welcomeOpen && !otherPanel && !lineId && !panorama.active && !filters.text && !foundPlace?.place
  const presetChip = <PresetChip controls={presets} onAll={() => openDrawer('filters')} />

  // Only show data that belongs to the current selection (fetches finish after it changes)
  const back = !!selected?.back
  const current = useMemo(() => (stage && stage.id === selected?.id ? (back ? swapStage(stage) : stage) : null), [stage, selected?.id, back])
  // The open stage's summary, for its conditions on the hiking day (fog, snow) in the phone's small card
  const currentSummary = useMemo(() => (current && stages?.find((s) => s.id === current.id)) || null, [current, stages])
  const currentError = error && error.id === selected?.id ? error.message : null
  // The route previewed is gone (its panel closed, another opened): so is the flyover
  const openRouteKey = current ? stageKey(current) : trailId ? `trail:${trailId}` : draft && !editing ? `hike:${draft.id ?? 'shared'}` : rideId && !draft ? `ride:${rideId}` : null
  const rideFlown = useMemo(() => (rideId && rides.kind && rides.ride ? rideRoute(rideId, rides.kind, rides.ride, rides.stage) : null), [rideId, rides.kind, rides.ride, rides.stage])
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
      setSelected(id ? { id, fly: matchMedia('(max-width: 720px), (max-height: 500px)').matches } : null)
      setRouteShown(null)
      setWebcam(null)
      setPlace(null)
      setClosure(null)
      setCentreId(null)
      setTripTrack(null)
      closeTrail()
    },
    [closeTrail, setTripTrack],
  )
  // The mini dock's Panorama (a trail open, in Navigation): pick a point; again, it closes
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
    panorama.stop() // the My Hikes drawer stays beside it
    if (previewing) stopPreview()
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
  // A hike saved: in the list, and on the map
  const myHikeSaved = () => {
    reloadMyHikes()
    if (!layers.overlays.includes('my-hikes')) changeLayers({ ...layers, overlays: [...layers.overlays, 'my-hikes'] })
  }
  // A SchweizMobil stage as a hike of one's own, looked at in My Hikes once saved
  const copyStage = (detail: StageDetail) => {
    const name = detail.from_name === detail.to_name ? detail.route.name : `${detail.from_name} → ${detail.to_name}`
    return copyToMyHikes(name, detail.line.map(toWgs84)).then((hike) => {
      setSelected(null)
      openDraft(hikeDraft(hike), hike, false)
      myHikeSaved()
    })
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
    const way = (rides.stage ?? rides.ride)?.line
    if (!draft && way?.length && trailStops) {
      return [...walk(trailStops.start_stop, way[0]), ...(trailStops.end_stop?.name === trailStops.start_stop?.name ? [] : walk(trailStops.end_stop, way[way.length - 1]))]
    }
    const line = draftRoute?.geometry.coordinates
    if (!planStops || !line?.length) return []
    return [...walk(planStops.start_stop, line[0]), ...walk(planStops.end_stop, line[line.length - 1])]
  }, [planStops, draftRoute, draft, current, stageStops, trails.trail, trailStops, rides.stage, rides.ride])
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
    setFilters({ ...filters, text })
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
    setTripTrack(null)
    closeTrail()
    setFilters({ ...filters, text: '' })
    setFoundPlace((f) => ({ place: picked, seq: (f?.seq ?? 0) + 1 }))
    return true
  }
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
  const pickSuggestion = (picked: Outing) => {
    if (suggests !== 'hikes' && !leaveDraft()) return
    markSuggested(todayIso())
    if (suggests === 'hikes') selectAndFly(picked.id)
    else if (suggests === 'trails') trails.open(picked.id, true)
    else openRide(picked.id, picked.bbox)
  }
  const openRide = (id: string, bbox?: Outing['bbox']) => {
    rides.openId(id)
    if (bbox) setFocus(bbox)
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
  function showSuggestions() {
    if (!leaveDraft()) return
    panorama.stop()
    setSelected(null)
    setRouteShown(null)
    setWebcam(null)
    setPlace(null)
    setClosure(null)
    setCentreId(null)
    setTripTrack(null)
    closeTrail()
    setFoundPlace(null)
    if (filters.text) setFilters({ ...filters, text: '' })
    setListAsked(({ seq }) => ({ seq: seq + 1, open: false }))
    setSuggesting(true)
  }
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
  // My location: where you are now, so the day and the hour are now's too
  const showNow = () => {
    setFilters((f) => ({ ...f, wxDay: todayIso() }))
    setLightTime(nowHour())
  }
  const mapView = { terrain: layers.terrain, onTerrain: (terrain: boolean) => changeLayers({ ...layers, terrain }), map: mapInstance, onNorth: northUp, onZoom: zoom, onHere: showNow }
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
  useWakeLock(isPhone() && !!(selected || lineId || (draft && draft.id !== null && !editing)))

  return (
    <>
      <MapView
        filter={mapFilter}
        favourites={favourites}
        done={done}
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
        place={place}
        places={places}
        sports={rideSearch.onMap}
        winterNumbers={winterNumbers}
        weather={weatherPoints}
        weatherDate={weatherDate}
        weatherModel={weatherModel}
        fog={{ index: fogIndex ?? null, hour: fogShown }}
        wind={wind.grid}
        clouds={clouds.grid}
        sunSpots={sunSpots}
        centres={centres}
        centre={centre}
        onCentre={openCentre}
        hikingDay={filters.wxDay}
        sun={sun}
        camera={LINK_CAMERA}
        onView={(bounds, view) => {
          if (previewing) return // the Flyover's: not where the map is, nor for the link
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
        onOpenMyHike={openMyHike}
        stopWalks={stopWalks}
        tripTrack={selected || trailId || draft || centre ? tripTrack : null}
        trails={trails.map}
        favouriteRides={favouriteRideLines}
        ride={draft ? null : rides.onMap}
        onRides={(here, at) => {
          if (!leaveDraft()) return
          closeListed()
          rides.open(here, at)
        }}
      />
      <MapDrawers
        open={drawerOpen}
        over={!!drawerOver}
        onOpen={openDrawer}
        layers={
          <LayersDrawer
            open={drawerOpen === 'layers'}
            activity={activity}
            value={layers}
            onChange={changeLayers}
            levels={filters.levels}
            onLevels={(levels) => setFilters(withLevels(filters, levels))}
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
            layers={{ base: mapLayers.base, levels: filters.levels, overlays: mapLayers.overlays, favourites: favourites.size > 0, favouriteRides: favouriteRideLines.map((r) => r.kind) }}
            open={open}
            onClose={() => openDrawer(null)}
          />
        )}
        filters={suggests && (
          <FiltersDrawer key={suggests} controls={presets} found={suggests === 'rides' ? foundText('route', rideSearch.listed, rideSearch.failed, inViewOnly) : listsTrails ? foundText('trail', trails.listed, trails.loadError, inViewOnly) : foundText('hike', listed, stagesError, inViewOnly)}>
            {suggests === 'rides' ? (
              <RideFilters filters={rideSearch.filters} onChange={changeRideFilters} inViewOnly={inViewOnly} onInViewOnly={setInViewOnly}
                originName={origin?.name ?? null} kinds={activityRides} known={rideSearch.known} anyDone={doneRides.size > 0} />
            ) : listsTrails ? (
              <TrailFilters filters={trails.filters} onChange={changeTrailFilters} inViewOnly={inViewOnly} onInViewOnly={setInViewOnly}
                originName={origin?.name ?? null} kinds={activityKinds} wind={windState} />
            ) : (
              <HikeFilters filters={filters} onChange={setFilters} inViewOnly={inViewOnly} onInViewOnly={setInViewOnly} originName={origin?.name ?? null}
                weather={!showWeather ? 'off' : !weather ? 'loading' : weather.dates.includes(filters.wxDay) ? 'ready' : 'none'}
                fog={showFog ? (fogIndex === undefined ? 'loading' : fogShown ? 'ready' : 'none') : 'off'}
                snow={showSnow ? (snowIndex === undefined ? 'loading' : snowShown ? 'ready' : 'none') : 'off'}
                anyDone={done.size > 0 || !!myHikes?.features.some((f) => f.properties.done)} />
            )}
          </FiltersDrawer>
        )}
        myHikes={canMyHikes && (
          <MyHikesList
            hikes={myHikes ? myHikes.features.map((f) => f.properties) : null}
            onOpen={openMyHike}
            onNew={canDraw && allowed.draw ? newDraft : undefined}
            onData={() => setDataOpen('user-data')}
            shown={myHikesShown}
            onShown={(on) => changeLayers({ ...layers, overlays: on ? [...layers.overlays, 'my-hikes'] : layers.overlays.filter((o) => o !== 'my-hikes') })}
          />
        )}
      />
      {listsTrails ? (
        <TrailFilterPanel
          text={filters.text}
          onText={search}
          place={foundPlace?.place ?? null}
          onPlace={goToPlace}
          panelOpen={otherPanel || !!lineId}
          menu={appMenu}
          chip={presetChip}
          suggest={suggest}
          results={trails.results}
          listed={trails.listed}
          inViewOnly={inViewOnly}
          loadError={trails.loadError}
          total={trails.total}
          selectedId={trailId}
          onSelect={(id) => leaveDraft() && trails.open(id, true)}
          onHover={trails.setHovered}
          originName={origin?.name ?? null}
          kinds={activityKinds}
          asked={listAsked}
          onShown={setListShown}
        />
      ) : suggests === 'rides' ? (
        <RideSearchPanel
          text={filters.text}
          onText={search}
          place={foundPlace?.place ?? null}
          onPlace={goToPlace}
          panelOpen={otherPanel || !!lineId}
          menu={appMenu}
          suggest={suggest}
          chip={presetChip}
          all={rideSearch.all}
          results={rideSearch.results}
          listed={rideSearch.listed}
          inViewOnly={inViewOnly}
          failed={rideSearch.failed}
          kinds={ridesOn.length ? ridesOn : activityRides}
          originName={origin?.name ?? null}
          selectedId={rideId}
          onSelect={(id, bbox) => leaveDraft() && openRide(id, bbox)}
          asked={listAsked}
          onShown={setListShown}
        />
      ) : (
        <FilterPanel
          filters={filters}
          chip={presetChip}
          suggest={suggest}
          results={results}
          listed={listed}
          inViewOnly={inViewOnly}
          loadError={stagesError}
          total={activityTotal}
          selectedId={selected?.id ?? null}
          onSelect={selectAndFly}
          onHover={setHighlightId}
          originName={origin?.name ?? null}
          weather={weather}
          myHikes={listedMyHikes}
          onOpenMyHike={openMyHike}
          favourites={favourites}
          done={done}
          lists={listsHikes}
          onText={search}
          place={foundPlace?.place ?? null}
          onPlace={goToPlace}
          panelOpen={otherPanel || !!lineId}
          asked={listAsked}
          onShown={setListShown}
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
          lightTime={lightTime}
          daySnow={daySnow}
          onConnections={setPlanStops}
          onTrack={setTripTrack}
          onStop={focusStop}
          onAddStop={(end, stop) => editWaypoints((points) => addStop(points, end, stop))}
          onName={(name) => setDraft((d) => d && { ...d, name })}
          onSave={saveDraft}
          onEdit={() => setEditing(true)}
          done={draftDone}
          onDone={(on) => draft.id !== null && void setMyHikeDone(draft.id, on).then(reloadMyHikes)}
          onDelete={deleteDraft}
          onClose={leaveDraft}
          onProfilePoint={setProfilePoint}
          onPreview={canPreview && draft.id !== null && !editing && draftRoute ? () => startPreview(hikeRoute(draft.id!, draftRoute)) : undefined}
          dock={mode === 'navigation'}
        />
      )}
      {mode === 'edit' && draft && (
        <EditBar
          points={draft.waypoints.length}
          saved={draft.id !== null}
          named={!!draftName}
          unrouted={unrouted}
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
      {selected && !draft && (
        <RoutePanel
          stage={current}
          originName={origin?.name ?? null}
          weather={weather}
          wxDay={filters.wxDay}
          onWxDay={pickWxDay}
          lightTime={lightTime}
          loading={!current && !currentError}
          error={currentError}
          onClose={close}
          onSelect={selectAndFly}
          onShowRoute={showRoute}
          onSwap={() => setSelected((s) => s && { ...s, fly: false, back: !s.back })}
          onSettings={() => setSettingsOpen(true)}
          onProfilePoint={setProfilePoint}
          onPhotoPoint={setPhotoPoint}
          onPhotos={setStagePhotos}
          photoPick={photoPick}
          onTrack={setTripTrack}
          onStops={setStageStops}
          onStop={focusStop}
          onCopy={FEATURES.clone && canMyHikes && isOn(activity, 'copy') ? copyStage : null}
          onPreview={canPreview && current ? () => startPreview(stageRoute(current)) : undefined}
          photos={FEATURES.photos && isOn(activity, 'photos')}
          favourite={!!current && favourites.has(current.id)}
          onFavourite={(on) => current && setFavourite(current.id, on)}
          done={!!current && done.has(current.id)}
          onDone={(on) => current && setDone(current.id, on)}
          dock={mode === 'navigation'}
          outOfFog={currentSummary && layerTests.fog ? layerTests.fog(currentSummary) : null}
          daySnow={daySnow}
        />
      )}
      {rideId && !draft && (
        <RidePanel id={rides.route!} stage={rides.stage} day={filters.wxDay || todayIso()} wxDay={filters.wxDay} onWxDay={pickWxDay} lightTime={lightTime} originName={origin?.name ?? null}
          onSettings={() => setSettingsOpen(true)} onConnections={setTrailStops} onTrack={setTripTrack} favourites={favouriteRides} onFavourite={setFavourite} done={doneRides} onDone={setDone} ride={rides.ride} error={rides.error} here={rides.here} at={rides.line?.coordinates[0]?.[0] ?? null} onRide={rides.swap} onStage={rides.goTo} onClose={closeRide} onProfilePoint={setProfilePoint} onPreview={canPreview && rideFlown ? () => startPreview(rideFlown) : undefined} dock={mode === 'navigation'} />
      )}
      {trailId && !draft && (
        <Suspense fallback={null}>
        <TrailPanel
          key={trailId}
          trail={trails.trail}
          loading={trails.loading}
          error={trails.error}
          originName={origin?.name ?? null}
          wxDay={filters.wxDay}
          onWxDay={pickWxDay}
          lightTime={lightTime}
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
        </Suspense>
      )}
      <Suspense fallback={null}>
      {suggestShown && mapInstance && (
        <SuggestPanel key={suggests} suggests={suggests} trails={trails.results} trailKinds={activityKinds} rideKinds={ridesOn.length ? ridesOn : activityRides} rideIds={rideSearch.ids} origin={origin} hikes={results} numbers={winterNumbers} weather={weather} day={filters.wxDay || todayIso()} onDay={pickWxDay} onSelect={pickSuggestion} onHover={suggests === 'trails' ? trails.setHovered : setHighlightId} onClose={closeSuggestions} />
      )}
      {webcam && !draft && !selected && !panorama.active && <WebcamPanel key={`${webcam.source}:${webcam.id}`} webcam={webcam} onFull={() => setCarousel(webcam)} onClose={closeWebcam} />}
      {webcam && carousel === webcam && webcams && <WebcamCarousel webcam={webcam} webcams={webcams} onWebcam={carouselTo} onGo={goToWebcam} onClose={closeCarousel} />}
      {closure && !draft && !selected && !panorama.active && <ClosurePanel key={`${closure.lon},${closure.lat}`} pick={closure} onClose={closeClosure} />}
      {place && !draft && !selected && !panorama.active && (
        <PlacePanel key={`${place.kind}:${place.lon},${place.lat}`} pick={place} onClose={closePlace}
          panorama={canPanorama && allowed.panorama && mapInstance ? { main: mapInstance, sunAltitude: sun?.altitude ?? null, full: viewFull === place, onFull: () => setViewFull(place) } : undefined} />
      )}
      {place && viewFull === place && mapInstance && (
        <ViewpointCarousel pick={place} viewpoints={places.viewpoints ?? NO_PLACES} main={mapInstance} sunAltitude={sun?.altitude ?? null} onViewpoint={viewFullTo} onGo={goToViewpoint} onClose={closeViewFull} />
      )}
      {centre && !draft && !selected && (
        <CentrePanel
          key={centre.id}
          centre={centre}
          trailName={(id) => trails.rows?.find((r) => r.id === id)?.name}
          wxDay={filters.wxDay}
          onWxDay={pickWxDay}
          lightTime={lightTime}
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
        onLightTime={setLightTime}
        lightRendered={lightRendered}
        overlays={layers.overlays}
        onOverlay={(id) => changeLayers({ ...layers, overlays: layers.overlays.includes(id) ? layers.overlays.filter((o) => o !== id) : [...layers.overlays, id] })}
        unavailable={unavailable}
        shadow={shadow}
        onShadow={changeShadow}
        onMoreLayers={() => openDrawer('layers')}
      />
      <MapButtons {...mapView} />
      {panorama.picking && (
        <div className="lookat-bar" role="status" aria-live="polite">
          <span className="lookat-text">{matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} where the panorama looks from</span>
          <button type="button" onClick={panorama.stop}>Cancel</button>
        </div>
      )}
      {panorama.at && mapInstance && (
        <PanoramaPanel main={mapInstance} at={panorama.at} startBearing={panorama.startBearing} sunAltitude={sun?.altitude ?? null} onFace={panorama.face} onClose={panorama.stop} />
      )}
      {preview && timeline && <Flyover key={preview.key} name={current ? `${current.route.name}: ${current.from_name} → ${current.to_name}` : trails.trail?.name || draft?.name || (rides.ride && [rides.ride.name, rides.stage && `${rides.stage.from} → ${rides.stage.to}`].filter(Boolean).join(': ')) || 'Flyover'} line={preview.line} timeline={timeline} map={mapInstance} onExit={stopPreview} />}
      {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} />}
      {developerOpen && <DeveloperDialog onClose={() => setDeveloperOpen(false)} />}
      {dataOpen && <DataDialog userData={dataOpen === 'user-data'} onMyHikesChanged={reloadMyHikes} onClose={() => setDataOpen(false)} />}
      {feedbackOpen && <FeedbackDialog activity={activity} onClose={() => setFeedbackOpen(false)} />}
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
      </Suspense>
    </>
  )
}

export default App
