// The Flyover: a route flown along in 3D, in CesiumJS (scene.ts), over the whole window, as a viewpoint full screen
// (panels/Carousel.tsx, whose title and × it has). On a phone a lighter scene, its switches folded behind Layers. Its × and Escape go back to the route, the map as it was.

import type * as maplibregl from 'maplibre-gl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { pauseAnimation } from '../../../animations/vehicleAnimator'
import { toLv95 } from '../../../data_providers/swisstopo/geo'
import { CloseIcon } from '../../shared/CloseIcon'
import { CloseHandle } from '../../shared/Handle'
import { useWide } from '../../shared/useWide'
import { isPhone } from '../../shared/phone'
import { hhmm } from '../../../data_providers/sbb/clock'
import { clockOf, sunThrough } from './clock'
import { flightMs } from './flight'
import './flyover.css'
import type { HikeLine, Timeline } from './timeline'
import { openScene, type Extra, type Forecast, type Scene, type Weather } from './scene'
import { canMakeVideo, labelsAt, leftWords, videoName } from './videoPlan'

const SPEEDS = [1, 2, 4] as const
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const FIRST_VIEW_MS = 8000 // the longest the first view is waited for before the flight starts

const WEATHER: [keyof Weather, string, string][] = [
  ['fog', 'Fog', 'The sea of fog, as forecast'],
  ['clouds', 'Clouds', 'The clouds and the grey sky under them, as forecast'],
  ['falling', 'Rain & snowfall', 'The rain and the snow falling, as forecast'],
  ['snow', 'Snow', 'The snow lying, as forecast'],
]

