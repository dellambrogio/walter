// The Flyover: a route flown along in 3D, in CesiumJS (scene.ts), over the whole window, as a viewpoint full screen
// (panels/Carousel.tsx, whose title and × it has). It takes Preview's place everywhere but on a phone. Its × and Escape go back to the route, the map as it was.

import type * as maplibregl from 'maplibre-gl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { pauseAnimation } from '../../../animations/vehicleAnimator'
import { toLv95 } from '../../../data_providers/swisstopo/geo'
import { CloseIcon } from '../../shared/CloseIcon'
import { PauseIcon, PlayIcon } from '../preview/PreviewBar'
import type { HikeLine, Timeline } from '../preview/timeline'
import { reducedMotion, SPEEDS } from '../preview/usePreview'
import { hhmm } from '../../../data_providers/sbb/clock'
import { clockOf, sunThrough } from './clock'
import { flightMs } from './flight'
import './flyover.css'
import { openScene, type Extra, type Forecast, type Scene, type Weather } from './scene'

const FIRST_VIEW_MS = 8000 // the longest the first view is waited for before the flight starts

const WEATHER: [keyof Weather, string, string][] = [
  ['fog', 'Fog', 'The sea of fog, as forecast'],
  ['clouds', 'Clouds', 'The clouds and the grey sky under them, as forecast'],
  ['falling', 'Rain & snowfall', 'The rain and the snow falling, as forecast'],
  ['snow', 'Snow', 'The snow lying, as forecast'],
]

type Props = {
  name: string
  line: HikeLine
  timeline: Timeline // the hike alone: its clock and its day
  map: maplibregl.Map | null // the app's, under it: its animation stands still meanwhile
  onExit: () => void
}

