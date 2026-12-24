// Soaring alpine birds (golden eagles & alpine choughs):
// - In 2D (flat map, no terrain): lightweight transparent 2D <canvas> overlay (zero MapLibre worker/WebGL repaints).
// - In 3D (terrain on or tilted): interleaved deck.gl VehicleMeshLayer so mountains naturally occlude birds behind
//   ridges and birds stay locked to real peak altitudes during drags/rotations.

import type * as maplibregl from 'maplibre-gl'
import { TERRAIN } from '../basemap/basemaps'
import { alive } from '../layers/common'
import { NO_POLYGON_OFFSET, setDeckLayers } from '../layers/deckShared'
import { loadAnimation, onAnimationChange } from '../storage/store'
import { isPhone } from '../ui/shared/platform'
import { MIN_BIRD_ZOOM, birdInBounds, createAlpineBirds, stepBirds, type AlpineBird } from './alpineBirds'
import { buildBirdMeshScene } from './birds3d'

const DESKTOP_FRAME_MS = 33
const PHONE_FRAME_MS = 66
const SLOT = 'birds'
const frameMs = () => (isPhone() ? PHONE_FRAME_MS : DESKTOP_FRAME_MS)
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const canFly = () => loadAnimation() && !reducedMotion()
const is3dView = (map: maplibregl.Map) => !!map.getTerrain() || map.getPitch() > 5

function strokeBirdShape(ctx: CanvasRenderingContext2D, span: number, bodyLen: number, wingDip: number, midBend: number) {
  ctx.beginPath()
  ctx.moveTo(-bodyLen * 0.4 + wingDip * 0.35, -span + wingDip)
  ctx.quadraticCurveTo(bodyLen * 0.45, -span * 0.42 + midBend, bodyLen * 0.55, 0)
  ctx.quadraticCurveTo(bodyLen * 0.45, span * 0.42 - midBend, -bodyLen * 0.4 + wingDip * 0.35, span - wingDip)
  ctx.stroke()
}

function drawBird(ctx: CanvasRenderingContext2D, x: number, y: number, angleRad: number, b: AlpineBird, zoom: number) {
  const isEagle = b.kind === 'eagle'
  const baseSpan = isEagle ? 7.2 : 4.5
  const scale = Math.max(0.75, Math.min(1.45, 0.75 + (zoom - MIN_BIRD_ZOOM) * 0.14))
  const span = baseSpan * scale
  const flapAmt = Math.sin(b.flap) * (isEagle ? 0.9 : 1.0)
  const wingDip = flapAmt * span * (isEagle ? 0.62 : 0.72)
  const midBend = flapAmt * span * 0.18
  const bodyLen = span * 0.38

  ctx.save()
  ctx.translate(x + 6, y + 10)
  ctx.rotate(angleRad)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)'
  ctx.lineWidth = isEagle ? 2.0 : 1.4
  ctx.lineCap = 'round'
  strokeBirdShape(ctx, span, bodyLen, wingDip, midBend)
  ctx.restore()

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angleRad)
  ctx.strokeStyle = isEagle ? '#4a2c1a' : '#1e293b'
  ctx.lineWidth = isEagle ? 2.2 : 1.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  strokeBirdShape(ctx, span, bodyLen, wingDip, midBend)
  ctx.lineWidth = isEagle ? 1.8 : 1.2
  ctx.beginPath()
  ctx.moveTo(bodyLen * 0.2, 0)
  ctx.lineTo(-bodyLen * 0.9, 0)
  ctx.stroke()
  ctx.restore()
}