/** The video: being made (the share done, how long is left), made, or not made */
type Video = { share: number; left: string } | { url: string; mb: string } | 'failed'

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
  const [lite] = useState(isPhone) // a phone's: a lighter scene, fewer switches, no video
  const [unfolded, setUnfolded] = useState(false) // a phone's switches
  const [weather, setWeather] = useState<Weather>({ fog: !lite, clouds: !lite, snow: true, falling: !lite })
  const [forecast, setForecast] = useState<Forecast | null>(null) // what there is for the day; null: not known yet
  const [extras, setExtras] = useState<Record<Extra, boolean>>({ buildings: false, trees: false })
  const [storm, setStorm] = useState(false) // a thunderstorm likely where the walker is
  const [canFilm, setCanFilm] = useState<boolean | null>(null) // null: not known yet
  const [video, setVideo] = useState<Video | null>(null)
  const filming = useRef<AbortController | null>(null)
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
      if (filming.current) filming.current.abort() // the video first, then the flyover
      else exit.current()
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
        const opened = await openScene(box.current!, first.current.map(([lon, lat]) => toLv95([lon, lat])), stop.signal, { glows: !reducedMotion(), lite })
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
      filming.current?.abort()
      scene.current?.destroy()
      scene.current = null
    }
  }, [lite])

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
    setStorm(scene.current?.setTime(minute, sun) ?? false)
  }, [clock, sun])
  const isFilming = video !== null && typeof video === 'object' && 'share' in video
  // Again with the forecast, once it's in, and after a video
  useEffect(() => {
    if (km > 0 && !isFilming) place(Math.min(played.current, clock.duration))
  }, [km, clock, place, forecast, isFilming])
  // The phone turned while paused: the camera's tilt is another, once the scene has its new size
  useEffect(() => {
    if (!lite || !ready) return
    let timer = 0
    const again = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => place(played.current), 200)
    }
    window.addEventListener('resize', again)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', again)
    }
  }, [lite, ready, place])
  useEffect(() => {
    void canMakeVideo().then(setCanFilm)
  }, [])
  const videoUrl = video !== null && typeof video === 'object' && 'url' in video ? video.url : null
  useEffect(() => {
    if (videoUrl) return () => URL.revokeObjectURL(videoUrl)
  }, [videoUrl])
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
  const film = async () => {
    const stop = new AbortController()
    filming.current = stop
    setPlaying(false)
    setVideo({ share: 0, left: '' })
    const began = performance.now()
    let told = began
    try {
      const { makeVideo } = await import('./video')
      stop.signal.throwIfAborted()
      const file = await makeVideo(
        { scene: scene.current!, name, clock, sun, credits: forecast && Object.values(forecast).some(Boolean) ? '© swisstopo, © MeteoSwiss' : '© swisstopo' },
        (share) => {
          const now = performance.now()
          if (now - told < 500) return
          told = now
          setVideo({ share, left: leftWords(share, now - began) })
        },
        stop.signal,
      )
      const url = URL.createObjectURL(file)
      setVideo({ url, mb: (file.size / 1e6).toFixed(1) })
      const link = document.createElement('a')
      link.href = url
      link.download = videoName(name)
      link.click()
    } catch (e) {
      if (!stop.signal.aborted) console.error(e)
      setVideo(stop.signal.aborted ? null : 'failed')
    } finally {
      filming.current = null
    }
  }
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
  const moment = clock.at(at)
  const time = hhmm(Math.round(moment.minute))
  const done = `${(moment.share * km).toFixed(1)} km of ${km.toFixed(1)}`
  const wide = useWide()
  const labels = labelsAt(clock, moment.lunch, storm)

  return createPortal(
    <div className="webcam-carousel flyover" role="dialog" aria-modal="true" aria-label={`Flyover: ${name}`}>
      <div className="flyover-scene" ref={box} />
      <p className="webcam-carousel-title"><strong>{name}</strong></p>
      {wide ? <button type="button" className="webcam-carousel-close pill" ref={close} onClick={onExit} aria-label="Close the flyover" title="Close"><CloseIcon /></button>
        : <CloseHandle what=".webcam-carousel" label="Close the flyover" onClose={onExit} ref={close} />}
      {(error || !ready) && <p className="flyover-state" role="status">{error ? "The flyover can't be shown: the 3D terrain couldn't be loaded." : 'Loading the terrain…'}</p>}
      {ready && !error && !isFilming && labels.length > 0 && <div className="flyover-labels">{labels.map((text) => <p key={text}>{text}</p>)}</div>}
      {!error && video && (
        <div className="flyover-bar flyover-video" role="group" aria-label="Video">
          {video === 'failed' ? <span role="status">The video couldn't be made.</span>
            : 'share' in video ? (
              <>
                <span>Making the video… {Math.floor(video.share * 100)} %</span>
                <progress value={video.share} aria-label="Making the video" />
                <span>{video.left}</span>
              </>
            ) : (
              <>
                <span role="status">The video is ready, in your downloads.</span>
                <a href={video.url} download={videoName(name)}>Download again ({video.mb} MB)</a>
              </>
            )}
          <button type="button" onClick={() => (isFilming ? filming.current?.abort() : setVideo(null))}>{isFilming ? 'Cancel' : 'Back to the flyover'}</button>
          {isFilming && <small>Keep this tab open and in view: hidden, it goes much slower.</small>}
        </div>
      )}
      {!error && !video && (
        <div className="flyover-bar" role="toolbar" aria-label="Flyover">
          {!still && (
            <button type="button" className="flyover-play" onClick={play} disabled={!ready} aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
          )}
          {!still && (
            <button type="button" onClick={() => setSpeed(nextSpeed)} aria-label={`Speed ${speed}×, change to ${nextSpeed}×`} title="Speed">{speed}×</button>
          )}
          {!lite && <button type="button" onClick={() => void film()} disabled={!ready || !forecast || !canFilm} title={canFilm === false ? "This browser can't make videos: try Chrome, Edge or Safari" : 'Download the flight as a video (MP4), with what is shown now'}>
            Video
          </button>}
          <input type="range" min={0} max={clock.duration} step={50} value={at} disabled={!ready} aria-label="Along the route" aria-valuetext={`${time}, ${[done, ...labels].join(', ')}`}
            onChange={(e) => { setPlaying(false); place(Number(e.target.value)) }} />
          <span className="flyover-done">{km > 0 && done}</span>
          <b className="flyover-clock">{km > 0 && time}</b>
          {lite && (
            <button type="button" className="flyover-layers" aria-expanded={unfolded} disabled={!ready} onClick={() => setUnfolded(!unfolded)}>Layers</button>
          )}
          {(!lite || unfolded) && <div className="flyover-shown" role="group" aria-label="Shown">
            <Switch text="Light" title="The sun's light at the time; without it, plain daylight" on={light} disabled={!ready} onChange={setLight} />
            <Switch text="Shadows" title="The mountains' shadows at the time" on={shadows} disabled={!ready} onChange={setShadows} />
            {WEATHER.map(([name, text, title]) => {
              const there = forecast?.[name]
              return <Switch key={name} text={text} title={there === false ? 'No forecast for this day' : title} on={weather[name] && there !== false} disabled={!ready || !there} onChange={(on) => setWeather({ ...weather, [name]: on })} />
            })}
            {!lite && <Switch text="Buildings" on={extras.buildings} disabled={!ready} onChange={(on) => setExtras({ ...extras, buildings: on })} />}
            {!lite && <Switch text="Trees" on={extras.trees} disabled={!ready} onChange={(on) => setExtras({ ...extras, trees: on })} />}
          </div>}
        </div>
      )}
    </div>,
    document.body,
  )
}

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M7 5v14l12-7z" fill="currentColor" />
  </svg>
)
const PauseIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
  </svg>
)

function Switch({ text, title, on, disabled, onChange }: { text: string; title?: string; on: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="flyover-switch" aria-pressed={on} title={title} disabled={disabled} onClick={() => onChange(!on)}>
      {text}
    </button>
  )
}
