// One transparent canvas over the map for what moves by itself (wildlife, guardian dogs, birds). Drawn on the map, each
// of their steps made MapLibre draw it all again, terrain and labels included, and a changed icon source keeps it
// drawing for 300 ms more (its symbols' fade): half a processor core with nobody touching the map. Here a step only
// clears and fills this canvas; the map draws when it moves. What a mountain hides stays hidden (mapView.ts).

import type * as maplibregl from 'maplibre-gl'
import { alive } from '../layers/common'
import { cameraOf, mapView, type MapView } from './mapView'

/** How often the ground under a thing, and whether a mountain hides it, is looked up again */
const LOOK_MS = 1000
/** Minimum gap between animator-driven overlay redraws so overlapping loops coalesce into one shared frame (~22 fps) */
const MIN_DRAW_MS = 45

export type Spot = { ground: number; hidden: boolean }
export type Painter = (paint: {
  ctx: CanvasRenderingContext2D
  view: MapView
  width: number
  height: number
  /** The ground's height at a thing and whether it's hidden `hover` metres over it, looked up a few times a second.
   *  `ground`: how high its ground is, when that isn't just the terrain there */
  spot: (thing: object, lon: number, lat: number, hover: number, ground?: () => number) => Spot
}) => boolean // whether it drew anything

export type MapCanvas = {
  /** Adds what draws; the first added is under the next */
  add: (painter: Painter) => void
  /** Draws them all: after a step of any. The map moving draws by itself */
  draw: () => void
}

const canvases = new WeakMap<maplibregl.Map, MapCanvas>()

export function mapCanvas(map: maplibregl.Map): MapCanvas {
  const made = canvases.get(map)
  if (made) return made

  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  // right over the map's own, under the markers (pins, the hike's ends)
  map.getCanvas().after(canvas)
  const ctx = canvas.getContext('2d')
  const painters: Painter[] = []
  let width = 0
  let height = 0
  let drawn = false // something is on the canvas
  let key = '' // the camera it was drawn for
  let spots = new WeakMap<object, Spot & { at: number }>()

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const box = map.getCanvas()
    width = box.clientWidth
    height = box.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawn = false
  }

  const paint = (view: MapView) => {
    if (!ctx) return
    if (drawn) ctx.clearRect(0, 0, width, height)
    drawn = false
    key = view.key
    const now = performance.now()
    const terrain = !!map.getTerrain()
    const groundAt = (lon: number, lat: number) => map.queryTerrainElevation([lon, lat])
    const spot = (thing: object, lon: number, lat: number, hover: number, ground?: () => number): Spot => {
      if (!terrain) return { ground: 0, hidden: false }
      const known = spots.get(thing)
      if (known && now - known.at < LOOK_MS) return known
      const height = ground ? ground() : (groundAt(lon, lat) ?? 0)
      const found = { ground: height, hidden: view.hidden(lon, lat, height + hover, groundAt), at: now }
      spots.set(thing, found)
      return found
    }
    for (const painter of painters) {
      ctx.save()
      if (painter({ ctx, view, width, height, spot })) drawn = true
      ctx.restore()
    }
  }

  let lastPaint = 0
  let drawTimer = 0
  let drawRaf = 0

  const paintNow = () => {
    if (!alive(map)) return
    lastPaint = performance.now()
    paint(mapView(cameraOf(map, width, height)))
  }
  const draw = () => {
    if (!alive(map) || drawRaf || drawTimer) return
    const wait = MIN_DRAW_MS - (performance.now() - lastPaint)
    if (wait > 0) {
      drawTimer = window.setTimeout(() => {
        drawTimer = 0
        if (!alive(map) || drawRaf) return
        drawRaf = requestAnimationFrame(() => {
          drawRaf = 0
          paintNow()
        })
      }, wait)
      return
    }
    drawRaf = requestAnimationFrame(() => {
      drawRaf = 0
      paintNow()
    })
  }
  const onRender = () => {
    if (!drawn || !alive(map)) return
    const view = mapView(cameraOf(map, width, height))
    if (view.key !== key) {
      lastPaint = performance.now()
      paint(view)
    }
  }

  resize()
  map.on('resize', () => {
    resize()
    paintNow()
  })
  map.on('render', onRender)
  map.on('terrain', () => {
    spots = new WeakMap()
    paintNow()
  })
  map.on('remove', () => {
    if (drawTimer) clearTimeout(drawTimer)
    if (drawRaf) cancelAnimationFrame(drawRaf)
    canvas.remove()
    canvases.delete(map)
  })

  const own: MapCanvas = { add: (painter) => void painters.push(painter), draw }
  canvases.set(map, own)
  return own
}
