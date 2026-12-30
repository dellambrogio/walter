import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { addCredits } from './mapCredits'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { CarSharingCollection } from '../../data_providers/sharedmobility/api'
import type { BBox, LiftCollection, LonLat, TrailRoute } from '../../data_providers/swisstopo/api'
import type { MyHikeCollection } from '../../storage/myHikes'
import type { StageDetail } from '../../data_providers/swissmobility/api'
import type { FogHour, FogIndex, CloudsGrid, SnowCollection, SnowDay, SnowIndex, WeatherPoints, WindGrid } from '../../data_providers/meteoswiss/api'
import type { XcCentre } from '../../data_providers/myswitzerland/api'
import { BASE_MAPS, SWISS_BOUNDS, TERRAIN } from '../../basemap/basemaps'
import { vectorLayers } from '../../basemap/vectorStyle'
import { baseVisibility, LIGHT, registerBaseLayers, type BaseLayer } from '../../basemap/baseLayers'
import { ADD_CURSOR, REMOVE_CURSOR, type LayerContext } from '../../layers/common'
import { isDesktop } from '../shared/platform'
import type { Camera } from '../shared/deeplink'
import { track } from '../shared/loading'
import { trackSources, trackUntilLoaded, whenDrawn } from './mapLoading'
import { addCarSharing, setCarSharing, showCarSharing } from '../../layers/carSharing'
import { addWebcams, setOpenWebcam, webcamSign, setWebcams, showWebcams, type Webcam, type WebcamMapCollection } from '../../layers/webcams'
import { addFreshSnow, setFreshSnow, showFreshSnow } from '../../layers/freshSnow'
import { addSnow, setSnow, setSnowRaster, showSnow } from '../../layers/snow'
import { addAvalanches, showAvalanches } from '../../layers/avalanches'
import { addWind, setWind } from '../../layers/wind'
import { addClouds, setClouds } from '../../layers/clouds'
import { addSunSpots, setSunSpots, type SunSpots } from '../../layers/sunSpots'
import { addCentres, IMAGE as CENTRE_IMAGE, setCentres, showCentres } from '../../layers/centres'
import { addOpenSign, setOpenSign } from '../../layers/openSign'
import { addSacHuts, setSacHuts, showSacHuts } from '../../layers/sacHuts'
import type { HutCollection, PlaceCollection, PlaceKind, PlacePick, SportCollection, SportKind, TrailDetail, TrailRow } from '../../data_providers/openstreetmap/api'
import { addClosures, type ClosurePick } from '../../layers/trails'
import { addPlaces, PLACES, setOpenPlace, setPlaces, showPlaces } from '../../layers/places'
import { addSports, fadeTrails, pickTrail, setFavouriteRides, setSports, showSports, SPORT_LINES, type FavouriteRide, type OpenRide, type RideAt } from '../../layers/sports'
import { addLifts, setLifts, showLifts } from '../../layers/lifts'
import { addTrails, showTrails, TRAILS } from '../../layers/trailLines'
import { addStops, setStops, showStops, STOP_TILES } from '../../layers/stops'
import type { StopRow } from '../../data_providers/bav/api'
import { addTileOverlays, showTileOverlays, TILE_SOURCES, type LayerChoice } from '../../layers/overlays'
import { addMyHikes, fadeMyHikes, setDraft, setDraftPreview, setMyHikes, setStopWalks, showMyHikes, type StopWalk } from '../../layers/myHikes'
import { addStages, fadeStages, filterStages, highlightStage, selectStage, setWinterNumbers, showLegs } from '../../layers/stages'
import { addWeather, setWeather } from '../../layers/weather'
import type { CloudsSky } from './useCloudsSky'
import { addFog, setFog } from '../../layers/fog'
import { fogTone } from '../../layers/fogTones'
import { setVehicleLifts } from '../../animations/vehicleAnimator'
import { addBirdsOverlay } from '../../animations/birdsOverlay'
import { addDogAnimator, addWildlifeAnimator, setDogsEnabled, setWildlifeEnabled } from '../../animations/wildlifeAnimator'
import { addTrip, setTrip } from '../../layers/trip'
import { addSunLight, DAY_HORIZON, DAY_SKY, lightAt, setSunShade, type Sun } from '../../layers/sunLight'
import { declutter } from '../../layers/declutter'
import { addShadows, setShadows } from '../../layers/shadow/shadows'
import { addCanopy, setCanopy } from '../../layers/canopy'
import { addBuildings, BUILDINGS_ID, showBuildings } from '../../layers/buildings'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import { splashReached } from '../shared/splash'
import { addLayer, skipChecks } from './layerOrder'
import { isTownNames, movableNames, nameHalo } from '../../basemap/names'
import { insertAt, legMidpoints } from '../my-hikes/editing'
import type { MapPhoto, PhotoPoint } from '../route/StagePhotos'
import { spacedPhotos } from './photoSpacing'

export type { StopWalk }

// The map: the base map (../basemap) with the layers on top (../layers), each added and updated by its own
// module. This component only creates the map and passes the app's state to the layers.

const SWISSTOPO_STYLE = 'https://vectortiles.geo.admin.ch/styles/ch.swisstopo.lightbasemap.vt/style.json'
// MapLibre (6) looks for its worker next to its own file, where Vite doesn't put it (pre-bundled in dev, a chunk in
// the build): this is where Vite serves it
maplibregl.setWorkerUrl(workerUrl)

