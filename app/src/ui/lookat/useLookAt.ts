// Look at: pick where you'd stand (from) and what you look at (to) on the map, then the view from there
// (spec R3–R9). The steps: from → to → view ⇄ move, and off at any point (Cancel, Back, Escape).
//
// This hook owns the map while in use: its clicks, the two markers and, in the view, the camera: at eye level
// on the flat map (the globe can't, see the spec), turned by our own drag and the arrow keys, the map's own
// gestures off. Leaving puts back everything it changed, in one place (the session's cleanup): the camera, the
// field of view, the highest pitch, the gestures and the terrain's exaggeration. The 3D terrain itself is the
// app's: App draws it while `terrain` says so, without changing the layers chosen (nothing is kept, R15).

import * as maplibregl from 'maplibre-gl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { TERRAIN } from '../../basemap/basemaps'
import { bearing as bearingTo, compass, distance, elevationAngle, MAX_PITCH, pitchFor, type LngLat } from './geo'
import { look } from './seeing'
import { track } from '../shared/activity'
import { heightsFrom, loadTiles, tilePosition, type Heights, type TileKey } from './terrain'
import { EYE_ABOVE, type Eye, type Seen } from './visibility'

export type LookAtStep = 'from' | 'to' | 'view' | 'move'

/** From and to are at least this far apart (R4) */
export const MIN_APART = 200
const HINT_MS = 2500
/** The view's field of view across, on a landscape screen (R5) */
const FOV_ACROSS = 60
const FLY_MS = 1500
/** Lowest pitch when turning by hand: looking down at 60° below level is plenty */
const MIN_VIEW_PITCH = 30
const KEY_TURN = 3 // degrees an arrow key turns
const GESTURES = ['dragPan', 'dragRotate', 'scrollZoom', 'touchZoomRotate', 'touchPitch', 'doubleClickZoom', 'keyboard', 'boxZoom'] as const

export type LookAt = {
  active: boolean
  step: LookAtStep | null
  from: LngLat | null
  to: LngLat | null
  eye: Eye | null // where the view stands, once known
  seen: Seen[] | null // the peaks seen from there, once worked out
  hint: string | null // a passing word, e.g. a second click too close
  target: string | null // the distance and direction of what you look at, e.g. "28 km E"
  terrain: boolean // the map should draw the 3D terrain (the view and moving it)
  start: () => void
  stop: () => void
  move: () => void
  look: () => void
}

const PERSON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6" r="2.6" fill="#fff"/><path d="M12 10v6m0 0-3 5m3-5 3 5M8 12.5l4-2 4 2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const TARGET =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="12" cy="12" r="2.6" fill="#fff"/></svg>'

