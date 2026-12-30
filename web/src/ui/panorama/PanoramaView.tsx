// The panorama's view from a point, at eye level (in the Panorama's panel, and in a viewpoint's: panels/PlacePanel.tsx), drawn by a second MapLibre map of its own: the same
// engine and terrain (at its true height) as the main map, the aerial photos alone (mirror.ts), the sky in the main
// map's light. Drag (or the arrow keys)
// to look round, the wheel to look nearer; the peaks seen from there are named (ui/lookat/: the worker and
// the labels).

import { addCredits } from '../map/mapCredits'
import * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { lightAt } from '../../layers/sunLight'
import { pitchFor, type LngLat } from '../lookat/geo'
import { PeakLabels } from '../lookat/PeakLabels'
import { look } from '../lookat/seeing'
import { EYE_ABOVE, type Eye, type Seen } from '../lookat/visibility'
import { SpotMarkers, type Spot } from './SpotMarkers'
import { TurnButtons } from './TurnButtons'
import { trackUntilLoaded } from '../map/mapLoading'
import { mirror, panoramaStyle } from './mirror'
import { ACROSS, dragged, KEY_TURN, PITCH, standsOut, turned, verticalFov, wheelSteps, zoomed, type View } from './view'

type Props = {
  main: maplibregl.Map // the main map, whose layers the panorama shows
  at: LngLat
  startBearing: number
  facing?: number // the best view, when known (a viewpoint's): it opens that way, instead of to the peak that stands out most
  sunAltitude: number | null // the main map's light (null: plain daylight)
  onFace: (bearing: number, across: number) => void
  spots?: Spot[] // other viewpoints, marked where they're in sight (kept from render to render: useMemo)
  onSpot?: (spot: Spot) => void // a click on one
}

const NO_SPOTS: Spot[] = []