type Props = {
  filter: ExpressionSpecification // which stages to show (see filters.ts)
  favourites: ReadonlySet<string> // the starred stages, marked in gold
  done: ReadonlySet<string> // those marked as done, for their tooltip
  highlightId: string | null
  stage: StageDetail | null
  routeNr: string | null
  focus: BBox | null
  photoAt: PhotoPoint | null // where the hovered photo was taken, and which way it looks when known
  photos: MapPhoto[] // the open stage's photos with a place: a camera icon each
  onPhoto: (key: string) => void // one clicked
  profileAt: LonLat | null // the spot hovered in the elevation profile
  found: { center: LonLat; bbox: BBox | null; name: string; seq: number; pin: boolean } | null // a place picked in the search: the map shows it, a pin on a peak or village
  layers: LayerChoice // base map + overlays (layers.ts)
  lifts: LiftCollection | null // for the 'lifts' overlay
  stops: StopRow[] | null | undefined // for the 'stops' overlay: undefined not loaded yet, null not in the bundle (FOT's tiles then)
  carSharing: CarSharingCollection | null // for the 'carsharing' overlay
  webcams: WebcamMapCollection | null // for the 'webcams' overlay: MeteoSwiss's and the crawl's
  webcam: Webcam | null // the one open in its panel: on the map at every zoom
  snow: SnowCollection | null // for the 'snow' overlay: the stations
  freshSnow: SnowCollection | null // for the 'freshsnow' overlay: the stations' last 24 hours
  snowModel: { index: SnowIndex | null; day: SnowDay | null } // and the model's snow depth for the hiking day
  huts: HutCollection | null // for the 'huts' overlay
  place: PlacePick | null // the one open in its panel: a viewpoint is on the map at every zoom
  places: Partial<Record<PlaceKind, PlaceCollection>> // for the place overlays, the kinds loaded so far
  sports: Partial<Record<SportKind, SportCollection>> // for the ski trails and sledge runs, those loaded so far
  winterNumbers: Record<string, string> | null // the winter trails' numbers, for the route numbers on the map
  weather: WeatherPoints | null // for the 'weather' overlay
  weatherDate: string | null // the day its symbols show
  weatherModel: CloudsSky | null // the model's weather behind its symbols, when it reaches the day
  fog: { index: FogIndex | null; hour: FogHour | null } // for the 'fog' overlay: the forecast and the hour shown
  wind: WindGrid | null // for the 'wind' overlay: the hour shown's grid
  clouds: CloudsGrid | null // for the 'clouds' overlay (Clouds): the hour shown's grid
  sunSpots: SunSpots | null // for the 'sunlight' overlay: the forecast's hour and the sun's altitude then
  centres: XcCentre[] | null // for the 'centres' overlay
  centre: XcCentre | null // the one open in its panel
  onCentre: (id: string) => void
  hikingDay: string // the chosen hiking day (YYYY-MM-DD), '' if none: car sharing books for it
  sun: Sun | null // the sun at the time picked under the dock's calendar: the map's light; null: plain daylight
  camera: Camera | null // where to start (a deep link), else all of Switzerland
  onView: (bounds: BBox, camera: Camera) => void // the visible area and the view, after every move or zoom
  onSelect: (id: string | null) => void
  onWebcam: (webcam: Webcam) => void // a click on a webcam with a picture to show
  onPlace: (pick: PlacePick) => void // a click on a place
  onClosure: (pick: ClosurePick) => void // a click on a hiking trail closure or detour
  onMap: (map: maplibregl.Map) => void // for controls outside the map, like zoom in the layers widget
  myHikes: MyHikeCollection | null // My Hikes, the saved ones, for the 'my-hikes' overlay
  // Drawing a hike: clicks add waypoints instead of selecting stages
  drawing: boolean
  busy: boolean // the map is taken by a tool (the Panorama's pick, or drawing): clicks on the layers do nothing
  editingId: number | null // the hike open in the My Hikes panel: drawn as the draft, not in the overlay
  waypoints: LonLat[]
  draftLine: TrailRoute['geometry'] | null // the open hike's line, looked at or drawn
  onAddWaypoint: (point: LonLat) => void
  onMoveWaypoint: (index: number, point: LonLat) => void
  onRemoveWaypoint: (index: number) => void
  onInsertWaypoint: (leg: number, point: LonLat) => void // between waypoints leg and leg + 1
  // While a point (or a new one, from a dot on the line) is dragged: the points as they'd be, the dragged one's
  // index; null when it's let go
  onDragWaypoints: (points: LonLat[] | null, index: number) => void
  unreachable: { at: LonLat; text: string } | null // drawing: the point no path leads to
  draftPreview: { line: TrailRoute['geometry'] | null; snap: LonLat | null } | null // the line as it'll be (setDraftPreview)
  onOpenMyHike: (id: number) => void
  stopWalks: StopWalk[] // the hike's stops, with a straight line to where the hike starts or ends
  tripTrack: TripTrack | null // the picked public transport connections, along the rails and roads
  trails: MapTrails // the listed ski trails and sledge runs (an activity that lists trails)
  favouriteRides: FavouriteRide[] // the starred ones, outlined in gold
  ride: OpenRide | null // the open cycling, mountain bike or skating route, outlined, with its rider
  onRides: (rides: RideAt[], at: [lon: number, lat: number]) => void // a click on those routes: every one there
}

/** The ski trails and sledge runs listed: their rows by id, those the filters keep (null: all, or none listed) or the
 *  one hovered in the list (alone), the one picked (outlined), and what a click on one does */
export type MapTrails = {
  rows: ReadonlyMap<string, TrailRow> | null
  kept: string[] | null
  alone: boolean
  outline: Pick<TrailDetail, 'kind' | 'geometry'> | null
  onTrail: (id: string) => void
}