// The ground's height under the target, from the same tiles (z12, ~26 m), kept for the page's life
const groundTiles = new Map<TileKey, Heights>()
async function groundAt([lon, lat]: LngLat): Promise<number> {
  await track('Terrain', loadTiles([tilePosition(lon, lat, 12).key], groundTiles))
  return heightsFrom(groundTiles)(lon, lat, 12) ?? 0
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Where the camera is, and its height in metres: MapLibre 6 has no getter for them (5 had them on its internal
 * transform). The camera looks at the centre (at the ground's height there) from its distance, which the field of
 * view sets: half the map's height over the tangent of half the angle, in pixels. On the flat (Mercator) map only.
 */
function cameraPosition(map: maplibregl.Map): { at: maplibregl.LngLat; alt: number } {
  const center = map.getCenter()
  const ground = map.getCenterElevation()
  const pitch = (map.getPitch() * Math.PI) / 180
  const bearing = (map.getBearing() * Math.PI) / 180
  const fov = (map.getVerticalFieldOfView() * Math.PI) / 180
  const c = maplibregl.MercatorCoordinate.fromLngLat(center, ground)
  const perMetre = c.meterInMercatorCoordinateUnits() // in the world's units (0 to 1)
  const pixelsPerMetre = 512 * 2 ** map.getZoom() * perMetre
  const distance = map.getCanvas().clientHeight / 2 / Math.tan(fov / 2) / pixelsPerMetre // metres
  const back = Math.sin(pitch) * distance * perMetre // behind the centre, against the bearing (y grows south)
  const at = new maplibregl.MercatorCoordinate(c.x - Math.sin(bearing) * back, c.y + Math.cos(bearing) * back).toLngLat()
  return { at, alt: ground + Math.cos(pitch) * distance }
}

/** The map's camera and settings the view changes, to put back */
type Saved = {
  camera: { center: maplibregl.LngLat; zoom: number; bearing: number; pitch: number }
  maxPitch: number
  fov: number
  clamped: boolean // the centre kept on the ground
  gestures: Record<(typeof GESTURES)[number], boolean>
}

/**
 * One of the two markers while there's a point; when `draggable`, it can be dragged (our own drag, from pointer
 * events as the waypoints in MapView: the same for a mouse and a finger, and the map doesn't pan under it), and
 * lands only at least MIN_APART from the other point
 */
function useMarker(
  map: maplibregl.Map | null,
  kind: 'from' | 'to',
  point: LngLat | null,
  other: LngLat | null,
  draggable: boolean,
  set: (p: LngLat) => void,
  say: (text: string) => void,
) {
  const latest = useRef({ set, say, other })
  useEffect(() => {
    latest.current = { set, say, other }
  })
  useEffect(() => {
    if (!map || !point) return
    const el = document.createElement('div')
    el.className = `lookat-marker ${kind}${draggable ? ' draggable' : ''}`
    el.innerHTML = kind === 'from' ? PERSON : TARGET
    el.title = kind === 'from' ? 'Where you stand' : 'What you look at'
    const marker = new maplibregl.Marker({ element: el }).setLngLat(point).addTo(map)
    if (!draggable) return () => void marker.remove()
    el.style.touchAction = 'none'
    let dragging = false
    for (const type of ['mousedown', 'touchstart'] as const) el.addEventListener(type, (e) => e.stopPropagation()) // the map's own handlers
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.stopPropagation()
      el.setPointerCapture(e.pointerId)
      dragging = true
    })
    el.addEventListener('pointermove', (e) => {
      if (!dragging) return
      const box = map.getCanvasContainer().getBoundingClientRect()
      marker.setLngLat(map.unproject([e.clientX - box.left, e.clientY - box.top]))
    })
    const end = (cancelled: boolean) => {
      if (!dragging) return
      dragging = false
      const { lng, lat } = marker.getLngLat()
      const next: LngLat = [lng, lat]
      const { set, say, other } = latest.current
      if (!cancelled && other && distance(other, next) < MIN_APART) say(`At least ${MIN_APART} m apart`)
      if (cancelled || (other && distance(other, next) < MIN_APART)) return void marker.setLngLat(point)
      set(next)
    }
    el.addEventListener('pointerup', () => end(false))
    el.addEventListener('pointercancel', () => end(true))
    el.addEventListener('click', (e) => e.stopPropagation()) // not a map click
    return () => void marker.remove()
  }, [map, kind, point, draggable])
}

