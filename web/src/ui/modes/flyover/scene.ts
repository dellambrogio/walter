// The flyover's 3D scene: CesiumJS with swisstopo's own terrain mesh, aerial photos, buildings and trees (all
// open, no key, no Cesium ion account). The only file that imports Cesium, so it's downloaded only with the first flyover.

import { Cartesian3, Cartographic, Color, Ellipsoid, Math as CesiumMath, PerspectiveFrustum, Rectangle } from '@cesium/core'
import {
  CallbackPositionProperty, CustomShader, Cesium3DTileset, CesiumTerrainProvider, CesiumWidget, Credit, DirectionalLight, ImageryLayer, PolylineOutlineMaterialProperty,
  sampleTerrain, DynamicAtmosphereLightingType, UrlTemplateImageryProvider,
} from '@cesium/engine'
import '@cesium/engine/Source/Widget/CesiumWidget.css'
import { SWISS_BOUNDS, wmts } from '../../../basemap/basemaps'
import { toWgs84 } from '../../../data_providers/swisstopo/geo'
import type { XY } from '../../../data_providers/swisstopo/types'
import { lightAt, type Sun } from '../../../layers/sunLight'
import { cloudLayer, loadCloudDay, precipitation, type CloudLayer } from './clouds'
import { airAt, CLEAR_AIR, glowAt, stormy, withAir, type CloudDay } from './sky'
import { fetchCloudsIndex, fetchFogIndex, fetchSnowGrid, fetchSnowIndex, snowDay } from '../../../data_providers/meteoswiss/api'
import { fogLayer, loadFogDay, type FogLayer } from './fog'
import { groundMaterial, type GroundMaterial } from './groundMaterial'
import { loadGround, REACH, REACH_LITE } from './mountainShadows'
import { snowCover } from './snow'
import { along, fly, plan, type Flight, type XYZ } from './flight'

const SERVICE = 'https://3d.geo.admin.ch'
const TILESETS = { buildings: 'ch.swisstopo.swissbuildings3d.3d', trees: 'ch.swisstopo.vegetation.3d' }
/** What of the weather is shown */
export type Weather = { fog: boolean; clouds: boolean; snow: boolean; falling: boolean }
/** What the forecast has of each */
export type Forecast = Weather
export type SunAt = (minute: number) => Sun
export type Extra = keyof typeof TILESETS
const HEIGHTS_LEVEL = 14 // the terrain's level the heights are read at: about 20 m between its points

// How coarse the terrain and photos may look, in pixels (Cesium's own is 2): 3 downloads far less, hardly seen moving
const DETAIL = 3
// Lighter on a phone: `scale` is the most pixels drawn for a CSS one, `tiles` how many of the terrain's are kept when out of view
const FULL = { detail: DETAIL, scale: 1.5, msaa: 4, tiles: 100, reach: REACH }
const LITE: typeof FULL = { detail: 5, scale: 1.5, msaa: 2, tiles: 40, reach: REACH_LITE }
const DAYLIGHT: Sun = { azimuth: 150, altitude: 50 } // without the clock's light: high enough to be neutral, aside enough to shape the relief
const LINE_UP_M = 8 // the line over the ground, as it's straight between its points

export type Film = {
  /** Draws a moment of the flight, waits for what's in view (a while at most), and gives the picture to `take`, there only during
   *  that call; `seconds` is the film's own time, for what moves by itself. Whether a thunderstorm is likely there */
  frame: (at: { share: number; minute: number; sunAt: SunAt; seconds: number; wait: number }, take: (picture: HTMLCanvasElement, storm: boolean) => void) => Promise<void>
  end: () => void
}

