// The panorama's panel: the view from a point, at eye level, drawn by a second MapLibre map of its own: the same
// engine, terrain (at its true height) and layers as the main map (mirror.ts), or a base map of its own and without
// the layers (the panel's choice, kept in this browser), the sky in the main map's light. Drag (or the arrow keys)
// to look round, the wheel to look nearer; the peaks seen from there are named, as in Look at (the same worker and
// labels).

import * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { BASE_MAPS } from '../../basemap/basemaps'
import { loadPanoramaLayers, savePanoramaLayers, type PanoramaLayers } from '../../storage/store'
import { lightAt } from '../../layers/sunLight'
import { pitchFor, type LngLat } from '../lookat/geo'
import { PeakLabels } from '../lookat/PeakLabels'
import { look } from '../lookat/seeing'
import { EYE_ABOVE, type Eye, type Seen } from '../lookat/visibility'
import { mirror, panoramaStyle } from './mirror'
import { ACROSS, dragged, PITCH, turned, verticalFov, zoomed, type View } from './view'

type Props = {
  main: maplibregl.Map // the main map, whose layers the panorama shows
  at: LngLat
  startBearing: number
  sunAltitude: number | null // the main map's light (null: plain daylight)
  onFace: (bearing: number, across: number) => void
  onClose: () => void
}

const KEY_TURN = 5 // degrees an arrow key turns

/** The panorama's sky in the main map's light */
function skyFor(sunAltitude: number | null): maplibregl.SkySpecification {
  const { sky, horizon } = lightAt(sunAltitude ?? 90)
  return { 'sky-color': sky, 'horizon-color': horizon, 'fog-color': horizon, 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': 0 }
}

/** Layers: three sheets stacked */
const LayersGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="m12 3 9 5-9 5-9-5 9-5z" />
    <path d="m3 12.5 9 5 9-5" />
    <path d="m3 17 9 5 9-5" />
  </svg>
)

