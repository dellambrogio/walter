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
import { mapCanvas } from './mapCanvas'
import type { MapView } from './mapView'

const DESKTOP_FRAME_MS = 33
const PHONE_FRAME_MS = 66
const METRES_PER_DEG_LAT = 111_320
const frameMs = () => (isPhone() ? PHONE_FRAME_MS : DESKTOP_FRAME_MS)
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const canFly = () => animates('birds') && !reducedMotion()

function strokeBirdShape(ctx: CanvasRenderingContext2D, span: number, bodyLen: number, wingDip: number, midBend: number) {
  ctx.beginPath()
  ctx.moveTo(-bodyLen * 0.4 + wingDip * 0.35, -span + wingDip)
  ctx.quadraticCurveTo(bodyLen * 0.45, -span * 0.42 + midBend, bodyLen * 0.55, 0)
  ctx.quadraticCurveTo(bodyLen * 0.45, span * 0.42 - midBend, -bodyLen * 0.4 + wingDip * 0.35, span - wingDip)
  ctx.stroke()
}

/** Pale edge, so they stand out from dark rock and forest */
const HALO = 'rgba(255, 255, 255, 0.85)'
const birdColor = (b: AlpineBird) => (b.kind === 'eagle' ? '#4a2c1a' : '#1e293b')

function drawBird(ctx: CanvasRenderingContext2D, x: number, y: number, angleRad: number, b: AlpineBird, zoom: number) {
  const isEagle = b.kind === 'eagle'
  const scale = Math.max(0.75, Math.min(1.45, 0.75 + (zoom - MIN_BIRD_ZOOM) * 0.14))
  const span = (isEagle ? 13 : 7.5) * scale
  const flapAmt = Math.sin(b.flap) * (isEagle ? 0.9 : 1.0)
  const wingDip = flapAmt * span * (isEagle ? 0.62 : 0.72)
  const midBend = flapAmt * span * 0.18
  const bodyLen = span * 0.38
  const width = isEagle ? 3.2 : 2

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angleRad)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [color, extra] of [[HALO, 2.4], [birdColor(b), 0]] as const) {
    ctx.strokeStyle = color
    ctx.lineWidth = width + extra
    strokeBirdShape(ctx, span, bodyLen, wingDip, midBend)
    ctx.beginPath()
    ctx.moveTo(bodyLen * 0.2, 0)
    ctx.lineTo(-bodyLen * 0.9, 0)
    ctx.stroke()
  }
  ctx.restore()
}

function drawBird3d(ctx: CanvasRenderingContext2D, view: MapView, bird: AlpineBird, altitude: number) {
  const wings = new Path2D()
  for (const triangle of birdWings(bird, 1 / view.pixelsPerMetre)) {
    const points = triangle.map(([east, north, up]) =>
      view.project(bird.lon + east / (METRES_PER_DEG_LAT * bird.cosLat), bird.lat + north / METRES_PER_DEG_LAT, altitude + up))
    if (points.some((p) => !p)) continue
    points.forEach((p, i) => p && (i ? wings.lineTo(p.x, p.y) : wings.moveTo(p.x, p.y)))
    wings.closePath()
  }
  ctx.lineJoin = 'round'
  ctx.strokeStyle = HALO
  ctx.lineWidth = 3.4
  ctx.stroke(wings)
  ctx.fillStyle = ctx.strokeStyle = birdColor(bird)
  ctx.lineWidth = 1
  ctx.stroke(wings)
  ctx.fill(wings)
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

  canvas.add(({ ctx, view, width, height, spot }) => {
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
      if (tilted) drawBird3d(ctx, view, bird, now + hover)
      else drawBird(ctx, p.x, p.y, -bird.heading - bearing, bird, map.getZoom())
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
