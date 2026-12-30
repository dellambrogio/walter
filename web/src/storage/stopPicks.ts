// The stop picked at an end of a stage or of one of My Hikes, in place of the quickest to walk to, kept in this browser
// (localStorage) as { "<the end>": "<the stop's timetable id>" }; they go with My Hikes' Export and Import (myHikes.ts).
// A stage's end is the stage's own, whichever way it's walked. A drawn hike's is where it is: the pick holds before the
// hike is saved and in another browser, and goes when the end is moved.

import type { LonLat } from '../data_providers/swisstopo/types'

export type StopPicks = Readonly<Record<string, string>>
/** The keys of a hike's two ends */
export type EndKeys = { start: string; end: string }

export const stageEnds = (id: string, swapped: boolean): EndKeys => {
  const [a, b] = [`stage:${id}/start`, `stage:${id}/end`]
  return swapped ? { start: b, end: a } : { start: a, end: b }
}
const place = ([lon, lat]: LonLat) => `${lon.toFixed(5)},${lat.toFixed(5)}`
export const drawnEnds = (start: LonLat, end: LonLat): EndKeys => ({ start: `hike/start@${place(start)}`, end: `hike/end@${place(end)}` })

const KEY = 'walter.stops'
const EVENT = 'walter-stops'
const NONE: StopPicks = {}
let raw: string | null = null
let cached: StopPicks = NONE

/** The picks in a value from outside (stored, or an imported file): strings only */
export function stopPicks(value: unknown): StopPicks {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return NONE
  return Object.fromEntries(Object.entries(value).filter((e): e is [string, string] => typeof e[1] === 'string' && e[1] !== ''))
}

/** All picks; the same object until they change (for useSyncExternalStore) */
export function loadStopPicks(): StopPicks {
  let now: string | null = null
  try {
    now = localStorage.getItem(KEY)
  } catch {
    // storage blocked: none
  }
  if (now !== raw) {
    raw = now
    try {
      cached = stopPicks(JSON.parse(now ?? '{}'))
    } catch {
      cached = NONE
    }
  }
  return cached
}
function save(picks: StopPicks): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(picks))
  } catch {
    // storage blocked: the pick isn't kept
  }
  window.dispatchEvent(new Event(EVENT))
}
/** Picks a stop at these ends (both of a loop's) */
export const pickStop = (ends: string[], stop: string): void => save({ ...loadStopPicks(), ...Object.fromEntries(ends.map((e) => [e, stop])) })
/** Adds an imported file's picks; an end with one here keeps it */
export function addStopPicks(more: StopPicks): void {
  if (Object.keys(more).length) save({ ...more, ...loadStopPicks() })
}
/** Calls `listener` whenever the picks change, here or in another tab */
export function onStopPicksChange(listener: () => void): () => void {
  const other = (e: StorageEvent) => (e.key === KEY || e.key === null) && listener()
  window.addEventListener(EVENT, listener)
  window.addEventListener('storage', other)
  return () => {
    window.removeEventListener(EVENT, listener)
    window.removeEventListener('storage', other)
  }
}