export function Flyover({ name, line, timeline, map, onExit }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const scene = useRef<Scene | null>(null)
  const played = useRef(0) // ms, at 1×
  const first = useRef(line) // a new array for the same route doesn't start it again
  const exit = useRef(onExit)
  const [km, setKm] = useState(0)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1)
  const [at, setAt] = useState(0) // played, for the bar
  const [light, setLight] = useState(true)
  const [shadows, setShadows] = useState(true)
  const [weather, setWeather] = useState<Weather>({ fog: true, clouds: true, snow: true, falling: true })
  const [forecast, setForecast] = useState<Forecast | null>(null) // what there is for the day; null: not known yet
  const [extras, setExtras] = useState<Record<Extra, boolean>>({ buildings: false, trees: false })
  // A new timeline (the plan came in) goes on from the same play time
  const clock = useMemo(() => clockOf(timeline, flightMs(km * 1000)), [timeline, km])
  const sun = useMemo(() => sunThrough(timeline, [line[0][0], line[0][1]]), [timeline, line])
  const still = reducedMotion()

  useEffect(() => {
    exit.current = onExit
  })

  // Over the app: nothing under it can be reached, and Escape is the flyover's alone
  useEffect(() => {
    const root = document.getElementById('root')
    const before = document.activeElement
    root?.setAttribute('inert', '')
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      exit.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      root?.removeAttribute('inert')
      if (before instanceof HTMLElement) before.focus()
    }
  }, [])

  useEffect(() => {
    if (!map) return
    pauseAnimation(map, true)
    return () => pauseAnimation(map, false)
  }, [map])

  useEffect(() => {
    const stop = new AbortController()
    void (async () => {
      try {
        const opened = await openScene(box.current!, first.current.map(([lon, lat]) => toLv95([lon, lat])), stop.signal)
        if (stop.signal.aborted) return opened.destroy()
        scene.current = opened
        setKm(opened.flight.length / 1000)
        // The first view there before the flight starts
        const until = performance.now() + FIRST_VIEW_MS
        do await new Promise((r) => setTimeout(r, 200))
        while (!stop.signal.aborted && !opened.loaded() && performance.now() < until)
        if (stop.signal.aborted) return
        setReady(true)
        setPlaying(!reducedMotion())
      } catch (e) {
        if (!stop.signal.aborted) {
          console.error(e)
          setError(true)
        }
      }
    })()
    return () => {
      stop.abort()
      scene.current?.destroy()
      scene.current = null
    }
  }, [])

  // Buildings or trees that can't be loaded are only left out
  useEffect(() => {
    if (!ready) return
    for (const name of ['buildings', 'trees'] as const) {
      scene.current?.extra(name, extras[name]).catch(() => setExtras((e) => ({ ...e, [name]: false })))
    }
  }, [ready, extras])

  const place = useCallback((ms: number) => {
    played.current = ms
    setAt(ms)
    const { share, minute } = clock.at(ms)
    scene.current?.show(share)
    scene.current?.setTime(minute, sun)
  }, [clock, sun])
  useEffect(() => {
    if (km > 0) place(Math.min(played.current, clock.duration))
  }, [km, clock, place])
  useEffect(() => {
    if (ready) scene.current?.light(light)
  }, [ready, light])
  useEffect(() => {
    if (ready) scene.current?.shadows(shadows)
  }, [ready, shadows])
  const { day, start, end } = timeline
  useEffect(() => {
    if (km === 0) return
    let live = true
    scene.current?.loadWeather(day, start, end).then((there) => live && setForecast(there)).catch(() => live && setForecast({ fog: false, clouds: false, snow: false, falling: false }))
    return () => {
      live = false
    }
  }, [km, day, start, end])
  useEffect(() => {
    if (ready) scene.current?.weather(weather)
  }, [ready, weather])

  useEffect(() => {
    if (!playing || !scene.current) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const next = Math.min(clock.duration, played.current + Math.min(now - last, 100) * speed) // a hidden tab doesn't jump
      last = now
      place(next)
      if (next >= clock.duration) setPlaying(false)
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, speed, clock, place])

  const play = () => {
    if (!playing && played.current >= clock.duration) place(0)
    setPlaying(!playing)
  }
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
  const moment = clock.at(at)
  const time = hhmm(Math.round(moment.minute))
  const done = `${(moment.share * km).toFixed(1)} km of ${km.toFixed(1)}`
  const lunch = moment.lunch && clock.lunch ? `Lunch break ${hhmm(Math.round(clock.lunch.from))}–${hhmm(Math.round(clock.lunch.to))}` : null

  return createPortal(
    <div className="webcam-carousel flyover" role="dialog" aria-modal="true" aria-label={`Flyover: ${name}`}>
      <div className="flyover-scene" ref={box} />
      <p className="webcam-carousel-title"><strong>{name}</strong></p>
      <button type="button" className="webcam-carousel-close pill" ref={close} onClick={onExit} aria-label="Close the flyover" title="Close">
        <CloseIcon />
      </button>
      {(error || !ready) && <p className="flyover-state" role="status">{error ? "The flyover can't be shown: the 3D terrain couldn't be loaded." : 'Loading the terrain…'}</p>}
      {ready && !error && lunch && <p className="flyover-state flyover-lunch">{lunch}</p>}
      {!error && (
        <div className="flyover-bar" role="toolbar" aria-label="Flyover">
          {!still && (
            <button type="button" className="flyover-play" onClick={play} disabled={!ready} aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
          )}
          {!still && (
            <button type="button" onClick={() => setSpeed(nextSpeed)} aria-label={`Speed ${speed}×, change to ${nextSpeed}×`} title="Speed">{speed}×</button>
          )}
          <input type="range" min={0} max={clock.duration} step={50} value={at} disabled={!ready} aria-label="Along the route" aria-valuetext={`${time}, ${lunch ?? done}`}
            onChange={(e) => { setPlaying(false); place(Number(e.target.value)) }} />
          <span className="flyover-done">{km > 0 && done}</span>
          <b className="flyover-clock">{km > 0 && time}</b>
          <div className="flyover-shown" role="group" aria-label="Shown">
            <Switch text="Light" title="The sun's light at the time; without it, plain daylight" on={light} disabled={!ready} onChange={setLight} />
            <Switch text="Shadows" title="The mountains' shadows at the time" on={shadows} disabled={!ready} onChange={setShadows} />
            {WEATHER.map(([name, text, title]) => {
              const there = forecast?.[name]
              return <Switch key={name} text={text} title={there === false ? 'No forecast for this day' : title} on={weather[name] && there !== false} disabled={!ready || !there} onChange={(on) => setWeather({ ...weather, [name]: on })} />
            })}
            <Switch text="Buildings" on={extras.buildings} disabled={!ready} onChange={(on) => setExtras({ ...extras, buildings: on })} />
            <Switch text="Trees" on={extras.trees} disabled={!ready} onChange={(on) => setExtras({ ...extras, trees: on })} />
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

function Switch({ text, title, on, disabled, onChange }: { text: string; title?: string; on: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="flyover-switch" aria-pressed={on} title={title} disabled={disabled} onClick={() => onChange(!on)}>
      {text}
    </button>
  )
}