export function useLookAt(map: maplibregl.Map | null): LookAt {
  const [step, setStep] = useState<LookAtStep | null>(null)
  const [from, setFrom] = useState<LngLat | null>(null)
  const [to, setTo] = useState<LngLat | null>(null)
  // the worker's answers, with the standing point they're for (an older point's are dropped)
  const [answer, setAnswer] = useState<{ from: LngLat; eye?: Eye; seen?: Seen[] } | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const hintTimer = useRef(0)
  const saved = useRef<Saved | null>(null)
  const active = step !== null
  const inView = step === 'view' || step === 'move'

  const say = useCallback((text: string) => {
    setHint(text)
    clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => setHint(null), HINT_MS)
  }, [])

  const stop = useCallback(() => {
    setStep(null)
    setFrom(null)
    setTo(null)
    setHint(null)
  }, [])
  const start = useCallback(() => {
    stop()
    setStep('from')
  }, [stop])
  const move = useCallback(() => setStep((s) => (s === 'view' ? 'move' : s)), [])
  const lookAgain = useCallback(() => setStep((s) => (s === 'move' ? 'view' : s)), [])

  // Picking: a click puts the from marker, the next the to marker (at least MIN_APART away), and the view opens
  useEffect(() => {
    if (!map || (step !== 'from' && step !== 'to')) return
    const container = map.getContainer()
    container.classList.add('lookat-picking')
    const onClick = (e: maplibregl.MapMouseEvent) => {
      const point: LngLat = [e.lngLat.lng, e.lngLat.lat]
      if (step === 'from') {
        setFrom(point)
        setStep('to')
      } else if (from && distance(from, point) < MIN_APART) {
        say(`A little further: at least ${MIN_APART} m from where you stand`)
      } else {
        setHint(null)
        setTo(point)
        setStep('view')
      }
    }
    map.on('click', onClick)
    return () => {
      map.off('click', onClick)
      container.classList.remove('lookat-picking')
    }
  }, [map, step, from, say])

  useMarker(map, 'from', from, to, step === 'move', setFrom, say)
  useMarker(map, 'to', to, from, step === 'move', setTo, say)

  // The eye and the peaks seen from it, from the worker, whenever the standing point changes
  useEffect(() => {
    if (!from || !inView) return
    const looking = look(from)
    looking.eye.then((eye) => setAnswer({ from, eye }), () => {})
    looking.seen.then((seen) => setAnswer((a) => ({ ...(a?.from === from ? a : { from }), seen })), (e) => console.warn(e))
    return looking.stop
  }, [from, inView])
  const current = inView && answer?.from === from ? answer : null
  const eye = current?.eye ?? null
  const seen = current?.seen ?? null

  // The session: the map as it was when the view first opened, put back when Look at ends
  useEffect(() => {
    if (!map || !active) return
    return () => {
      const s = saved.current
      saved.current = null
      if (!s) return
      map.stop()
      map.jumpTo({ ...s.camera, roll: 0 })
      map.setMaxPitch(s.maxPitch)
      map.setVerticalFieldOfView(s.fov)
      map.setCenterClampedToGround(s.clamped)
      for (const g of GESTURES) if (s.gestures[g]) map[g].enable()
      if (map.getTerrain()) map.setTerrain({ source: 'terrain', exaggeration: TERRAIN.exaggeration })
    }
  }, [map, active])

  // In the view and moving: the map as it was kept once, and the terrain at its true height (App draws it in 3D
  // meanwhile; its own effect, which runs first, set the usual exaggeration)
  useEffect(() => {
    if (!map || !inView) return
    if (!saved.current) {
      saved.current = {
        camera: { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() },
        maxPitch: map.getMaxPitch(),
        fov: map.getVerticalFieldOfView(),
        clamped: map.getCenterClampedToGround(),
        gestures: Object.fromEntries(GESTURES.map((g) => [g, map[g].isEnabled()])) as Saved['gestures'],
      }
    }
    map.setTerrain({ source: 'terrain', exaggeration: 1 })
  }, [map, inView])

  // The view: the camera at the eye facing the target, turned by drag and arrow keys (R5, R8)
  useEffect(() => {
    if (!map || step !== 'view' || !eye || !to) return
    let cancelled = false
    const here: LngLat = [eye.lon, eye.lat]
    const canvas = map.getCanvasContainer()
    for (const g of GESTURES) map[g].disable()
    // a running animation (e.g. the map tilting as 3D comes on) would put back the old highest pitch and field of
    // view when its frame lands: MapLibre animates a copy of the camera and copies all of it back
    map.stop()
    map.setMaxPitch(MAX_PITCH)
    // the view's centre is in the air along the line of sight: kept on the ground, it would pull the camera down
    // with it, under the mountains
    map.setCenterClampedToGround(false)
    const { clientWidth: w, clientHeight: h } = map.getContainer()
    // 60° across on a landscape screen; in portrait the usual height (a narrower view, like a phone's camera)
    if (w >= h) map.setVerticalFieldOfView((2 * Math.atan((Math.tan(((FOV_ACROSS / 2) * Math.PI) / 180) * h) / w) * 180) / Math.PI)
    else if (saved.current) map.setVerticalFieldOfView(saved.current.fov)

    let bearing = bearingTo(here, to)
    let pitch = MAX_PITCH
    // The camera at a point and height, turned: always with roll 0 (without it the options carry roll undefined,
    // which breaks the map for good: the spike); jumpTo keeps the centre's height, which easeTo drops
    const cameraAt = (at: LngLat, alt: number, b: number, p: number) =>
      map.jumpTo(map.calculateCameraOptionsFromCameraLngLatAltRotation(at, alt, b, p, 0))
    // The eye 2 m above the ground as the map draws it, if that's higher than the tiles' (the map's finer tiles
    // can put the ground a few metres higher, and the camera would look out from inside the hill)
    const eyeAlt = () => Math.max(eye.height, (map.queryTerrainElevation(here) ?? -Infinity) + EYE_ABOVE)
    const place = () => cameraAt(here, eyeAlt(), bearing, pitch)
    // as finer terrain comes in, the ground may rise under the eye
    const onIdle = () => {
      if (!frame && Math.abs(cameraPosition(map).alt - eyeAlt()) > 0.5) place()
    }
    map.on('idle', onIdle)
    // Flying in: our own frames from where the camera is, moving the camera itself (an easeTo would move the
    // centre, and take the camera through the mountains)
    let frame = 0
    const land = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const fly = () => {
      const start = { ...cameraPosition(map), b: map.getBearing(), p: map.getPitch() }
      const turn = ((bearing - start.b + 540) % 360) - 180 // the short way round
      const t0 = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / FLY_MS)
        const k = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2 // ease in and out
        const at: LngLat = [start.at.lng + (here[0] - start.at.lng) * k, start.at.lat + (here[1] - start.at.lat) * k]
        cameraAt(at, start.alt + (eyeAlt() - start.alt) * k, start.b + turn * k, start.p + (pitch - start.p) * k)
        frame = t < 1 ? requestAnimationFrame(step) : 0
      }
      frame = requestAnimationFrame(step)
    }
    groundAt(to).then((ground) => {
      if (cancelled) return
      pitch = pitchFor(elevationAngle(eye.height, ground, distance(here, to)))
      if (reducedMotion()) place()
      else fly()
    })

    // Turning by hand: dragging moves the scene under the finger, so the view turns the other way
    const degreesPerPixel = () => map.getVerticalFieldOfView() / map.getContainer().clientHeight
    let last: { x: number; y: number; id: number } | null = null
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || last) return
      land()
      last = { x: e.clientX, y: e.clientY, id: e.pointerId }
      canvas.setPointerCapture(e.pointerId)
      canvas.classList.add('lookat-turning')
    }
    const onMove = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id) return
      const k = degreesPerPixel()
      bearing = (bearing - (e.clientX - last.x) * k + 360) % 360
      pitch = Math.max(MIN_VIEW_PITCH, Math.min(MAX_PITCH, pitch + (e.clientY - last.y) * k))
      last = { ...last, x: e.clientX, y: e.clientY }
      place()
    }
    const onUp = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id) return
      last = null
      canvas.classList.remove('lookat-turning')
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return
      const turn = ({ ArrowLeft: [-KEY_TURN, 0], ArrowRight: [KEY_TURN, 0], ArrowUp: [0, KEY_TURN], ArrowDown: [0, -KEY_TURN] } as Record<string, number[]>)[e.key]
      if (!turn) return
      e.preventDefault()
      land()
      bearing = (bearing + turn[0] + 360) % 360
      pitch = Math.max(MIN_VIEW_PITCH, Math.min(MAX_PITCH, pitch + turn[1]))
      place()
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    window.addEventListener('keydown', onKey)
    canvas.classList.add('lookat-view')
    return () => {
      cancelled = true
      land()
      map.off('idle', onIdle)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      window.removeEventListener('keydown', onKey)
      canvas.classList.remove('lookat-view', 'lookat-turning')
      if (saved.current) for (const g of GESTURES) if (saved.current.gestures[g]) map[g].enable()
    }
  }, [map, step, eye, to])

  // Moving: the map from above, framing both points, to drag them (R9); only on entering, not as they're dragged
  const points = useRef({ from, to })
  useEffect(() => {
    points.current = { from, to }
  })
  useEffect(() => {
    const { from, to } = points.current
    if (!map || step !== 'move' || !from || !to) return
    map.stop()
    if (saved.current) map.setVerticalFieldOfView(saved.current.fov)
    map.setCenterClampedToGround(true)
    map.fitBounds(new maplibregl.LngLatBounds(from, from).extend(to), { padding: { top: 110, bottom: 140, left: 100, right: 140 }, bearing: 0, pitch: 0, maxZoom: 15, duration: reducedMotion() ? 0 : 1000 })
  }, [map, step])

  // Escape leaves, at any step (not while typing somewhere)
  useEffect(() => {
    if (!step) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return
      stop()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, stop])

  useEffect(() => () => clearTimeout(hintTimer.current), [])

  const target = from && to ? `${Math.round(distance(from, to) / 1000) || '<1'} km ${compass(bearingTo(from, to))}` : null
  return { active, step, from, to, eye, seen, hint, target, terrain: inView, start, stop, move, look: lookAgain }
}