export function PanoramaPanel({ main, at, startBearing, sunAltitude, onFace, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  // the worker's answers, with the point they're for (an older point's are dropped)
  const [answer, setAnswer] = useState<{ at: LngLat; eye?: Eye; seen?: Seen[]; failed?: boolean } | null>(null)
  const view = useRef<View>({ bearing: startBearing, pitch: PITCH.start, across: ACROSS.start })
  const touched = useRef(false) // turned, by hand or to the first point's peak: the view keeps its way from then on
  const placeRef = useRef<(() => void) | null>(null)
  const [choice, setChoice] = useState<PanoramaLayers>(loadPanoramaLayers)
  const mirrored = useRef<ReturnType<typeof mirror> | null>(null)
  const latest = useRef({ onFace, sunAltitude, at, main, choice })
  useEffect(() => {
    latest.current = { onFace, sunAltitude, at, main, choice }
  })

  // The map, made once; the panorama's camera is ours alone (no gestures of the map's own)
  useEffect(() => {
    const container = box.current
    if (!container) return
    const { main } = latest.current
    const sky = () => skyFor(latest.current.sunAltitude)
    const m = new maplibregl.Map({
      container,
      style: panoramaStyle(main, sky(), latest.current.choice),
      center: latest.current.at,
      zoom: 13,
      interactive: false,
      attributionControl: false,
      maxPitch: PITCH.max,
      centerClampedToGround: false, // the centre is in the air along the line of sight: kept on the ground, it pulls the camera under the hills
    })
    const mirroring = mirror(main, m, sky, () => latest.current.choice)
    mirrored.current = mirroring
    if (import.meta.env.DEV) Object.assign(window, { __walterPanorama: m }) // for the AI test runner, as __walterMap
    m.on('load', () => setMap(m))
    return () => {
      mirroring.stop()
      mirrored.current = null
      setMap(null)
      m.remove()
    }
  }, []) // made once: a new point moves its camera (below)

  useEffect(() => {
    if (map) map.setSky(skyFor(sunAltitude))
  }, [map, sunAltitude])

  // A new choice of what it shows: drawn at once, and kept for next time
  const choose = (next: PanoramaLayers) => {
    setChoice(next)
    savePanoramaLayers(next)
    latest.current.choice = next
    mirrored.current?.sync()
  }

  // The eye and the peaks seen from it, whenever the point changes
  useEffect(() => {
    const looking = look(at)
    looking.eye.then((eye) => setAnswer({ at, eye }), () => setAnswer({ at, failed: true }))
    looking.seen.then((seen) => setAnswer((a) => ({ ...(a?.at === at ? a : { at }), seen })), (e) => console.warn(e))
    return looking.stop
  }, [at])
  const current = answer?.at === at ? answer : null
  const eye = current?.eye ?? null
  const seen = current?.seen ?? null

  // When it opens, facing the peak that stands out most, once the peaks are known (highest in the view, a degree more
  // for every 20 km away: the far view over the near hump), unless turned by hand meanwhile (the way the main map
  // faced is as likely to look into the slope just ahead). Moved (a click, a drag), it keeps facing the same way.
  useEffect(() => {
    if (!seen || touched.current) return
    touched.current = true // the first point's peaks only, even when none is seen
    let best: Seen | null = null
    for (const s of seen) if (!best || s.angle + s.distance / 2e4 > best.angle + best.distance / 2e4) best = s
    if (!best) return
    view.current = { ...view.current, bearing: best.bearing, pitch: Math.min(PITCH.max, Math.max(PITCH.min, pitchFor(best.angle) - 2)) }
    placeRef.current?.()
  }, [seen])

  // The camera at the eye, turned by drag, wheel and arrow keys
  useEffect(() => {
    if (!map || !eye) return
    const here: LngLat = [eye.lon, eye.lat]
    const canvas = map.getCanvasContainer()
    const size = () => ({ w: canvas.clientWidth, h: canvas.clientHeight })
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
    resize.observe(canvas)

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
      set(zoomed(view.current, -e.deltaY / (e.deltaMode === 1 ? 3 : 100)))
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
    const turnBy = (e: Event) => set(turned(view.current, (e as CustomEvent<number>).detail))
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    const root = box.current?.parentElement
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
      canvas.removeEventListener('wheel', onWheel)
      root?.removeEventListener('keydown', onKey)
      root?.removeEventListener('panorama-turn', turnBy)
      canvas.classList.remove('lookat-turning')
    }
  }, [map, eye])

  const turn = (by: number) => box.current?.parentElement?.dispatchEvent(new CustomEvent('panorama-turn', { detail: by }))
  return (
    <aside className="panel panorama-panel" aria-label="Panorama: the view from a point">
      <button className="close" onClick={onClose} aria-label="Close panorama">
        ×
      </button>
      <h2>Panorama</h2>
      <div className="panorama-view" tabIndex={0} aria-label="The view: drag or use the arrow keys to look round, the wheel or + and − to look nearer">
        <div className="panorama-map lookat-view" ref={box} />
        {map && seen && <PeakLabels map={map} seen={seen} />}
        {current?.failed && <p className="panorama-note err">The ground here could not be loaded.</p>}
        <div className="panorama-turn">
          <button type="button" className="panorama-glass" onClick={() => turn(-45)} aria-label="Turn left" title="Turn left">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6" /></svg>
          </button>
          <button type="button" className="panorama-glass" onClick={() => turn(45)} aria-label="Turn right" title="Turn right">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
          </button>
        </div>
      </div>
      <div className="panorama-bases" aria-label="What the panorama shows">
        <div className="panorama-radios" role="radiogroup" aria-label="Base map">
        {BASE_MAPS.map((b) => (
          <button key={b.id} type="button" role="radio" aria-checked={choice.base === b.id} onClick={() => choose({ ...choice, base: b.id })}>
            <span className={`panorama-thumb ${b.id}`} style={{ backgroundImage: `url(${b.preview})` }} aria-hidden="true" />
            <span>{b.label}</span>
          </button>
        ))}
        </div>
        <span className="panorama-sep" aria-hidden="true" />
        <button type="button" className="panorama-layers-toggle" role="switch" aria-checked={choice.layers}
          onClick={() => choose({ ...choice, layers: !choice.layers })} title="The main map's layers: trails, stops, webcams…">
          <span className="panorama-thumb" aria-hidden="true">
            <LayersGlyph />
            <span className="panorama-knob" />
          </span>
          <span>Layers</span>
        </button>
      </div>
    </aside>
  )
}
