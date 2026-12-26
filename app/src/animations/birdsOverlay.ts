// Soaring alpine birds (golden eagles & alpine choughs), on the canvas over the map (mapCanvas.ts), so they fly
// without the map drawing itself again: seen from above on the flat map, their wings in 3D on the tilted one, hidden
// behind the ridges by the canvas's own look at the terrain.

import type * as maplibregl from 'maplibre-gl'
import { TERRAIN } from '../basemap/basemaps'
import { alive } from '../layers/common'
import { animates, onAnimationChange } from '../storage/store'
import { isPhone } from '../ui/shared/platform'
import type { BBox } from '../data_providers/swisstopo/types'
import { MIN_BIRD_ZOOM, birdInBounds, createAlpineBirds, stepBirds, type AlpineBird } from './alpineBirds'
import { birdWings } from './birds3d'
import { mapCanvas, type Color } from './mapCanvas'
import type { MapView } from './mapView'

type SegFn = (x1: number, y1: number, x2: number, y2: number, width: number, color: Color) => void
type TriFn = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color: Color) => void

const DESKTOP_FRAME_MS = 50
const PHONE_FRAME_MS = 66
const METRES_PER_DEG_LAT = 111_320
const frameMs = () => (isPhone() ? PHONE_FRAME_MS : DESKTOP_FRAME_MS)
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const canFly = () => animates('birds') && !reducedMotion()

/** Dark grey edge: it firms up their shape without a bright outline */
const HALO: Color = [0x3a / 255, 0x3a / 255, 0x3a / 255, 0.85]
const EAGLE: Color = [0x4a / 255, 0x2c / 255, 0x1a / 255, 1]
const CHOUGH: Color = [0x1e / 255, 0x29 / 255, 0x3b / 255, 1]
const birdColor = (b: AlpineBird): Color => (b.kind === 'eagle' ? EAGLE : CHOUGH)

function drawBird(seg: SegFn, x: number, y: number, angleRad: number, b: AlpineBird, zoom: number) {
  const isEagle = b.kind === 'eagle'
  const scale = Math.max(0.75, Math.min(1.45, 0.75 + (zoom - MIN_BIRD_ZOOM) * 0.14))
  const span = (isEagle ? 6 : 3.5) * scale
  const flapAmt = Math.sin(b.flap) * (isEagle ? 0.9 : 1.0)
  const wingDip = flapAmt * span * (isEagle ? 0.62 : 0.72)
  const midBend = flapAmt * span * 0.18
  const bodyLen = span * 0.38
  const width = isEagle ? 1.6 : 1.1
  const cos = Math.cos(angleRad)
  const sin = Math.sin(angleRad)
  const toScreen = (lx: number, ly: number): [number, number] => [x + lx * cos - ly * sin, y + lx * sin + ly * cos]

  const tipL = toScreen(-bodyLen * 0.4 + wingDip * 0.35, -span + wingDip)
  const midL = toScreen(bodyLen * 0.32, -span * 0.45 + midBend * 0.6)
  const nose = toScreen(bodyLen * 0.55, 0)
  const midR = toScreen(bodyLen * 0.32, span * 0.45 - midBend * 0.6)
  const tipR = toScreen(-bodyLen * 0.4 + wingDip * 0.35, span - wingDip)
  const tailStart = toScreen(bodyLen * 0.2, 0)
  const tailEnd = toScreen(-bodyLen * 0.9, 0)

  for (const [color, extra] of [[HALO, 1], [birdColor(b), 0]] as const) {
    const w = width + extra
    seg(tipL[0], tipL[1], midL[0], midL[1], w, color)
    seg(midL[0], midL[1], nose[0], nose[1], w, color)
    seg(nose[0], nose[1], midR[0], midR[1], w, color)
    seg(midR[0], midR[1], tipR[0], tipR[1], w, color)
    seg(tailStart[0], tailStart[1], tailEnd[0], tailEnd[1], w, color)
  }
}