export function addBirdsOverlay(map: maplibregl.Map): void {
  const container = map.getCanvasContainer()
  const canvas = document.createElement('canvas')
  canvas.style.position = 'absolute'
  canvas.style.inset = '0'
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  canvas.style.pointerEvents = 'none'
  canvas.style.zIndex = '1'
  container.appendChild(canvas)

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.remove()
    return
  }

  const birds = createAlpineBirds()
  const visible: AlpineBird[] = []
  let raf = 0
  let lastTs = 0
  let lastDraw = 0
  let moving = false
  let has3d = false
  let width = 0
  let height = 0

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = container.clientWidth || map.getCanvas().clientWidth || 800
    height = container.clientHeight || map.getCanvas().clientHeight || 600
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const clear2d = () => {
    if (width > 0 && height > 0) ctx.clearRect(0, 0, width, height)
  }

  const clear3d = () => {
    if (!has3d) return
    has3d = false
    if (alive(map)) setDeckLayers(map, SLOT, null)
  }

  const stop = () => {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    lastTs = 0
  }

  const altitudeFor = (bird: AlpineBird, terrainOn: boolean) => {
    const hover = (bird.kind === 'eagle' ? 180 : 110) * TERRAIN.exaggeration
    if (!terrainOn) return hover
    // Query live terrain under both the bird and its peak center (avoids stale low-zoom DEM cache burying birds)
    const underBird = map.queryTerrainElevation([bird.lon, bird.lat]) ?? 0
    const underPeak = map.queryTerrainElevation([bird.centerLon, bird.centerLat]) ?? 0
    return Math.max(underBird, underPeak) + hover
  }

  const render = () => {
    if (!canFly() || !alive(map)) {
      clear2d()
      clear3d()
      return
    }
    const zoom = map.getZoom()
    if (zoom < MIN_BIRD_ZOOM) {
      clear2d()
      clear3d()
      return
    }
    const b = map.getBounds()
    const padLon = (b.getEast() - b.getWest()) * 0.12
    const padLat = (b.getNorth() - b.getSouth()) * 0.12
    const bounds: [number, number, number, number] = [b.getWest() - padLon, b.getSouth() - padLat, b.getEast() + padLon, b.getNorth() + padLat]

    visible.length = 0
    for (let i = 0; i < birds.length; i++) {
      if (birdInBounds(birds[i], bounds)) visible.push(birds[i])
    }

    if (is3dView(map)) {
      clear2d()
      if (!visible.length) {
        clear3d()
        return
      }
      const center = map.getCenter()
      const origin: [number, number] = [center.lng, center.lat]
      const terrainOn = !!map.getTerrain()
      const scene = buildBirdMeshScene(visible, origin, zoom, (bird) => altitudeFor(bird, terrainOn))
      has3d = true
      setDeckLayers(map, SLOT, ({ VehicleMeshLayer, COORDINATE_SYSTEM }) => [
        new VehicleMeshLayer({
          id: 'alpine-birds-3d',
          scene,
          coordinateSystem: COORDINATE_SYSTEM.LNGLAT_OFFSETS,
          coordinateOrigin: [origin[0], origin[1], 0],
          getPolygonOffset: NO_POLYGON_OFFSET,
          parameters: { depthWriteEnabled: true, cullMode: 'none' },
        }),
      ])
      return
    }

    clear3d()
    clear2d()
    const mapBearingRad = (map.getBearing() * Math.PI) / 180
    for (let i = 0; i < visible.length; i++) {
      const bird = visible[i]
      const p = map.project([bird.lon, bird.lat])
      if (p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) continue
      const canvasAngle = -bird.heading - mapBearingRad
      drawBird(ctx, p.x, p.y, canvasAngle, bird, zoom)
    }
  }

  const tick = (now: number) => {
    raf = 0
    if (!alive(map) || !canFly() || document.hidden || moving) return
    const dt = lastTs ? (now - lastTs) / 1000 : 0.033
    lastTs = now
    stepBirds(birds, dt)
    if (now - lastDraw >= frameMs()) {
      lastDraw = now
      render()
    }
    if (map.getZoom() >= MIN_BIRD_ZOOM) {
      raf = requestAnimationFrame(tick)
    } else {
      clear2d()
      clear3d()
    }
  }

  const sync = () => {
    if (!canFly() || document.hidden || moving || map.getZoom() < MIN_BIRD_ZOOM) {
      stop()
      clear2d()
      clear3d()
      return
    }
    render()
    if (!raf) {
      lastTs = performance.now()
      lastDraw = lastTs
      raf = requestAnimationFrame(tick)
    }
  }

  const onVisibility = () => {
    if (document.hidden) stop()
    else sync()
  }
  const offAnimation = onAnimationChange(sync)
  const onResize = () => {
    resize()
    render()
  }

  resize()
  document.addEventListener('visibilitychange', onVisibility)
  map.on('resize', onResize)
  map.on('render', () => {
    // In 3D, WebGL already re-projects the birds using the exact camera matrix — only re-project 2D canvas on drag
    if (!canFly() || map.getZoom() < MIN_BIRD_ZOOM || moving || is3dView(map)) return
    if (map.isMoving() || map.isZooming() || map.isRotating()) render()
  })
  map.on('movestart', (e) => {
    if (!e.originalEvent || !isPhone()) return
    moving = true
    stop()
    clear2d()
    clear3d()
  })
  map.on('moveend', () => {
    moving = false
    sync()
  })
  map.on('remove', () => {
    stop()
    clear3d()
    document.removeEventListener('visibilitychange', onVisibility)
    offAnimation()
    canvas.remove()
  })

  sync()
}
