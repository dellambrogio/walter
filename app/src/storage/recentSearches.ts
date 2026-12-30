// The last searches, kept in this browser (localStorage), the newest first: the places and hikes picked from the
// results, and the words searched with Enter. The search lists them while its box is empty.

import type { Place } from '../data_providers/geoadmin/types'
import type { Level } from '../data_providers/swissmobility/types'

export type RecentSearch =
  | { kind: 'place'; place: Place }
  | { kind: 'hike'; id: string; name: string; detail: string; level: Level } // a stage
  | { kind: 'trail'; id: string; name: string } // a ski trail or sledge run
  | { kind: 'ride'; id: string; name: string } // a cycling, mountain bike or skating route, or a stage of one
  | { kind: 'words'; text: string }

export const MAX_RECENT = 5
const KEY = 'walter.searches'
const EVENT = 'walter-searches'
const NONE: readonly RecentSearch[] = []
let raw: string | null = null
let cached = NONE

/** What makes two the same: the same place or hike picked again, the same words whatever their capitals */
export const recentKey = (r: RecentSearch): string =>
  r.kind === 'place' ? `place:${r.place.id}` : r.kind === 'words' ? `words:${r.text.toLowerCase()}` : `${r.kind}:${r.id}`

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const numbers = (v: unknown, length: number) => Array.isArray(v) && v.length === length && v.every(Number.isFinite)
function isRecent(r: unknown): r is RecentSearch {
  if (!isRecord(r)) return false
  if (r.kind === 'words') return typeof r.text === 'string' && r.text !== ''
  if (r.kind === 'hike') return [r.id, r.name, r.detail, r.level].every((v) => typeof v === 'string')
  if (r.kind === 'trail' || r.kind === 'ride') return typeof r.id === 'string' && typeof r.name === 'string'
  const p = r.place
  return r.kind === 'place' && isRecord(p) && [p.id, p.name, p.kind].every((v) => typeof v === 'string') && numbers(p.center, 2) && (p.bbox === null || numbers(p.bbox, 4))
}

/** The searches, the newest first; the same array until they change (for useSyncExternalStore) */
export function loadRecent(): readonly RecentSearch[] {
  let now: string | null = null
  try {
    now = localStorage.getItem(KEY)
  } catch {
    // storage blocked: none
  }
  if (now !== raw) {
    raw = now
    try {
      const value: unknown = JSON.parse(now ?? '[]')
      cached = Array.isArray(value) ? value.filter(isRecent).slice(0, MAX_RECENT) : NONE
    } catch {
      cached = NONE
    }
  }
  return cached
}
function save(searches: RecentSearch[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(searches))
  } catch {
    // storage blocked: not kept
  }
  window.dispatchEvent(new Event(EVENT))
}
const without = (r: RecentSearch) => loadRecent().filter((o) => recentKey(o) !== recentKey(r))
/** Puts a search first; the oldest beyond five goes */
export const addRecent = (r: RecentSearch): void => save([r, ...without(r)].slice(0, MAX_RECENT))
export const removeRecent = (r: RecentSearch): void => save(without(r))
/** Calls `listener` whenever they change, here or in another tab */
export function onRecentChange(listener: () => void): () => void {
  const other = (e: StorageEvent) => (e.key === KEY || e.key === null) && listener()
  window.addEventListener(EVENT, listener)
  window.addEventListener('storage', other)
  return () => {
    window.removeEventListener(EVENT, listener)
    window.removeEventListener('storage', other)
  }
}