export function MapView(props: Props) {
  const { filter, favourites, highlightId, stage, routeNr, focus, camera, photoAt, photos, onPhoto, profileAt, found, layers, lifts, stops, carSharing, webcams, webcam, snow, freshSnow, snowModel, wind, clouds, sunSpots, centres, centre, onCentre, huts, place, places, sports, winterNumbers, weather, weatherDate, weatherModel, fog, hikingDay, sun, onView, onSelect, onWebcam, onPlace, onClosure, onMap } = props
  const { myHikes, drawing, busy, editingId, waypoints, draftLine, stopWalks, tripTrack } = props
  const hikeOpen = !drawing && (stage !== null || draftLine !== null) // what's beside it fades; not while drawing, which goes by the trails
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const onSelectRef = useRef(onSelect)
  const onWebcamRef = useRef(onWebcam)
  const favouritesRef = useRef(favourites)
  const onPlaceRef = useRef(onPlace)
  const onPhotoRef = useRef(onPhoto)
  const onCentreRef = useRef(onCentre)
  const onClosureRef = useRef(onClosure)
  const hikingDayRef = useRef(hikingDay)
  const startCamera = useRef(camera) // only where the map starts: later views come from the map itself
  const onViewRef = useRef(onView)
  const drawingRef = useRef(drawing)
  const busyRef = useRef(busy)
  const planRef = useRef(props) // the latest waypoint callbacks, for the map's own event handlers
  const pointMenuRef = useRef({ open: false, closedAt: 0 }) // a waypoint's menu: a map click then closes it, adds nothing
  // The vector base maps' own layers: the light one's (the map's style) and the other vector styles' (base: its id)
  const styleLayers = useRef<BaseLayer[]>([])
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState(false) // the first view is drawn: base map, layers and, in 3D, the heights

  useEffect(() => {
    onSelectRef.current = onSelect
    onWebcamRef.current = onWebcam
    favouritesRef.current = favourites
    onPlaceRef.current = onPlace
    onPhotoRef.current = onPhoto
    onCentreRef.current = onCentre
    onClosureRef.current = onClosure
    hikingDayRef.current = hikingDay
    onViewRef.current = onView
    drawingRef.current = drawing
    busyRef.current = busy
    planRef.current = props
  })

  useEffect(() => {
    if (ready && mapRef.current) onMap(mapRef.current)
  }, [ready, onMap])

  useEffect(() => {
    if (!container.current) return
    const start = startCamera.current
    const startsIn3d = planRef.current.layers.terrain // tilted from its first frame, not flat and then 3D
    let gone = false
    // The other vector base maps' styles (winter), fetched while the map loads; one that fails is left out
    const vectorStyles = track('Base maps', Promise.all(
      BASE_MAPS.filter((b) => b.style).map((b) =>
        fetch(b.style!)
          .then((r) => (r.ok ? (r.json() as Promise<StyleSpecification>) : null))
          .then((style) => (style ? { id: b.id, style } : null))
          .catch(() => null),
      ),
    ))
    const map = new maplibregl.Map({
      container: container.current,
      style: SWISSTOPO_STYLE,
      center: start ? [start.lon, start.lat] : [8.23, 46.8],
      zoom: start?.zoom ?? 7.3,
      bearing: start?.bearing ?? 0,
      pitch: startsIn3d && (start?.pitch ?? 0) < 20 ? TERRAIN.pitch : (start?.pitch ?? 0),
      attributionControl: false, // ours, folding by itself: addCredits; all of them in ☰ Walter → Data (DataDialog)
      maxPitch: 75,
      // Out to Switzerland with its neighbours round it, in to a house or a path's turns: further out is all of
      // Europe and nothing of ours to see, further in the base maps' tiles are stretched past their last zoom
      minZoom: 6,
      maxZoom: 18,
      // Every zoom past a source's last overscales its tiles, as in MapLibre 5 (6 splits them up to 4 zooms below
      // the map's last, which changes the labels and what a click or hover finds there)
      zoomLevelsToOverscale: undefined,
    })
    mapRef.current = map
    addCredits(map)
    // The first view in the indicator too, base map and all, until the map has drawn it all once (later tiles,
    // panning and zooming, aren't counted; another base map and 3D are, below)
    trackUntilLoaded(map, 'Map')
    if (import.meta.env.DEV) Object.assign(window, { __walterMap: map }) // for the AI test runner (qa/runner, qa/README.md)

    // As soon as the base map's style is in, not at 'load' (its tiles drawn): the chosen base map, our layers and the
    // terrain are then in the first view, not put over a light one already drawn
    map.once('style.load', async () => {
      splashReached('style')
      // 3D terrain, switched on with the layers widget; everything else drapes onto it
      map.addSource('terrain', {
        type: 'raster-dem',
        tiles: [TERRAIN.tiles],
        tileSize: 256,
        encoding: 'terrarium',
        maxzoom: TERRAIN.maxzoom,
        attribution: TERRAIN.attribution,
      })
      if (planRef.current.layers.terrain) map.setTerrain({ source: 'terrain', exaggeration: TERRAIN.exaggeration })

      const style = map.getStyle()
      styleLayers.current = style.layers.map((l) => ({ id: l.id, label: l.type === 'symbol', type: l.type, base: LIGHT }))
      registerBaseLayers(map, () => styleLayers.current) // for the panorama (ui/panorama/mirror.ts)
      // The towns' names over the base map's other layers, so our points can go between them and the minor names (layerOrder.ts)
      const towns = style.layers.filter((l) => isTownNames(l.id)).map((l) => l.id)
      for (const id of towns) map.moveLayer(id)
      for (const { id } of style.layers) {
        for (const [name, value] of Object.entries(movableNames(id) ?? {})) map.setLayoutProperty(id, name as 'icon-optional', value as boolean)
        for (const [name, value] of Object.entries(nameHalo(id) ?? {})) map.setPaintProperty(id, name as 'text-halo-blur', value as number)
      }
      // The other vector maps, hidden, under the light map's labels of the same kind (so our layers go under theirs too)
      const firstLabel = style.layers.find((l) => l.type === 'symbol' && !isTownNames(l.id))?.id
      const others = await vectorStyles
      if (gone) return
      const checkAgain = skipChecks(map)
      for (const loaded of others) {
        if (!loaded) continue
        const { sources, layers, sprite } = vectorLayers(loaded.style, loaded.id, map.getStyle().sources)
        try {
          if (sprite) map.addSprite(loaded.id, sprite)
          for (const [id, source] of Object.entries(sources)) map.addSource(id, source)
          // Its fills and lines, then its labels (in their order), so our layers can go between them (layerOrder.ts)
          const ordered = [...layers.filter((l) => l.type !== 'symbol'), ...layers.filter((l) => l.type === 'symbol')]
          for (const layer of ordered) {
            map.addLayer({ ...layer, layout: { ...layer.layout, ...movableNames(layer.id), visibility: 'none' }, paint: { ...layer.paint, ...nameHalo(layer.id) } } as maplibregl.AddLayerObject, isTownNames(layer.id) ? towns[0] : firstLabel)
            styleLayers.current.push({ id: layer.id, label: layer.type === 'symbol', type: layer.type, base: loaded.id })
          }
        } catch (e) {
          console.warn(`Base map ${loaded.id} left out:`, e) // a style this map can't take: that base map shows light
          for (const l of styleLayers.current.filter((x) => x.base === loaded.id)) map.removeLayer(l.id)
          styleLayers.current = styleLayers.current.filter((x) => x.base !== loaded.id)
        }
      }
      // Every layer of ours goes in at its place in layerOrder.ts; the raster base maps and overlays are hidden until chosen
      for (const base of BASE_MAPS) {
        if (!base.tiles) continue
        map.addSource(`base-${base.id}`, {
          type: 'raster',
          tiles: [base.tiles],
          tileSize: 256,
          bounds: SWISS_BOUNDS,
          maxzoom: base.maxzoom,
          attribution: '© swisstopo',
        })
        addLayer(map, { id: `base-${base.id}`, type: 'raster', source: `base-${base.id}`, layout: { visibility: 'none' } })
      }
      trackSources(map, { stages: 'Hikes', [TRAILS.id]: TRAILS.label, ...TILE_SOURCES, ...STOP_TILES })
      const ctx: LayerContext = { map, popup, busy: () => drawingRef.current || busyRef.current }
      addTileOverlays(ctx)
      addTrails(ctx)
      addBuildings(ctx)
      addSunLight(ctx)
      addShadows(ctx)
      addSunSpots(ctx)
      addFog(ctx)
      addClosures(ctx, { onSelect: (pick) => onClosureRef.current(pick) })
      addStages(ctx, { onSelect: (id) => onSelectRef.current(id), isFavourite: (id) => favouritesRef.current.has(id), isDone: (id) => planRef.current.done.has(id) })
      addTrip(ctx)
      addWildlifeAnimator(map)
      addDogAnimator(map)
      addBirdsOverlay(map)
      addLifts(ctx, { hikingDay: () => hikingDayRef.current })
      addStops(ctx)
      addCarSharing(ctx, { hikingDay: () => hikingDayRef.current })
      addSnow(ctx)
      addFreshSnow(ctx)
      addAvalanches(ctx)
      addWind(ctx)
      addClouds(ctx)
      addCentres(ctx, { onSelect: (id) => onCentreRef.current(id) })
      addWebcams(ctx, { onSelect: (webcam) => onWebcamRef.current(webcam) })
      addSacHuts(ctx)
      addPlaces(ctx, { onSelect: (pick) => onPlaceRef.current(pick) })
      addOpenSign(ctx)
      addSports(ctx, { trail: (id) => planRef.current.trails.rows?.get(id), onTrail: (id) => planRef.current.trails.onTrail(id), onRides: (rides, at) => planRef.current.onRides(rides, at) })
      addMyHikes(ctx, {
        onOpen: (id) => planRef.current.onOpenMyHike(id),
        onAddWaypoint: (point) => {
          // A tap beside a point's menu only closes it
          if (pointMenuRef.current.open || Date.now() - pointMenuRef.current.closedAt < 400) return
          planRef.current.onAddWaypoint(point)
        },
        drawing: () => drawingRef.current,
      })
      addCanopy(ctx)
      addWeather(ctx)
      checkAgain()
      setReady(true)
    })

    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: 'stage-tip' })
    const reportView = () => {
      const b = map.getBounds()
      const c = map.getCenter()
      onViewRef.current([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], {
        lon: c.lng,
        lat: c.lat,
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      })
    }
    map.on('load', reportView)
    map.on('moveend', reportView)

    // Out of sight until that first view is whole (below), or for this long at most: then what there is of it
    const longest = setTimeout(() => setShown(true), FIRST_VIEW_MS)

    return () => {
      gone = true
      clearTimeout(longest)
      map.remove()
    }
  }, [])

  // Base map and overlays: one vector map shows (light, or winter), or a raster one over the light map, hidden but for
  // its labels with aerial
  const shownBase = useRef<string | null>(null)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    // Another base map: in the indicator until it's in (the first is the map's first view)
    if (shownBase.current !== null && shownBase.current !== layers.base) trackUntilLoaded(map, 'Map')
    shownBase.current = layers.base
    // The vector map drawn: the chosen one, light for a raster base map or a vector style that didn't load
    for (const [id, visible] of baseVisibility(layers.base, styleLayers.current)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')
    showTileOverlays(map, layers.overlays)
    showTrails(map, layers.overlays.includes(TRAILS.id), layers.base, hikeOpen)
    setCanopy(map, layers.overlays.includes('vegetation'))
    showBuildings(map, layers.overlays.includes(BUILDINGS_ID))
  }, [layers, hikeOpen, ready])


  // 3D: terrain plus a tilted view and a sky above the horizon; 2D: flat and straight down again
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    if (layers.terrain) {
      // Already on when the map started in 3D (style.load, above)
      if (!map.getTerrain()) map.setTerrain({ source: 'terrain', exaggeration: TERRAIN.exaggeration })
      if (map.getPitch() < 20) map.easeTo({ pitch: TERRAIN.pitch, duration: 800 })
      declutter(map, true)
      trackUntilLoaded(map, '3D terrain') // the terrain's tiles, and the tilted view's farther ones
    } else {
      map.setTerrain(null)
      if (map.getPitch() > 0) map.easeTo({ pitch: 0, duration: 600 })
      declutter(map, false)
    }
  }, [layers.terrain, ready])

  // The light of the picked time: the relief shaded from the sun, the mountains' shadows, and in 3D the sky's colours
  // (the wash: below)
  const light = sun ? lightAt(sun.altitude) : null
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    setSunShade(map, sun)
    setShadows(map, sun, sun ? Math.min(1, Math.max(0, sun.altitude / 2)) : 0) // in as the sun clears the horizon
  }, [sun, ready])
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !layers.terrain) return
    const sky = light?.sky ?? DAY_SKY
    const horizon = light?.horizon ?? DAY_HORIZON
    map.setSky({ 'sky-color': sky, 'horizon-color': horizon, 'fog-color': horizon, 'sky-horizon-blend': 0.6 })
  }, [light?.sky, light?.horizon, layers.terrain, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    setMyHikes(map, myHikes, editingId)
    showMyHikes(map, myHikes !== null) // App passes them while the overlay is on or a hike is drawn or open
  }, [myHikes, editingId, ready])

  // The hike being drawn: its line, and a draggable marker per waypoint (Alt+click one to remove it)
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setDraft(map, draftLine)
  }, [draftLine, ready])

  const { draftPreview } = props
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setDraftPreview(map, draftPreview)
  }, [draftPreview, ready])

  // Why there's no line, by the point that can't be reached
  const { unreachable } = props
  useEffect(() => {
    const map = mapRef.current
    if (!map || !unreachable) return
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, focusAfterOpen: false, offset: 16, className: 'waypoint-error' })
      .setLngLat(unreachable.at)
      .setText(unreachable.text)
      .addTo(map)
    return () => void popup.remove()
  }, [unreachable])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready) return setStopWalks(map, stopWalks)
  }, [stopWalks, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setTrip(map, tripTrack)
  }, [tripTrack, ready])

  const wildlifeOn = layers.overlays.includes('wildlife')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setWildlifeEnabled(map, wildlifeOn)
  }, [wildlifeOn, ready])

  const dogsOn = layers.overlays.includes('dogs')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setDogsEnabled(map, dogsOn)
  }, [dogsOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !drawing) return
    // Over a waypoint: a hand to drag it, (−) with Alt held to remove it with a click; a right-click (a tap on a
    // touch screen, with no Alt and where a finger easily misses) opens its menu. Halfway along each leg, a handle to
    // drag (or click) a new point in between.
    const touch = matchMedia('(hover: none)').matches
    let alt = false
    let dragging: HTMLElement | null = null
    const cursor = (el: HTMLElement) => (el === dragging ? 'grabbing' : alt && el.classList.contains('waypoint') ? REMOVE_CURSOR : 'grab')
    const last = waypoints.length - 1
    const loop = last > 0 && waypoints[0].join() === waypoints[last].join()
    let menu: maplibregl.Popup | null = null
    const closeMenu = () => menu?.remove()
    const openMenu = (i: number) => {
      closeMenu()
      const box = document.createElement('div')
      box.className = 'waypoint-menu'
      const title = document.createElement('p')
      title.textContent = i === 0 ? 'Start' : i === last ? (loop ? 'End, back at the start' : 'End') : `Point ${i + 1} of ${last + 1}`
      const remove = document.createElement('button')
      remove.textContent = 'Remove point'
      remove.addEventListener('click', () => {
        closeMenu()
        planRef.current.onRemoveWaypoint(i)
      })
      box.append(title, remove)
      const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: true, offset: 16, className: 'waypoint-popup' })
        .setLngLat(waypoints[i])
        .setDOMContent(box)
      popup.on('close', () => {
        if (menu === popup) menu = null
        pointMenuRef.current = { open: false, closedAt: Date.now() }
      })
      menu = popup
      pointMenuRef.current = { open: true, closedAt: 0 }
      popup.addTo(map)
    }
    // Our own drag, from pointer events: the same for a mouse and a finger (MapLibre's draggable markers don't move
    // under a finger on Android Chrome), and the map doesn't pan under it. onClick: a press that didn't move.
    // onMove: where it is while dragged, once a frame at most
    const draggable = (
      el: HTMLElement,
      marker: maplibregl.Marker,
      home: LonLat,
      onMove: (point: LonLat | null) => void,
      onDrop: (point: LonLat) => void,
      onClick: (e: MouseEvent) => void,
    ) => {
      let frame = 0
      el.style.cursor = cursor(el)
      el.style.touchAction = 'none'
      el.addEventListener('mousemove', (e) => {
        alt = e.altKey
        el.style.cursor = cursor(el)
      })
      let start: { x: number; y: number } | null = null
      let dragged = false
      for (const type of ['mousedown', 'touchstart'] as const) el.addEventListener(type, (e) => e.stopPropagation()) // the map's own handlers
      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return
        e.stopPropagation()
        el.setPointerCapture(e.pointerId)
        start = { x: e.clientX, y: e.clientY }
        dragged = false
      })
      el.addEventListener('pointermove', (e) => {
        if (!start || (!dragged && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4)) return
        if (!dragged) closeMenu()
        dragged = true
        dragging = el
        el.style.cursor = cursor(el)
        const box = map.getCanvasContainer().getBoundingClientRect()
        marker.setLngLat(map.unproject([e.clientX - box.left, e.clientY - box.top]))
        frame ||= requestAnimationFrame(() => {
          frame = 0
          const { lng, lat } = marker.getLngLat()
          if (dragging === el) onMove([lng, lat])
        })
      })
      const end = (cancelled: boolean) => {
        if (!start) return
        start = null
        if (!dragged) return
        dragging = null
        el.style.cursor = cursor(el)
        cancelAnimationFrame(frame)
        frame = 0
        onMove(null)
        if (cancelled) return void marker.setLngLat(home)
        const { lng, lat } = marker.getLngLat()
        onDrop([lng, lat])
      }
      el.addEventListener('pointerup', () => end(false))
      el.addEventListener('pointercancel', () => end(true))
      el.addEventListener('click', (e) => {
        e.stopPropagation() // not a map click: that would add a point here
        if (!dragged) onClick(e)
        dragged = false
      })
    }
    const markers = waypoints.map((point, i) => {
      const el = document.createElement('div')
      // The start (green, a ▶) and the end (a chequered flag) stand out from the points between
      el.className = `waypoint${i === 0 ? ' start' : i === last ? ' end' : ''}`
      if (i === 0) el.innerHTML = START_SVG
      el.title = `${i === 0 ? 'Start · ' : i === last ? 'End · ' : ''}${touch ? 'drag to move, tap for options' : 'drag to move, Alt+click to remove, right-click for options'}`
      const marker = new maplibregl.Marker({ element: el }).setLngLat(point).addTo(map)
      const move = (to: LonLat | null) => planRef.current.onDragWaypoints(to && waypoints.map((p, j) => (j === i ? to : p)), i)
      draggable(el, marker, point, move, (to) => planRef.current.onMoveWaypoint(i, to), (e) => {
        if (e.altKey && !touch) planRef.current.onRemoveWaypoint(i)
        else if (touch) openMenu(i)
      })
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault()
        e.stopPropagation()
        openMenu(i)
      })
      return marker
    })
    // The handles between the points, on the line once it's routed through them; none on a leg too short on screen
    const handles = legMidpoints(waypoints, draftLine?.coordinates ?? []).map(({ leg, at }) => {
      const el = document.createElement('div')
      el.className = 'waypoint-handle'
      el.title = touch ? 'Drag or tap to add a point here' : 'Drag to add a point here (or click)'
      const marker = new maplibregl.Marker({ element: el }).setLngLat(at).addTo(map)
      const move = (to: LonLat | null) => planRef.current.onDragWaypoints(to && insertAt(waypoints, leg, to), leg + 1)
      draggable(el, marker, at, move, (to) => planRef.current.onInsertWaypoint(leg, to), () => planRef.current.onInsertWaypoint(leg, at))
      return { leg, el, marker }
    })
    const fit = () => {
      for (const { leg, el } of handles) {
        const [a, b] = [map.project(waypoints[leg]), map.project(waypoints[leg + 1])]
        el.style.visibility = Math.hypot(a.x - b.x, a.y - b.y) < 48 ? 'hidden' : ''
      }
    }
    fit()
    map.on('zoomend', fit)
    // Alt pressed or let go while the mouse rests on a waypoint
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Alt' || e.altKey === alt) return
      alt = e.altKey
      markers.forEach((m) => (m.getElement().style.cursor = cursor(m.getElement())))
    }
    const onBlur = () => onKey(new KeyboardEvent('keyup', { key: 'Alt' }))
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', onBlur)
      map.off('zoomend', fit)
      closeMenu()
      markers.forEach((m) => m.remove())
      handles.forEach((h) => h.marker.remove())
    }
  }, [waypoints, draftLine, drawing])

  // Drawing: (+) over the whole map, whatever the layers under the mouse or a drag would show (App.css)
  useEffect(() => {
    const el = mapRef.current?.getContainer()
    if (!el || !drawing) return
    el.style.setProperty('--add-cursor', ADD_CURSOR)
    el.classList.add('drawing')
    return () => el.classList.remove('drawing')
  }, [drawing, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && lifts) setLifts(map, lifts)
    if (map && ready) setVehicleLifts(map, lifts)
  }, [lifts, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && carSharing) setCarSharing(map, carSharing)
  }, [carSharing, ready])

  const carSharingOn = layers.overlays.includes('carsharing')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) showCarSharing(map, carSharingOn)
  }, [carSharingOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && webcams) setWebcams(map, webcams)
  }, [webcams, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setOpenWebcam(map, webcam)
  }, [webcam, ready])

  const webcamsOn = layers.overlays.includes('webcams')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) showWebcams(map, webcamsOn)
  }, [webcamsOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && snow) setSnow(map, snow)
  }, [snow, ready])

  const avalanchesOn = layers.overlays.includes('avalanches')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) showAvalanches(map, avalanchesOn)
  }, [avalanchesOn, ready])

  const snowOn = layers.overlays.includes('snow')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) showSnow(map, snowOn)
  }, [snowOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && freshSnow) setFreshSnow(map, freshSnow)
  }, [freshSnow, ready])

  const freshSnowOn = layers.overlays.includes('freshsnow')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) showFreshSnow(map, freshSnowOn, snowOn)
  }, [freshSnowOn, snowOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready) return setSnowRaster(map, snowModel.index, snowModel.day, snowOn)
  }, [snowModel.index, snowModel.day, snowOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && huts) setSacHuts(map, huts)
  }, [huts, ready])

  const hutsOn = layers.overlays.includes('huts')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) showSacHuts(map, hutsOn)
  }, [hutsOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const p of PLACES) {
      const loaded = places[p.id]
      if (loaded) setPlaces(map, p.id, loaded)
    }
  }, [places, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setOpenPlace(map, place)
  }, [place, ready])

  // The sign of the one open in its panel, over the others, while its layer is on
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const on = (id: string) => layers.overlays.includes(id)
    const at = webcam && webcams?.features.find((f) => f.properties.source === webcam.source && f.properties.id === webcam.id)?.geometry.coordinates
    if (place && on(place.kind)) setOpenSign(map, { lon: place.lon, lat: place.lat, image: `place-${place.kind}`, hut: place.kind === 'mountainhuts' })
    else if (webcam && at && on('webcams')) setOpenSign(map, { lon: at[0], lat: at[1], image: webcamSign(webcam) })
    else if (centre && on('centres')) setOpenSign(map, { lon: centre.point[0], lat: centre.point[1], image: CENTRE_IMAGE })
    else setOpenSign(map, null)
  }, [place, webcam, webcams, centre, layers.overlays, ready])

  const placesOn = PLACES.filter((p) => layers.overlays.includes(p.id)).map((p) => p.id).join(',')
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const p of PLACES) showPlaces(map, p.id, placesOn.split(',').includes(p.id))
  }, [placesOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const s of SPORT_LINES) {
      const loaded = sports[s.id]
      if (loaded) setSports(map, s.id, loaded)
    }
  }, [sports, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && winterNumbers) setWinterNumbers(map, winterNumbers)
  }, [winterNumbers, ready])

  const { kept: trailsKept, alone: trailAlone, outline: trailOutline } = props.trails
  const keptKey = trailsKept?.join(',') ?? null
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) fadeTrails(map, keptKey === null ? null : keptKey ? keptKey.split(',') : [], trailAlone)
  }, [keptKey, trailAlone, ready])
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) pickTrail(map, trailOutline, props.ride)
  }, [trailOutline, props.ride, ready])

  const sportsOn = SPORT_LINES.filter((s) => layers.overlays.includes(s.id)).map((s) => s.id).join(',')
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const s of SPORT_LINES) showSports(map, s.id, sportsOn.split(',').includes(s.id))
  }, [sportsOn, ready])
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setFavouriteRides(map, props.favouriteRides, sportsOn.split(','))
  }, [props.favouriteRides, sportsOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setWeather(map, weather, weatherDate, layers.overlays.includes('weather'), weatherModel)
  }, [weather, weatherDate, weatherModel, layers.overlays, ready])

  const tone = fogTone(layers.base) // the fog's and the clouds' colours
  const fogOn = layers.overlays.includes('fog')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) return setFog(map, fogOn ? fog.index : null, fog.hour, layers.terrain, tone)
  }, [fog.index, fog.hour, fogOn, layers.terrain, tone, ready])

  const centresOn = layers.overlays.includes('centres')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready && centres) setCentres(map, centres)
  }, [centres, ready])
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) showCentres(map, centresOn)
  }, [centresOn, ready])

  const windOn = layers.overlays.includes('wind')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setWind(map, wind, windOn)
  }, [wind, windOn, ready])

  const cloudsOn = layers.overlays.includes('clouds')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setClouds(map, clouds, cloudsOn, tone)
  }, [clouds, cloudsOn, tone, ready])

  const sunlightOn = layers.overlays.includes('sunlight')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) setSunSpots(map, sunSpots, sunlightOn)
  }, [sunSpots, sunlightOn, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && stops) setStops(map, stops)
  }, [stops, ready])

  const stopsOn = layers.overlays.includes('stops')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) showStops(map, stopsOn, stops)
  }, [stopsOn, stops, ready])

  const liftsOn = layers.overlays.includes('lifts')
  useEffect(() => {
    const map = mapRef.current
    if (map && ready) return showLifts(map, liftsOn, layers.terrain, lifts)
  }, [lifts, liftsOn, layers.terrain, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready) filterStages(map, filter, favourites)
  }, [filter, favourites, ready])

  useEffect(() => {
    const map = mapRef.current
    if (map && ready && highlightId) return highlightStage(map, highlightId)
  }, [highlightId, ready])

  // The other hikes behind the open one
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    fadeStages(map, hikeOpen, routeNr)
    fadeMyHikes(map, hikeOpen)
  }, [hikeOpen, routeNr, ready])

  // Selected stage, its route, and start/end markers
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    selectStage(map, stage?.id ?? null, routeNr)
    showLegs(map, stage)
    if (!stage) return
    const markers = [
      endpointMarker('S', `Start: ${stage.from_name}`).setLngLat(stage.start),
      endpointMarker('E', `End: ${stage.to_name}`).setLngLat(stage.end),
    ]
    markers.forEach((m) => m.addTo(map))
    return () => markers.forEach((m) => m.remove())
  }, [stage, routeNr, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !photos.length) return
    // A photo whose icon would touch one already shown is hidden, re-picked after each move (its neighbours are a step
    // away in the photo viewer); smaller when the map is zoomed out, so they don't hide the trail
    let markers: maplibregl.Marker[] = []
    let shown = ''
    const draw = () => {
      const small = map.getZoom() < PHOTO_SMALL_BELOW_ZOOM
      // too far out, none: they'd only hide the trail
      const spaced = map.getZoom() < PHOTO_HIDDEN_BELOW_ZOOM ? [] : spacedPhotos(photos, (p) => map.project(p.at), small ? 21 : 26) // px: an icon and a little gap
      const signature = `${small}|${spaced.map((p) => p.key).join(',')}`
      if (signature === shown) return
      shown = signature
      markers.forEach((m) => m.remove())
      markers = spaced.map((p) => photoMarker(p, small).addTo(map))
    }
    const photoMarker = (p: MapPhoto, small: boolean) => {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = `photo-spot${small ? ' small' : ''}`
      el.title = p.title
      el.setAttribute('aria-label', `Photo: ${p.title}`)
      el.innerHTML = `<span>${CAMERA_SVG}</span>` // the look on the inner span: MapLibre places the button with its transform
      for (const type of ['mousedown', 'touchstart', 'pointerdown'] as const) el.addEventListener(type, (e) => e.stopPropagation()) // the map's own handlers
      el.addEventListener('click', (e) => {
        e.stopPropagation() // not a map click: that would pick what's under it
        onPhotoRef.current(p.key)
      })
      return new maplibregl.Marker({ element: el }).setLngLat(p.at)
    }
    draw()
    map.on('moveend', draw)
    return () => {
      map.off('moveend', draw)
      markers.forEach((m) => m.remove())
    }
  }, [photos])

  const photoLon = photoAt?.at[0], photoLat = photoAt?.at[1], photoBearing = photoAt?.bearing ?? null
  useEffect(() => {
    const map = mapRef.current
    if (!map || photoLon === undefined || photoLat === undefined) return
    const at: [number, number] = [photoLon, photoLat]
    const markers: maplibregl.Marker[] = []
    if (photoBearing !== null) {
      // A street-level photo: a wedge on the map the way the camera looked, turning with the map
      const cone = document.createElement('div')
      cone.className = 'photo-cone'
      cone.setAttribute('aria-hidden', 'true')
      markers.push(new maplibregl.Marker({ element: cone, anchor: 'center', rotation: photoBearing, rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(at))
    }
    const el = document.createElement('div')
    el.className = 'photo-pin'
    el.setAttribute('aria-hidden', 'true')
    markers.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(at))
    markers.forEach((m) => m.addTo(map))
    return () => markers.forEach((m) => m.remove())
  }, [photoLon, photoLat, photoBearing])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !profileAt) return
    const el = document.createElement('div')
    el.className = 'profile-pin'
    el.setAttribute('aria-hidden', 'true')
    const marker = new maplibregl.Marker({ element: el }).setLngLat(profileAt).addTo(map)
    // On a phone the sheet may cover the spot: the map moves just enough to show it
    const stop = window.innerWidth <= 720 ? keepInView(map, [profileAt], false) : null
    return () => {
      stop?.()
      marker.remove()
    }
  }, [profileAt])

  // A place picked in the search: an area whole, a point close up, clear of the results list on the left (on a phone the
  // list has closed); its pin stays while the search names it
  useEffect(() => {
    const map = mapRef.current
    if (!map || !found) return
    const [lon, lat] = found.center
    const pad = 0.012 // ~1 km round a point: the map stops at maxZoom anyway
    const list = document.querySelector('.sidebar-cards.shown:not(.sheet-peek)')?.getBoundingClientRect()
    const padding = fitPadding()
    if (window.innerWidth > 720) Object.assign(padding, { left: (list?.right ?? 0) + 40, right: 80 })
    map.fitBounds(found.bbox ?? [lon - pad, lat - pad, lon + pad, lat + pad], { padding, maxZoom: 14, duration: 800 })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per pick (seq), not when its pin comes and goes
  }, [found?.seq])
  const pinAt = found?.pin ? found.center : null
  const pinName = found?.name
  useEffect(() => {
    const map = mapRef.current
    if (!map || !pinAt) return
    const el = document.createElement('div')
    el.className = 'search-pin'
    el.title = pinName ?? ''
    el.setAttribute('aria-hidden', 'true')
    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(pinAt).addTo(map)
    return () => {
      marker.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the point, not a new array for it each render
  }, [pinAt?.[0], pinAt?.[1], pinName])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !focus) return
    // Room for the details panel (fitPadding): on a phone a bottom sheet, at the height it's open at (.panel.sheet)
    map.fitBounds(focus, { padding: fitPadding(), maxZoom: 14, duration: 800 })
    // Tilted, the fit is only roughly right, and a phone's sheet leaves little room: put right once there, unless the
    // visitor has taken the map meanwhile
    if (window.innerWidth > 720 || !map.getPitch()) return
    const [w, s, e, n] = focus
    return keepInView(map, [[w, s], [w, n], [e, s], [e, n]], true)
  }, [focus])

  // The first view, once every effect above has put its part in. Heights that come in move the camera, so it isn't
  // shown while they do
  useEffect(() => {
    if (!ready || !mapRef.current) return
    splashReached('layers')
    return whenDrawn(mapRef.current, () => setShown(true))
  }, [ready])

  // index.html's splash fades as the map comes in
  useEffect(() => {
    if (!shown) return
    splashReached('shown')
    const splash = document.getElementById('splash')
    splash?.classList.add('gone')
    const timer = setTimeout(() => splash?.remove(), 300)
    return () => clearTimeout(timer)
  }, [shown])

  return (
    <>
      <div className={shown ? 'map-first shown' : 'map-first'}><div ref={container} className="map" /></div>
      {light && light.strength > 0 && <div className="sun-tint" style={{ background: light.tint, opacity: light.strength }} aria-hidden="true" />}
    </>
  )
}

