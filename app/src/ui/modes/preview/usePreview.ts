// Preview's player (spec R10–R13, R16): owns the map while a preview is open:
// the camera follows the marker along the timeline, the map's gestures are off while playing, the Animation
// setting's vehicles stand down, and leaving puts back the camera, the gestures and the Animation in one place (the
// session's cleanup).
//
// The play time moves every frame, so it lives outside React: the map is moved directly, the bar reads it from
// this player's own little store (useSyncExternalStore), and App hears only the clock's minute, a few times a
// second at most (the light and shadows aren't cheap). At each of those steps the clock holds until the map has
// drawn the new light (`rendered`), as the dock's Play does, then goes on.

import type * as maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { has3dVehicle, previewIcon, removePreviewMarker, setPreviewMarker, setPreviewVehicle } from '../../../layers/previewMarker'
import { pauseAnimation } from '../../../animations/vehicleAnimator'
import { aheadPoint, bearingDeg, poseFor, previewFlat, smoothBearing, targetBearing } from './camera'
import { hikeStartAt, momentAt, type Moment, type Timeline } from './timeline'

const GESTURES = ['dragPan', 'dragRotate', 'scrollZoom', 'touchZoomRotate', 'touchPitch', 'doubleClickZoom', 'keyboard', 'boxZoom'] as const
export const SPEEDS = [1, 2, 4] as const
export type Speed = (typeof SPEEDS)[number]
/** The clock App hears moves in steps of this many minutes, and on every seek */
const MINUTE_STEP = 5
const STEP_MS = 280 // the hiker's stride

export type PlayerState = { playMs: number; playing: boolean; speed: Speed; moment: Moment | null; duration: number }

export type Player = {
  subscribe: (listener: () => void) => () => void
  state: () => PlayerState
  play: () => void
  pause: () => void
  seek: (playMs: number) => void
  setSpeed: (speed: Speed) => void
}

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

type Saved = { camera: { center: maplibregl.LngLat; zoom: number; bearing: number; pitch: number; padding: maplibregl.PaddingOptions }; gestures: Record<(typeof GESTURES)[number], boolean> }

/**
 * The player for `timeline` on `map` while `active`. `onMinute` hears the clock (rounded to MINUTE_STEP) for the
 * map's light; while playing, the clock then holds until `rendered` resolves (the map has drawn that light). It
 * opens at the hike's start (the ride there is before it on the scrubber), and keeps its place from there when the
 * timeline changes (e.g. the connections' lines come in and the ride there gets longer).
 */
