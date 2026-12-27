// The flyover's 3D scene: CesiumJS with swisstopo's own terrain mesh, aerial photos, buildings and trees (all
// open, no key, no Cesium ion account). The only file that imports Cesium, so it's downloaded only with the first flyover.

import { Cartesian3, Cartographic, Color, Ellipsoid, Math as CesiumMath, Rectangle } from '@cesium/core'
import {
  CallbackPositionProperty, CustomShader, Cesium3DTileset, CesiumTerrainProvider, CesiumWidget, Credit, DirectionalLight, ImageryLayer, PolylineOutlineMaterialProperty,
  sampleTerrain, DynamicAtmosphereLightingType, UrlTemplateImageryProvider,
} from '@cesium/engine'
import '@cesium/engine/Source/Widget/CesiumWidget.css'
import { SWISS_BOUNDS, wmts } from '../../../basemap/basemaps'
import { toWgs84 } from '../../../data_providers/swisstopo/geo'
import type { XY } from '../../../data_providers/swisstopo/types'
import { lightAt, type Sun } from '../../../layers/sunLight'
import { loadGround } from './mountainShadows'
import { shadowMaterial, type ShadowMaterial } from './shadowMaterial'
import { along, fly, plan, type Flight, type XYZ } from './flight'

const SERVICE = 'https://3d.geo.admin.ch'
const TILESETS = { buildings: 'ch.swisstopo.swissbuildings3d.3d', trees: 'ch.swisstopo.vegetation.3d' }
export type SunAt = (minute: number) => Sun
export type Extra = keyof typeof TILESETS
const HEIGHTS_LEVEL = 14 // the terrain's level the heights are read at: about 20 m between its points

// How coarse the terrain and photos may look, in pixels (Cesium's own is 2): 3 downloads far less, hardly seen moving
const DETAIL = 3
const LINE_UP_M = 8 // the line over the ground, as it's straight between its points

export type Scene = {
  flight: Flight
  /** The view at a share (0–1) of the way */
  show: (share: number) => void
  /** The clock: the light, the shadows and the sky follow the sun there. The same `sunAt` for the same day */
  setTime: (minute: number, sunAt: SunAt) => void
  shadows: (on: boolean) => void
  extra: (name: Extra, on: boolean) => Promise<void>
  /** Whether everything in view is there */
  loaded: () => boolean
  destroy: () => void
}

const cartographic = (p: XY) => Cartographic.fromDegrees(...toWgs84(p))
const cartesian = ([x, y, z]: XYZ) => Cartesian3.fromDegrees(...toWgs84([x, y]), z)

export async function openScene(box: HTMLElement, line: XY[], signal: AbortSignal): Promise<Scene> {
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
    msaaSamples: 4,
  })
  const { scene } = widget
  widget.resolutionScale = Math.min(window.devicePixelRatio, 1.5) / window.devicePixelRatio
  scene.screenSpaceCameraController.enableInputs = false // the flight has the camera
  scene.globe.baseColor = Color.fromCssColorString('#8b9482') // past the border, where there's no photo
  scene.globe.depthTestAgainstTerrain = true
  scene.globe.maximumScreenSpaceError = DETAIL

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

  // The mountains' shadows, once their ground is there; without it, none
  let shadowsOn = true
  let shade: ShadowMaterial | null = null
  let time: { minute: number; sunAt: SunAt } | null = null
  void loadGround(line.map(toWgs84), signal).then((around) => {
    if (signal.aborted || widget.isDestroyed()) return
    shade = shadowMaterial(around)
    shade.show(shadowsOn)
    shade.setEye(scene.camera.positionWC)
    scene.globe.material = shade.material
    if (time) setTime(time.minute, time.sunAt)
  }).catch(() => {})

  const setTime = (minute: number, sunAt: SunAt) => {
    time = { minute, sunAt }
    setSun(sunAt(minute))
    // A new picture is drawn a frame later: one more, as a still view draws only when asked
    if (shade?.setTime(minute, sunAt)) requestAnimationFrame(() => !widget.isDestroyed() && scene.requestRender())
  }

  const modelLight = new Cartesian3() // the buildings' and trees', reckoned stronger than the ground's
  const setSun = ({ azimuth, altitude }: Sun) => {
    const up = Ellipsoid.WGS84.geodeticSurfaceNormal(walker)
    const east = Cartesian3.normalize(Cartesian3.cross(Cartesian3.UNIT_Z, up, new Cartesian3()), new Cartesian3())
    const north = Cartesian3.cross(up, east, new Cartesian3())
    const [a, h] = [CesiumMath.toRadians(azimuth), CesiumMath.toRadians(altitude)]
    const to = [[east, Math.sin(a) * Math.cos(h)], [north, Math.cos(a) * Math.cos(h)], [up, Math.sin(h)]] as const
    light.direction = to.reduce((sum, [axis, by]) => Cartesian3.add(sum, Cartesian3.multiplyByScalar(axis, -by, new Cartesian3()), sum), new Cartesian3())
    const { tint, strength } = lightAt(altitude)
    light.color = Color.lerp(Color.WHITE, Color.fromCssColorString(tint), strength, new Color())
    light.intensity = 0.35 + 0.65 * Math.min(1, Math.max(0, (altitude + 6) / 10)) // dim, not black, at night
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
    const tilt = CesiumMath.toRadians(13)
    const above = Cartesian3.cross(right, direction, new Cartesian3())
    const look = Cartesian3.add(Cartesian3.multiplyByScalar(direction, Math.cos(tilt), new Cartesian3()), Cartesian3.multiplyByScalar(above, Math.sin(tilt), new Cartesian3()), new Cartesian3())
    scene.camera.setView({ destination: from, orientation: { direction: look, up: Cartesian3.cross(right, look, new Cartesian3()) } })
    shade?.setEye(from)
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

  return {
    flight,
    show,
    setTime,
    shadows: (on) => {
      shadowsOn = on
      shade?.show(on)
      if (time) setTime(time.minute, time.sunAt)
      scene.requestRender()
    },
    extra,
    loaded: () => scene.globe.tilesLoaded && [...tilesets.values()].every((t) => !t.show || t.tilesLoaded),
    destroy: () => widget.destroy(),
  }
}
