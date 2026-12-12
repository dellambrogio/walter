// Drawing a hike: what the mode bar and the map do to its points, kept pure so it can be tested.

import type { LonLat } from '../../data_providers/swisstopo/api'

/** The points as they were before each change (past) and after each one undone (future) */
export type History = { past: LonLat[][]; future: LonLat[][] }

export const NO_HISTORY: History = { past: [], future: [] }

const LIMIT = 100 // changes kept to undo

/** A change made: the points before it can be gone back to, and what was undone can't be redone any more */
export function record(h: History, before: LonLat[]): History {
  return { past: [...h.past, before].slice(-LIMIT), future: [] }
}

/** The points before the last change, or null with nothing to undo */
export function undo(h: History, current: LonLat[]): { history: History; points: LonLat[] } | null {
  if (!h.past.length) return null
  return { history: { past: h.past.slice(0, -1), future: [current, ...h.future] }, points: h.past[h.past.length - 1] }
}

/** The points after the last change undone, or null with nothing to redo */
export function redo(h: History, current: LonLat[]): { history: History; points: LonLat[] } | null {
  if (!h.future.length) return null
  return { history: { past: [...h.past, current], future: h.future.slice(1) }, points: h.future[0] }
}

const same = (a: LonLat, b: LonLat) => a[0] === b[0] && a[1] === b[1]

/** Back to the start: the start as the last point too (unless it's there already) */
export function closeLoop(points: LonLat[]): LonLat[] {
  if (points.length < 2 || same(points[0], points[points.length - 1])) return points
  return [...points, points[0]]
}

/** There and back the same way: the points again in reverse, back to the start */
export function outAndBack(points: LonLat[]): LonLat[] {
  if (points.length < 2) return points
  return [...points, ...points.slice(0, -1).reverse()]
}

/** A point put between points leg and leg + 1 */
export function insertAt(points: LonLat[], leg: number, point: LonLat): LonLat[] {
  return [...points.slice(0, leg + 1), point, ...points.slice(leg + 1)]
}

// Metres between two points, flat (a leg is a few km at most)
function metres([lon1, lat1]: readonly number[], [lon2, lat2]: readonly number[]): number {
  const x = (lon2 - lon1) * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180))
  return Math.hypot(x, lat2 - lat1) * 111_320
}

const SNAPPED_M = 30 // a point further than this from the line: the line is for other points (still routing)

/**
 * Halfway along each leg of the line, where a handle can be dragged to put a point between the two ends; [] while
 * the line doesn't go through the points (being routed again). Legs shorter than minM get none.
 */
export function legMidpoints(points: LonLat[], line: readonly (readonly number[])[], minM = 0): { leg: number; at: LonLat }[] {
  if (points.length < 2 || line.length < 2) return []
  // Where each point is on the line, in order (a loop comes back to the start, so not the nearest anywhere)
  const at: number[] = []
  let from = 0
  for (const p of points) {
    let best = -1
    let bestM = Infinity
    for (let i = from; i < line.length; i++) {
      const m = metres(p, line[i])
      if (m < bestM) [best, bestM] = [i, m]
      // The first time the line gets there: on it, or moving off again (an out and back passes it twice)
      if (bestM < 1 || (bestM < SNAPPED_M && m > bestM + 200)) break
    }
    if (bestM > SNAPPED_M) return []
    at.push(best)
    from = best
  }
  // Distance along the line from its start
  const along = [0]
  for (let i = 1; i < line.length; i++) along.push(along[i - 1] + metres(line[i - 1], line[i]))
  const handles: { leg: number; at: LonLat }[] = []
  for (let leg = 0; leg < points.length - 1; leg++) {
    const [a, b] = [at[leg], at[leg + 1]]
    const length = along[b] - along[a]
    if (b <= a || length < minM) continue
    const half = along[a] + length / 2
    let i = a
    while (i < b - 1 && along[i + 1] < half) i++
    const t = (half - along[i]) / (along[i + 1] - along[i] || 1)
    const [p, q] = [line[i], line[i + 1]]
    handles.push({ leg, at: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] })
  }
  return handles
}

/** The one line under the drawing tools: how to draw, for what there is so far (touch: no right-click, a tap) */
export function editHint(points: number, touch: boolean): string {
  if (points < 2) return touch ? 'Tap the map to add points' : 'Click the map to add points'
  return touch ? 'Drag a dot on the line to add a point · tap a point to remove it' : 'Drag a dot on the line to add a point · right-click a point to remove it'
}