const FIRST_VIEW_MS = 6000 // a slow connection: the map shows by then, whole or not
const PHOTO_SMALL_BELOW_ZOOM = 13 // the photo icons' smaller size below this zoom
const PHOTO_HIDDEN_BELOW_ZOOM = 11 // no photo icons below this zoom

/** The ▶ on a drawn hike's start */
export const START_SVG = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.6v6.8L9.4 6z" fill="#fff"/></svg>'
/** A photo's icon on the map: a small camera */
export const CAMERA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5h6.8l1.4 2.2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.2a2 2 0 0 1 2-2h2.2z" fill="#fff"/><circle cx="12" cy="13" r="3.9" fill="#0b0b0b"/><circle cx="12" cy="13" r="2.2" fill="#fff" opacity=".35"/><circle cx="17.6" cy="9.6" r=".9" fill="#0b0b0b"/></svg>'

function endpointMarker(label: string, title: string): maplibregl.Marker {
  const el = document.createElement('div')
  el.className = 'endpoint'
  el.textContent = label
  el.title = title
  return new maplibregl.Marker({ element: el })
}

/** Move the map just enough for these points to be in fitPadding's room (centred there when they don't fit in it), now
 *  or `afterMove`, once the map's own move is over. Checked again after each move: tilted, or over the 3D ground, one
 *  isn't exact. Until the visitor takes the map, or the function returned is called. */