export function usePreview(map: maplibregl.Map | null, timeline: Timeline | null, active: boolean, onMinute: (minute: number) => void, skis = false, rendered?: () => Promise<void>): Player {
  const tl = useRef(timeline)
  const onSkis = useRef(skis)
  const minuteCb = useRef(onMinute)
  const renderedCb = useRef(rendered)
  const hikeStart = useRef(0) // the play time of the hike's start on the timeline shown
  useEffect(() => {
    tl.current = timeline
    minuteCb.current = onMinute
    onSkis.current = skis
    renderedCb.current = rendered
  })

  const player = useMemo(() => {
    const listeners = new Set<() => void>()
    const box: { state: PlayerState } = { state: { playMs: 0, playing: false, speed: 1, moment: null, duration: 0 } }
    const set = (next: Partial<PlayerState>) => {
      box.state = { ...box.state, ...next }
      listeners.forEach((l) => l())
    }
    return {
      listeners,
      set,
      /** Back to the start without telling anyone: the preview is closing, nothing should move the map again */
      reset: () => void (box.state = { ...box.state, playing: false, playMs: 0, moment: null }),
      subscribe: (l: () => void) => {
        listeners.add(l)
        return () => void listeners.delete(l)
      },
      state: () => box.state,
      play: () => {
        const t = tl.current
        if (!t || reducedMotion()) return
        set({ playing: true, playMs: box.state.playMs >= t.duration ? hikeStartAt(t) : box.state.playMs })
      },
      pause: () => set({ playing: false }),
      seek: (playMs: number) => set({ playMs: Math.max(0, Math.min(tl.current?.duration ?? 0, playMs)), playing: false }),
      setSpeed: (speed: Speed) => set({ speed }),
    }
  }, [])

  // The session: the map as it was, put back when the preview ends; the play time at the hike's start
  useEffect(() => {
    if (!map || !active) return
    const saved: Saved = {
      camera: { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(), padding: map.getPadding() },
      gestures: Object.fromEntries(GESTURES.map((g) => [g, map[g].isEnabled()])) as Saved['gestures'],
    }
    map.stop()
    pauseAnimation(map, true) // the preview's marker or vehicle is the only thing moving along the route
    hikeStart.current = tl.current ? hikeStartAt(tl.current) : 0
    player.set({ playMs: hikeStart.current, playing: !reducedMotion(), speed: player.state().speed })
    return () => {
      player.reset()
      map.stop()
      removePreviewMarker(map)
      pauseAnimation(map, false)
      for (const g of GESTURES) if (saved.gestures[g]) map[g].enable()
      map.jumpTo({ ...saved.camera, roll: 0 })
    }
  }, [map, active, player])

  // The map follows the player: every frame while playing, once on a seek
  useEffect(() => {
    if (!map || !active) return
    const flat = previewFlat() // a phone: 2D, straight down
    let bearing: number | null = null
    let zoom: number | null = null
    let pitch: number | null = null
    let lift: number | null = null
    let lastMinute = -Infinity
    let last = performance.now()
    let frame = 0
    let shownMs = -1
    let held = 0 // while non-zero, the clock waits for the map to draw the light of this step (its number)
    let steps = 0

    const place = (playMs: number, dt: number) => {
      const t = tl.current
      if (!t) return
      const m = momentAt(t, playMs)
      const target = targetBearing(t, playMs, flat)
      const jump = !Number.isFinite(dt) || reducedMotion()
      if (target !== null) bearing = bearing === null || jump ? target : smoothBearing(bearing, target, dt)
      const pose = poseFor(m, flat)
      const k = jump ? 1 : 1 - Math.exp(-dt / 900)
      zoom = zoom === null ? pose.zoom : zoom + (pose.zoom - zoom) * k
      pitch = pitch === null ? pose.pitch : pitch + (pose.pitch - pitch) * k
      lift = lift === null ? pose.lift : lift + (pose.lift - lift) * k
      // the marker below the middle of the view by `lift` of its height: a padding at the top twice that
      const top = Math.round(2 * lift * map.getContainer().clientHeight)
      map.jumpTo({ center: m.at, zoom, pitch, bearing: bearing ?? map.getBearing(), roll: 0, padding: { top, bottom: 0, left: 0, right: 0 } })
      const heading = bearing ?? 0
      const left = ((heading - map.getBearing() + 360) % 360) > 180
      if (!flat && m.part.kind === 'ride' && has3dVehicle(m.mode)) {
        // the train, bus or lift as the Animation layer's 3D model, heading the way the line goes here
        const next = aheadPoint(t, playMs, 30)
        setPreviewMarker(map, null)
        setPreviewVehicle(map, { at: m.at, bearing: next ? bearingDeg(m.at, next) : heading, mode: m.mode! })
      } else {
        setPreviewVehicle(map, null)
        setPreviewMarker(map, { at: m.at, icon: previewIcon(m.mode, (Math.floor(playMs / STEP_MS) % 2) as 0 | 1, left, onSkis.current) })
      }
      const minute = Math.round(m.minute / MINUTE_STEP) * MINUTE_STEP
      if (minute !== lastMinute) {
        lastMinute = minute
        minuteCb.current(minute)
        const wait = renderedCb.current
        if (wait && player.state().playing) {
          const step = (held = ++steps)
          wait().then(() => {
            if (held === step) held = 0
          })
        }
      }
      shownMs = playMs
      player.set({ moment: m, duration: t.duration })
    }

    const gestures = (on: boolean) => {
      for (const g of GESTURES) if (on) map[g].enable()
      else map[g].disable()
    }

    const tick = (now: number) => {
      const dt = Math.min(100, now - last) // a hidden tab doesn't jump
      last = now
      const s = player.state()
      const t = tl.current
      if (!s.playing || !t) {
        frame = 0
        return
      }
      if (held) {
        // the map is still drawing this step's light: the clock waits, the frames go on
        frame = requestAnimationFrame(tick)
        return
      }
      const next = Math.min(t.duration, s.playMs + dt * s.speed)
      const ended = next >= t.duration
      player.set({ playMs: next, playing: !ended }) // at the end, the listener stops the frames and shows it
      if (ended) return
      place(next, dt)
      frame = requestAnimationFrame(tick)
    }

    const react = () => {
      const s = player.state()
      gestures(!s.playing)
      if (s.playing && !frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      } else if (!s.playing) {
        cancelAnimationFrame(frame)
        frame = 0
        if (s.playMs !== shownMs) place(s.playMs, Infinity)
      }
    }
    const unsubscribe = player.subscribe(() => {
      const s = player.state()
      // only state changes from outside (play, pause, seek) need a reaction; the frames place themselves
      if ((s.playing && !frame) || (!s.playing && (frame || s.playMs !== shownMs))) react()
    })
    place(player.state().playMs, Infinity)
    react()
    return () => {
      unsubscribe()
      cancelAnimationFrame(frame)
      frame = 0
    }
  }, [map, active, player])

  // A new timeline (e.g. the lines came in): show the same place on it, counted from the hike's start
  useEffect(() => {
    if (!active || !timeline) return
    const start = hikeStartAt(timeline)
    const playMs = player.state().playMs + start - hikeStart.current
    hikeStart.current = start
    player.set({ duration: timeline.duration, playMs: Math.max(0, Math.min(playMs, timeline.duration)) })
  }, [active, timeline, player])

  return player
}