/** The panorama's sky in the main map's light */
function skyFor(sunAltitude: number | null): maplibregl.SkySpecification {
  const { sky, horizon } = lightAt(sunAltitude ?? 90)
  return { 'sky-color': sky, 'horizon-color': horizon, 'fog-color': horizon, 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': 0 }
}

export function PanoramaView({ main, at, startBearing, facing, sunAltitude, onFace, spots = NO_SPOTS, onSpot }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  // the worker's answers, with the point they're for (an older point's are dropped)
  const [answer, setAnswer] = useState<{ at: LngLat; eye?: Eye; seen?: Seen[]; spots?: { spot: Spot; seen: Seen }[]; failed?: boolean } | null>(null)
  const view = useRef<View>({ bearing: facing ?? startBearing, pitch: PITCH.start, across: ACROSS.start })
  const touched = useRef(false) // turned, by hand or to the first point's peak: the view keeps its way from then on, until another viewpoint
  const placeRef = useRef<(() => void) | null>(null)
  const latest = useRef({ onFace, sunAltitude, at, main, facing })
  useEffect(() => {
    latest.current = { onFace, sunAltitude, at, main, facing }
  })

  // The map, made once; the panorama's camera is ours alone (no gestures of the map's own)
  useEffect(() => {
    const container = box.current
    if (!container) return
    const { main } = latest.current
    const sky = () => skyFor(latest.current.sunAltitude)
    const m = new maplibregl.Map({
      container,
      style: panoramaStyle(main, sky()),
      center: latest.current.at,
      zoom: 13,
      interactive: false,
      attributionControl: false, // addCredits
      maxPitch: PITCH.max,
      centerClampedToGround: false, // the centre is in the air along the line of sight: kept on the ground, it pulls the camera under the hills
    })
    addCredits(m, 'top-left', '© OpenStreetMap contributors') // the peaks' names; at the top, as a phone's card can lie over its foot
    trackUntilLoaded(m, 'Panorama') // its aerial photos and terrain, until the first view is in
    const mirroring = mirror(main, m, sky)
    if (import.meta.env.DEV) Object.assign(window, { __walterPanorama: m }) // for the AI test runner, as __walterMap
    m.on('load', () => setMap(m))
    return () => {
      mirroring.stop()
      setMap(null)
      m.remove()
    }
  }, []) // made once: a new point moves its camera (below)

  useEffect(() => {
    if (map) map.setSky(skyFor(sunAltitude))
  }, [map, sunAltitude])

  // Another viewpoint opens on its own best view, as the first did: the last one's way, tilt and zoom may look into a slope
  // there. A point without a best view (the Panorama's, moved) keeps them.
  useEffect(() => {
    const { facing } = latest.current
    if (facing === undefined) return
    touched.current = false
    view.current = { bearing: facing, pitch: PITCH.start, across: ACROSS.start }
  }, [at])

  // The eye and the peaks seen from it, whenever the point changes
  useEffect(() => {
    const looking = look(at, spots.map((s) => s.at))
    looking.eye.then((eye) => setAnswer({ at, eye }), () => setAnswer({ at, failed: true }))
    looking.seen.then((seen) => setAnswer((a) => ({ ...(a?.at === at ? a : { at }), seen })), (e) => console.warn(e))
    looking.spots.then((found) => setAnswer((a) => ({ ...(a?.at === at ? a : { at }), spots: found.map((seen) => ({ spot: spots[seen.index], seen })) })), () => {})
    return looking.stop
  }, [at, spots])
  const current = answer?.at === at ? answer : null
  const eye = current?.eye ?? null
  const seen = current?.seen ?? null

  // When it opens, facing the peak that stands out most, once the peaks are known (highest in the view, a degree more
  // for every 20 km away: the far view over the near hump), unless turned by hand meanwhile (the way the main map
  // faced is as likely to look into the slope just ahead). With a best view known, it opens that way and only tilts, to the
  // peak that stands out most in it. The Panorama's point moved (a click, a drag), it keeps facing the same way.
  useEffect(() => {
    if (!seen || touched.current) return
    touched.current = true // once a viewpoint, or the first point's peaks only, even when none is seen
    const { facing } = latest.current
    const best = standsOut(seen, facing)
    if (!best) return
    view.current = { ...view.current, bearing: facing ?? best.bearing, pitch: Math.min(PITCH.max, Math.max(PITCH.min, pitchFor(best.angle) - 2)) }
    placeRef.current?.()
  }, [seen])

  // The camera at the eye, turned by drag, wheel and arrow keys
  useEffect(() => {
    if (!map || !eye) return
    const here: LngLat = [eye.lon, eye.lat]
    const canvas = map.getCanvasContainer()
    // the map's own box: the canvas's container is 0 px high (its canvas is absolute), and a drag would spin the view
    const frame = map.getContainer()
    const size = () => ({ w: frame.clientWidth, h: frame.clientHeight })
    // 2 m above the ground as the map draws it, if that's higher than the worker's (finer tiles can put the ground
    // a few metres higher, and the eye would look out from inside the hill)
    const eyeAlt = () => Math.max(eye.height, (map.queryTerrainElevation(here) ?? -Infinity) + EYE_ABOVE)
    let alt = NaN
    const place = () => {
      const { w, h } = size()
      const v = view.current
      map.setVerticalFieldOfView(verticalFov(v.across, w, h))
      alt = eyeAlt()
      map.jumpTo(map.calculateCameraOptionsFromCameraLngLatAltRotation(here, alt, v.bearing, v.pitch, 0))
      latest.current.onFace(v.bearing, v.across)
    }
    const set = (v: View) => {
      touched.current = true
      view.current = v
      place()
    }
    place()
    // as finer terrain comes in, the ground may rise under the eye
    placeRef.current = place
    const onIdle = () => Math.abs(eyeAlt() - alt) > 0.5 && place()
    map.on('idle', onIdle)
    const resize = new ResizeObserver(() => {
      map.resize()
      place()
    })
    resize.observe(frame)

    let last: { x: number; y: number; id: number } | null = null
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || last) return
      last = { x: e.clientX, y: e.clientY, id: e.pointerId }
      canvas.setPointerCapture(e.pointerId)
      canvas.classList.add('lookat-turning')
    }
    const onMove = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id) return
      const { w, h } = size()
      set(dragged(view.current, e.clientX - last.x, e.clientY - last.y, w, h))
      last = { ...last, x: e.clientX, y: e.clientY }
    }
    const onUp = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id) return
      last = null
      canvas.classList.remove('lookat-turning')
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      set(zoomed(view.current, wheelSteps(e.deltaY, e.deltaMode === 1)))
    }
    const onKey = (e: KeyboardEvent) => {
      const turn = ({ ArrowLeft: [-KEY_TURN, 0], ArrowRight: [KEY_TURN, 0], ArrowUp: [0, KEY_TURN], ArrowDown: [0, -KEY_TURN] } as Record<string, number[]>)[e.key]
      if (turn) {
        e.preventDefault()
        set(turned(view.current, turn[0], turn[1]))
      } else if (e.key === '+' || e.key === '=' || e.key === '-') {
        e.preventDefault()
        set(zoomed(view.current, e.key === '-' ? -2 : 2))
      }
    }
    const turnBy = (e: Event) => {
      const [round, up] = (e as CustomEvent<[number, number]>).detail
      set(turned(view.current, round, up))
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    const root = box.current?.parentElement
    root?.addEventListener('wheel', onWheel, { passive: false }) // over a viewpoint's marker too
    root?.addEventListener('keydown', onKey)
    root?.addEventListener('panorama-turn', turnBy)
    return () => {
      placeRef.current = null
      map.off('idle', onIdle)
      resize.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      root?.removeEventListener('wheel', onWheel)
      root?.removeEventListener('keydown', onKey)
      root?.removeEventListener('panorama-turn', turnBy)
      canvas.classList.remove('lookat-turning')
    }
  }, [map, eye])

  const turn = (by: number) => box.current?.parentElement?.dispatchEvent(new CustomEvent('panorama-turn', { detail: [by, 0] }))
  return (
    <div className="panorama-view" tabIndex={0} aria-label="The view: drag or use the arrow keys to look round, the wheel or + and − to look nearer">
      <div className="panorama-map lookat-view" ref={box} />
      {map && seen && <PeakLabels map={map} seen={seen} />}
      {map && current?.spots && onSpot && <SpotMarkers map={map} spots={current.spots} onSpot={onSpot} />}
      {current?.failed && <p className="panorama-note err">The ground here could not be loaded.</p>}
      <TurnButtons labels={['Turn left', 'Turn right']} onTurn={(by) => turn(45 * by)} />
    </div>
  )
}