function drawBird3d(tri: TriFn, seg: SegFn, view: MapView, bird: AlpineBird, altitude: number) {
  const triangles: [number, number][][] = []
  for (const triangle of birdWings(bird, 1 / view.pixelsPerMetre)) {
    const pts = triangle.map(([east, north, up]) => {
      const p = view.project(bird.lon + east / (METRES_PER_DEG_LAT * bird.cosLat), bird.lat + north / METRES_PER_DEG_LAT, altitude + up)
      return p ? ([p.x, p.y] as [number, number]) : null
    })
    if (pts.some((p) => !p)) continue
    triangles.push(pts as [number, number][])
  }
  for (const [a, b, c] of triangles) {
    seg(a[0], a[1], b[0], b[1], 1.4, HALO)
    seg(b[0], b[1], c[0], c[1], 1.4, HALO)
    seg(c[0], c[1], a[0], a[1], 1.4, HALO)
  }
  const color = birdColor(bird)
  for (const [a, b, c] of triangles) {
    tri(a[0], a[1], b[0], b[1], c[0], c[1], color)
  }
}

export function addBirdsOverlay(map: maplibregl.Map): void {
  const canvas = mapCanvas(map)
  const birds = createAlpineBirds()
  // Their height glides to the one over the ground below, which is looked up only a few times a second
  const heights = new WeakMap<AlpineBird, number>()
  let raf = 0
  let lastTs = 0
  let lastDraw = 0
  let moving = false

  // The view and a margin around it: only its birds move and are drawn
  const viewBounds = (): BBox => {
    const b = map.getBounds()
    const padLon = (b.getEast() - b.getWest()) * 0.12
    const padLat = (b.getNorth() - b.getSouth()) * 0.12
    return [b.getWest() - padLon, b.getSouth() - padLat, b.getEast() + padLon, b.getNorth() + padLat]
  }
  const birdsInView = () => {
    const bounds = viewBounds()
    const zoom = map.getZoom()
    return birds.filter((b) => zoom >= b.minZoom && birdInBounds(b, bounds))
  }

  const flying = () => canFly() && !moving && map.getZoom() >= MIN_BIRD_ZOOM

  canvas.add(({ tri, seg, view, width, height, spot }) => {
    if (!flying()) return false
    const tilted = !!map.getTerrain() || map.getPitch() > 5
    const bearing = (map.getBearing() * Math.PI) / 180
    const ground = (lon: number, lat: number) => map.queryTerrainElevation([lon, lat]) ?? 0
    let drew = false
    for (const bird of birdsInView()) {
      const hover = tilted ? (bird.kind === 'eagle' ? 180 : 110) * TERRAIN.exaggeration : 0
      // Over the bird and its peak's centre, whichever is higher
      const { ground: under, hidden } = spot(bird, bird.lon, bird.lat, hover, () => Math.max(ground(bird.lon, bird.lat), ground(bird.centerLon, bird.centerLat)))
      const was = heights.get(bird)
      const now = was === undefined || Math.abs(under - was) > 400 ? under : was + (under - was) * 0.12
      heights.set(bird, now)
      if (hidden) continue
      const p = view.project(bird.lon, bird.lat, now + hover)
      if (!p || p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) continue
      if (tilted) drawBird3d(tri, seg, view, bird, now + hover)
      else drawBird(seg, p.x, p.y, -bird.heading - bearing, bird, map.getZoom())
      drew = true
    }
    return drew
  })

  const stop = () => {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
  }

  const tick = (now: number) => {
    raf = 0
    if (!alive(map) || document.hidden) return
    if (!flying()) return canvas.draw()
    stepBirds(birdsInView(), (now - lastTs) / 1000)
    lastTs = now
    if (now - lastDraw >= frameMs()) {
      lastDraw = now
      canvas.draw()
    }
    raf = requestAnimationFrame(tick)
  }

  const sync = () => {
    canvas.draw()
    if (!flying() || document.hidden) return stop()
    if (raf) return
    lastTs = lastDraw = performance.now()
    raf = requestAnimationFrame(tick)
  }

  const offAnimation = onAnimationChange(sync)
  document.addEventListener('visibilitychange', sync)
  map.on('movestart', (e) => {
    if (!e.originalEvent || !isPhone()) return
    moving = true
    sync()
  })
  map.on('moveend', () => {
    moving = false
    sync()
  })
  map.on('remove', () => {
    stop()
    document.removeEventListener('visibilitychange', sync)
    offAnimation()
  })

  sync()
}
