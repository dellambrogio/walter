// Preview's controls in the mode bar (spec R13, R16): Play / Pause, Speed, the day's scrubber with its parts
// marked (rides, walks, the hike, lunch), the clock and what's happening, and the exit. It reads the player's
// own store, so the play time moving every frame re-renders only this bar.

import { useMemo, useSyncExternalStore, type CSSProperties } from 'react'
import { hhmm } from '../../../data_providers/sbb/clock'
import { ModeBar } from '../ModeBar'
import type { PartKind, Timeline } from './timeline'
import { previewFlat } from './camera'
import { reducedMotion, SPEEDS, type Player } from './usePreview'

type Props = {
  player: Player
  timeline: Timeline | null
  activity?: string // what the route's part is called: Hike, Ski
  onExit: () => void
}

const COLORS: Record<PartKind, string> = {
  ride: '#5b6b7d',
  cut: '#9aa5b1',
  walk: 'color-mix(in srgb, var(--main) 40%, var(--panel))',
  hike: 'var(--main)',
  lunch: '#e0a526',
  wait: '#c9ced4',
}

const km = (m: number) => (m / 1000).toFixed(1)

export function PreviewBar({ player, timeline, activity = 'Hike', onExit }: Props) {
  const s = useSyncExternalStore(player.subscribe, player.state)
  const still = reducedMotion()
  const track = useMemo(() => {
    if (!timeline || !timeline.duration) return undefined
    const stops = timeline.parts.map((p) => `${COLORS[p.kind]} ${(100 * p.playFrom) / timeline.duration}% ${(100 * p.playTo) / timeline.duration}%`)
    return { '--preview-parts': `linear-gradient(to right, ${stops.join(', ')})` } as CSSProperties
  }, [timeline])
  const m = s.moment
  const what = !m ? 'Loading…' : m.part.kind === 'hike' ? `${activity}, ${km(m.hikeDone)} km of ${km(timeline?.hikeM ?? 0)}` : m.part.label
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(s.speed) + 1) % SPEEDS.length]
  return (
    <ModeBar mode="preview" exitLabel="Leave the preview" onExit={onExit}>
      {!still && (
        <button type="button" className="icon-button preview-play" onClick={s.playing ? player.pause : player.play} disabled={!timeline} aria-label={s.playing ? 'Pause' : 'Play'} title={s.playing ? 'Pause' : 'Play'}>
          {s.playing ? <PauseIcon /> : <PlayIcon />}
        </button>
      )}
      {!still && (
        <button type="button" className="preview-speed" onClick={() => player.setSpeed(nextSpeed)} aria-label={`Speed ${s.speed}×, change to ${nextSpeed}×`} title="Speed">
          {s.speed}×
        </button>
      )}
      <span className="preview-clock" aria-live="off">
        <b>{m ? hhmm(Math.round(m.minute)) : '--:--'}</b> <span className="preview-what">{what}</span>
      </span>
      <input
        className="preview-scrubber"
        type="range"
        min={0}
        max={timeline?.duration ?? 0}
        step={50}
        value={s.playMs}
        disabled={!timeline}
        style={track}
        aria-label="The day"
        aria-valuetext={m ? `${hhmm(Math.round(m.minute))}, ${what}` : undefined}
        onChange={(e) => player.seek(Number(e.target.value))}
      />
    </ModeBar>
  )
}

export const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M7 5v14l12-7z" fill="currentColor" />
  </svg>
)
export const PauseIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
  </svg>
)
export const PreviewIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 18c3-1 4-6 7-6s3 4 6 4 3-5 5-7" />
    <path d="M10 4.5v5l4-2.5z" fill="currentColor" />
  </svg>
)

/** The button in a route's mini dock (R8): Flyover, or on a phone Preview */
export function PreviewButton({ onPreview }: { onPreview: () => void }) {
  const flat = previewFlat()
  return (
    <button type="button" className="icon-button" onClick={onPreview} title={flat ? 'Preview the hike' : 'Fly along the route in 3D'}>
      <PreviewIcon />
      <span className="bar-label">{flat ? 'Preview' : 'Flyover'}</span>
    </button>
  )
}