function keepInView(map: maplibregl.Map, points: LonLat[], afterMove: boolean): () => void {
  let left = 3 // moves at most
  const off = (values: number[], min: number, max: number) => {
    const lo = Math.min(...values)
    const hi = Math.max(...values)
    const by = hi - lo > max - min ? (lo + hi - min - max) / 2 : lo < min ? lo - min : hi > max ? hi - max : 0
    return Math.abs(by) < 2 ? 0 : by
  }
  const stop = () => {
    map.off('moveend', step)
    map.getContainer().removeEventListener('pointerdown', stop, true)
  }
  const wait = () => {
    map.on('moveend', step)
    map.getContainer().addEventListener('pointerdown', stop, true)
  }
  const step = () => {
    stop()
    if (!left--) return
    const pad = fitPadding()
    const at = points.map((p) => map.project(p))
    const by: [number, number] = [off(at.map((p) => p.x), pad.left, window.innerWidth - pad.right), off(at.map((p) => p.y), pad.top, window.innerHeight - pad.bottom)]
    if (!by[0] && !by[1]) return
    map.panBy(by, { duration: 200 })
    if (map.isMoving()) wait()
    else step() // reduced motion: there already
  }
  if (afterMove && map.isMoving()) wait()
  else step()
  return stop
}

/** Room round what the map fits: on a desktop for the details panel on the right; on a phone below the search box and
 *  filter chip, above the details' sheet (its summary card, or half the screen), the mini dock and the dock */
function fitPadding(): { top: number; bottom: number; left: number; right: number } {
  const h = window.innerHeight
  if (window.innerWidth > 720) {
    const drawer = isDesktop() && document.querySelector('.map-legend.open') ? 300 : 0 // beside the panel
    return { top: 60, bottom: 60, left: 60, right: Math.min(410 + drawer, Math.max(410, window.innerWidth - 260)) }
  }
  const root = getComputedStyle(document.documentElement)
  const px = (name: string, fallback: number) => parseFloat(root.getPropertyValue(name)) || fallback
  const sheetBottom = px('--mode-bar-top', 76) + 8
  // Half open, as sheet.css has it (from its classes: its height is still moving as it opens). Whole, it covers the
  // map: room as for half, to see it once lowered.
  const opened = document.querySelector('.panel.sheet-half, .panel.sheet-full')
  const bottom = opened ? sheetBottom + (h - sheetBottom - px('--edge', 8)) / 2 + 16 : Math.min(h * 0.45, sheetBottom + px('--sheet-peek', 72) + 16)
  return { top: Math.min(78 + px('--bar-h', 32), h * 0.18), bottom, left: 30, right: 64 }
}
