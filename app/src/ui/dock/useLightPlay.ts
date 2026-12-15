// Play the hiking day's light, hour by hour from sunrise to sunset: kept by the dock, so it goes on once Play has
// closed the calendar's popover (DayLight shows its button).

import { useEffect, useRef, useState } from 'react'
import { sunTimes, SWISS_MIDDLE } from '../shared/sun'

const HOUR = 60 // minutes: the light goes by whole hours
const PLAY_MS = 20_000 // sunrise to sunset in about this long, whatever the day's length (longer when the map is slow)

/** Play's state: whether it's playing, start it (from sunrise), stop it */
export type LightPlay = { playing: boolean; start: () => void; stop: () => void }

/**
 * Play: steps the light from the first whole hour after sunrise to the last before sunset, each hour once the map has
 * drawn it, and stops there. In the dock, not in the popover, so it goes on once the popover closes.
 */
export function useLightPlay({ day, value, onChange, rendered }: {
  day: string
  value: number | null
  onChange: (minutes: number | null) => void
  /** resolves once the map has drawn the hour just picked: Play waits for it before the next (none: no wait) */
  rendered?: () => Promise<void>
}): LightPlay {
  const times = sunTimes(day, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
  const rise = times?.rise ?? null
  const set = times?.set ?? null
  const [playing, setPlaying] = useState(false)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const renderedRef = useRef(rendered)
  useEffect(() => {
    valueRef.current = value
    onChangeRef.current = onChange
    renderedRef.current = rendered
  })
  // Play: the first whole hour after sunrise to the last before sunset
  const start = rise === null ? null : Math.ceil(rise / HOUR) * HOUR
  const end = set === null ? null : Math.floor(set / HOUR) * HOUR
  useEffect(() => {
    if (!playing || start === null || end === null) return
    // Each hour stays at least its share of PLAY_MS, and until the map has drawn it; then the next, up to sunset
    const share = PLAY_MS / Math.max(1, (end - start) / HOUR)
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const next = async () => {
      const since = performance.now()
      await (renderedRef.current?.() ?? Promise.resolve())
      await new Promise<void>((resolve) => (timer = setTimeout(resolve, Math.max(0, share - (performance.now() - since)))))
      if (!live) return
      const now = valueRef.current ?? start
      if (now >= end) return setPlaying(false)
      onChangeRef.current(Math.min(now + HOUR, end))
      next()
    }
    next()
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [playing, start, end])
  // No time any more (Shadow turned off): Play stops
  if (playing && value === null) setPlaying(false)
  return {
    playing,
    start: () => {
      if (start === null) return
      onChange(start) // from sunrise, each time
      setPlaying(true)
    },
    stop: () => setPlaying(false),
  }
}