export type Scene = {
  flight: Flight
  /** The view at a share (0–1) of the way */
  show: (share: number) => void
  /** The clock: the light, the shadows and the sky follow the sun there. The same `sunAt` for the same day.
   *  Whether the walker is where a thunderstorm is likely then, whatever is shown */
  setTime: (minute: number, sunAt: SunAt) => boolean
  /** The clock's light, or a plain daylight whatever the time */
  light: (on: boolean) => void
  shadows: (on: boolean) => void
  /** Loads the forecast of a day, for the minutes flown; what there is of it */
  loadWeather: (day: string, from: number, to: number) => Promise<Forecast>
  weather: (shown: Weather) => void
  extra: (name: Extra, on: boolean) => Promise<void>
  /** Starts filming: from here to its end(), the scene is drawn only by its frames, this many pixels big */
  film: (width: number, height: number) => Film
  /** Whether everything in view is there */
  loaded: () => boolean
  destroy: () => void
}

const cartographic = (p: XY) => Cartographic.fromDegrees(...toWgs84(p))
const cartesian = ([x, y, z]: XYZ) => Cartesian3.fromDegrees(...toWgs84([x, y]), z)

export async function openScene(box: HTMLElement, line: XY[], signal: AbortSignal, { glows = true, lite = false } = {}): Promise<Scene> {
  const quality = lite ? LITE : FULL
  // Where Cesium finds its workers and textures (vite.config.ts, cesiumFiles); read at their first use
  Object.assign(window, { CESIUM_BASE_URL: `${import.meta.env.BASE_URL}cesium/` })
  const terrain = await CesiumTerrainProvider.fromUrl(`${SERVICE}/ch.swisstopo.terrain.3d/v1`, { requestVertexNormals: true, credit: new Credit('© swisstopo', true) })
  signal.throwIfAborted()

  // The ground under the walker, under the camera and between them, read in one go
  const ground = plan(line)
  const points = [...ground.walker, ...ground.camera, ...ground.between.flat()].map(cartographic)
  await sampleTerrain(terrain, HEIGHTS_LEVEL, points)
  signal.throwIfAborted()
  const z = points.map((p) => p.height ?? 0)
  const n = ground.walker.length
  const flight = fly(ground, {
    walker: z.slice(0, n),
    camera: z.slice(n, 2 * n),
    between: ground.between.map((at, i) => at.map((_, k) => z[2 * n + i * at.length + k])),
  })

  const widget = new CesiumWidget(box, {
    terrainProvider: terrain,
    baseLayer: new ImageryLayer(new UrlTemplateImageryProvider({
      url: wmts('ch.swisstopo.swissimage', 'jpeg'),
      rectangle: Rectangle.fromDegrees(...SWISS_BOUNDS),
      maximumLevel: 19,
      credit: new Credit('© swisstopo', true),
    }), { gamma: 1.35 }), // brighter: the light and the shadows darken them
    requestRenderMode: true, // draws only when something changes: nothing while paused
    useBrowserRecommendedResolution: false,
    msaaSamples: quality.msaa,
  })
  const { scene } = widget
  widget.resolutionScale = Math.min(window.devicePixelRatio, quality.scale) / window.devicePixelRatio
  scene.screenSpaceCameraController.enableInputs = false // the flight has the camera
  scene.globe.baseColor = Color.fromCssColorString('#8b9482') // past the border, where there's no photo
  scene.globe.depthTestAgainstTerrain = true
  if (scene.skyBox) scene.skyBox.show = false // no stars: the flight is by day
  scene.globe.maximumScreenSpaceError = quality.detail
  scene.globe.tileCacheSize = quality.tiles

  let walker = cartesian(flight.walker[0])
  widget.entities.add({
    polyline: {
      positions: flight.walker.map(([x, y, up]) => cartesian([x, y, up + LINE_UP_M])),
      width: 6,
      material: new PolylineOutlineMaterialProperty({ color: Color.fromCssColorString('#e5322d'), outlineColor: Color.WHITE, outlineWidth: 2 }),
      depthFailMaterial: Color.fromCssColorString('#e5322d').withAlpha(0.35), // behind a slope: faint
    },
  })
  widget.entities.add({
    position: new CallbackPositionProperty(() => walker, false),
    point: { pixelSize: 16, color: Color.WHITE, outlineColor: Color.fromCssColorString('#8a0f14'), outlineWidth: 4, disableDepthTestDistance: Number.POSITIVE_INFINITY },
  })

  // The sun of the clock: its direction, its colour, the shadows it casts, and the sky by it
  const light = new DirectionalLight({ direction: new Cartesian3(0, 0, -1), intensity: 1 })
  scene.light = light
  scene.atmosphere.dynamicLighting = DynamicAtmosphereLightingType.SCENE_LIGHT
  scene.globe.enableLighting = true
  scene.globe.dynamicAtmosphereLighting = true
  scene.globe.dynamicAtmosphereLightingFromSun = false
  scene.globe.lambertDiffuseMultiplier = 0.6 // softer than Cesium's own: the photos have shadows of their own
  scene.globe.vertexShadowDarkness = 0.7

  // On the ground: the mountains' shadows once their heights are there, the snow, the haze; without any, the photos alone
  const lonLats = line.map(toWgs84)
  const bounds: [number, number, number, number] = [Math.min(...lonLats.map((p) => p[0])), Math.min(...lonLats.map((p) => p[1])), Math.max(...lonLats.map((p) => p[0])), Math.max(...lonLats.map((p) => p[1]))]
  const onGround = groundMaterial([(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2])
  scene.globe.material = onGround.material
  const gone = () => signal.aborted || widget.isDestroyed()
  let shadowsOn = true
  let lightOn = true
  let time: { minute: number; sunAt: SunAt } | null = null
  const redraw = () => time && setTime(time.minute, time.sunAt)
  void loadGround(lonLats, quality.reach.near, signal).then((ground) => {
    if (gone()) return
    onGround.setGround(ground)
    redraw()
  }).catch(() => {})

  // The hiking day's weather: the fog, and the snow lying
  let fog: FogLayer | null = null
  let snow: Parameters<GroundMaterial['setSnow']>[0] = null
  let shown: Weather = { fog: true, clouds: true, snow: true, falling: true }
  let clouds: CloudLayer | null = null
  let cloudDay: CloudDay | null = null
  let fall: ReturnType<typeof precipitation> | null = null
  let wantedDay = ''
  const loadWeather = async (day: string, from: number, to: number): Promise<Forecast> => {
    wantedDay = day
    const [fogIndex, snowIndex, cloudsIndex] = await Promise.all([fetchFogIndex(), fetchSnowIndex(), fetchCloudsIndex()])
    const lying = snowIndex && snowDay(snowIndex, day)
    const [hours, cover, cloudHours] = await Promise.all([
      fogIndex ? loadFogDay(fogIndex, day, bounds, from, to).catch(() => null) : null,
      snowIndex && lying ? Promise.all([fetchSnowGrid(snowIndex, lying), loadGround(lonLats, quality.reach.far, signal)]).then(([grid, ground]) => ({ box: ground, cols: ground.cols, rows: ground.rows, cover: snowCover(ground, grid) })).catch(() => null) : null,
      cloudsIndex ? loadCloudDay(cloudsIndex, day, from, to).catch(() => null) : null,
    ])
    if (gone() || wantedDay !== day) return { fog: false, clouds: false, snow: false, falling: false }
    fog?.show({ fog: false, clouds: false })
    fog = hours && fogLayer(scene, hours)
    snow = cover
    clouds?.set(0, 0, 0, glowAt(0))
    cloudDay = cloudHours
    clouds = cloudHours && cloudLayer(scene, cloudHours, bounds)
    if (cloudHours) fall ??= precipitation(scene, walker)
    if (hours || cover || cloudHours) widget.creditDisplay.addStaticCredit(new Credit('© MeteoSwiss', true)) // once, however often it's added
    showWeather()
    return { fog: !!hours, clouds: !!(hours || cloudHours), snow: !!cover, falling: !!cloudHours }
  }
  const showWeather = () => {
    fog?.show(shown)
    onGround.setSnow(shown.snow ? snow : null)
    redraw()
    drawAgain()
  }
  /** A new picture is drawn a frame later: one more, as a still view draws only when asked */
  const drawAgain = () => void requestAnimationFrame(() => !widget.isDestroyed() && scene.requestRender())

  const axesAt = (p: Cartesian3) => {
    const up = Ellipsoid.WGS84.geodeticSurfaceNormal(p)
    const east = Cartesian3.normalize(Cartesian3.cross(Cartesian3.UNIT_Z, up, new Cartesian3()), new Cartesian3())
    return { up, east, north: Cartesian3.cross(up, east, new Cartesian3()) }
  }
  const placeOf = (p: Cartesian3) => {
    const c = Cartographic.fromCartesian(p)
    return { lon: CesiumMath.toDegrees(c.longitude), lat: CesiumMath.toDegrees(c.latitude), height: c.height }
  }
  let filmed: number | null = null // the film's seconds while filming, else the real ones
  let onceMore = false // a new picture is drawn only a frame later
  const setTime = (minute: number, sunAt: SunAt) => {
    const seconds = filmed ?? performance.now() / 1000
    time = { minute, sunAt }
    const here = placeOf(walker)
    const air = cloudDay ? airAt(cloudDay, minute, here) : CLEAR_AIR
    const sky = withAir(fog ? fog.set(minute, placeOf(scene.camera.positionWC), here) : { haze: 0, grey: 0, aboveClouds: 0 }, air, shown)
    clouds?.set(minute, shown.clouds ? 1 - sky.aboveClouds : 0, shown.clouds ? 1 : 0, glows ? glowAt(seconds) : { beat: 0, strength: 0 })
    const falls = shown.falling ? 1 - sky.aboveClouds : 0
    fall?.({ rain: air.rain * falls, snow: air.snow * falls }, axesAt(scene.camera.positionWC), seconds)
    if (lightOn) setSun(sunAt(minute), sky.grey)
    else setSun(DAYLIGHT, 0)
    onGround.setHaze(sky.haze)
    if (scene.skyAtmosphere) {
      // No blue sky under the clouds or in the fog
      const dull = Math.max(sky.grey * (1 - sky.aboveClouds), sky.haze)
      scene.skyAtmosphere.saturationShift = -0.85 * dull
      scene.skyAtmosphere.brightnessShift = -0.14 * dull // else white: brighter than the snow
    }
    if (onGround.setTime(minute, sunAt, shadowsOn ? 1 - 0.95 * sky.grey : 0)) {
      onceMore = true
      drawAgain()
    }
    return stormy(air)
  }

  const modelLight = new Cartesian3() // the buildings' and trees', reckoned stronger than the ground's
  const setSun = ({ azimuth, altitude }: Sun, grey: number) => {
    const { up, east, north } = axesAt(walker)
    const [a, h] = [CesiumMath.toRadians(azimuth), CesiumMath.toRadians(altitude)]
    const to = [[east, Math.sin(a) * Math.cos(h)], [north, Math.cos(a) * Math.cos(h)], [up, Math.sin(h)]] as const
    light.direction = to.reduce((sum, [axis, by]) => Cartesian3.add(sum, Cartesian3.multiplyByScalar(axis, -by, new Cartesian3()), sum), new Cartesian3())
    const { tint, strength } = lightAt(altitude)
    light.color = Color.lerp(Color.WHITE, Color.fromCssColorString(tint), strength * (1 - grey), new Color())
    light.intensity = 0.35 + 0.65 * Math.min(1, Math.max(0, (altitude + 6) / 10)) * (1 - 0.18 * grey) // dim, not black, at night
    const { red, green, blue } = light.color
    Cartesian3.multiplyByScalar(new Cartesian3(red, green, blue), 2.4 * light.intensity, modelLight) // in place: they hold it
    scene.requestRender()
  }

  const show = (share: number) => {
    walker = cartesian(along(flight.walker, share))
    const from = cartesian(along(flight.camera, share))
    const direction = Cartesian3.normalize(Cartesian3.subtract(walker, from, new Cartesian3()), new Cartesian3())
    const vertical = Ellipsoid.WGS84.geodeticSurfaceNormal(from)
    const right = Cartesian3.normalize(Cartesian3.cross(direction, vertical, new Cartesian3()), new Cartesian3())
    // Raised a little: the walker in the lower part of the view, the mountains ahead above them
    const { frustum } = scene.camera
    const tilt = Math.min(CesiumMath.toRadians(13), lite && frustum instanceof PerspectiveFrustum ? frustum.fovy! * 0.2 : Infinity) // less in a phone's low view on its side, else they're under the bar
    const above = Cartesian3.cross(right, direction, new Cartesian3())
    const look = Cartesian3.add(Cartesian3.multiplyByScalar(direction, Math.cos(tilt), new Cartesian3()), Cartesian3.multiplyByScalar(above, Math.sin(tilt), new Cartesian3()), new Cartesian3())
    scene.camera.setView({ destination: from, orientation: { direction: look, up: Cartesian3.cross(right, look, new Cartesian3()) } })
    onGround.setEye(from)
    scene.requestRender()
  }
  show(0)

  const tilesets = new Map<Extra, Cesium3DTileset>()
  const wanted = new Map<Extra, boolean>()
  const extra = async (name: Extra, on: boolean) => {
    wanted.set(name, on)
    let tileset = tilesets.get(name)
    if (!tileset && on) {
      const made = await Cesium3DTileset.fromUrl(`${SERVICE}/${TILESETS[name]}/v1/tileset.json`)
      if (widget.isDestroyed() || tilesets.has(name)) return made.destroy()
      // Light of their own in the shade, else they're black there
      made.customShader = new CustomShader({ fragmentShaderText: 'void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) { material.emissive += material.diffuse * 0.22; }' })
      made.lightColor = modelLight
      tilesets.set(name, made)
      scene.primitives.add(made)
      tileset = made
    }
    if (tileset) tileset.show = wanted.get(name) === true
    scene.requestRender()
  }

  const loaded = () => scene.globe.tilesLoaded && [...tilesets.values()].every((t) => !t.show || t.tilesLoaded)
  const film = (width: number, height: number): Film => {
    const before = { style: box.getAttribute('style'), scale: widget.resolutionScale }
    // As big as the film whatever the window, shown shrunk (or grown) to fit in it
    const fit = Math.min(window.innerWidth / width, window.innerHeight / height)
    Object.assign(box.style, { inset: 'auto', left: '50%', top: '50%', width: `${width}px`, height: `${height}px`, transform: `translate(-50%, -50%) scale(${fit})` })
    widget.useDefaultRenderLoop = false
    const draw = () => {
      widget.resolutionScale = 1 / window.devicePixelRatio
      widget.resize()
      scene.requestRender()
      widget.render()
    }
    return {
      frame: async ({ share, minute, sunAt, seconds, wait }, take) => {
        filmed = seconds
        onceMore = false
        show(share)
        const storm = setTime(minute, sunAt)
        draw()
        const until = performance.now() + wait
        while (onceMore || (!loaded() && performance.now() < until)) {
          onceMore = false
          await new Promise((r) => setTimeout(r, 10))
          if (gone()) return
          draw()
        }
        take(scene.canvas, storm)
      },
      end: () => {
        filmed = null
        if (widget.isDestroyed()) return
        if (before.style === null) box.removeAttribute('style')
        else box.setAttribute('style', before.style)
        widget.resolutionScale = before.scale
        widget.useDefaultRenderLoop = true
        redraw()
        drawAgain()
      },
    }
  }

  return {
    flight,
    show,
    film,
    setTime,
    loadWeather,
    weather: (now) => {
      shown = now
      showWeather()
    },
    light: (on) => {
      lightOn = on
      redraw()
    },
    shadows: (on) => {
      shadowsOn = on
      redraw()
      scene.requestRender()
    },
    extra,
    loaded,
    destroy: () => widget.destroy(),
  }
}
