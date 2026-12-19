// The Panorama's peak labels on screen, without overlaps (spec R11): each label stands on a thin line above its summit;
// where it would cover one already placed, it tries a longer line (higher up), and is left out when none fits.
// Placed in order of priority: the target's peak first, then the higher, then the nearer. Pure; O(n·k) for n
// labels and k placed near each, fine for the few hundred in a view.

/** A label to place: its summit on screen and its size, in pixels */
export type LabelBox = { x: number; y: number; width: number; height: number }

/** The lines tried, shortest first: how far above its summit a label's bottom stands */
export const LIFTS = [18, 42, 66, 90]
const GAP = 2 // pixels kept free between two labels

type Rect = { left: number; right: number; top: number; bottom: number }
const overlaps = (a: Rect, b: Rect) => a.left < b.right + GAP && b.left < a.right + GAP && a.top < b.bottom + GAP && b.top < a.bottom + GAP

/**
 * Where each label goes, in the order given (the first wins): its lift (a value of LIFTS), or null when it's
 * left out. A label is centred over its summit, and must fit inside the screen (width × height).
 */
export function placeLabels(labels: LabelBox[], width: number, height: number): (number | null)[] {
  const placed: Rect[] = []
  return labels.map(({ x, y, width: w, height: h }) => {
    const left = x - w / 2
    if (left < 0 || left + w > width || y > height) return null
    for (const lift of LIFTS) {
      const rect = { left, right: left + w, top: y - lift - h, bottom: y - lift }
      if (rect.top < 0) break
      // the lines are thin: a label may cross another's, as on a panorama board
      if (!placed.some((p) => overlaps(p, rect))) {
        placed.push(rect)
        return lift
      }
    }
    return null
  })
}

/** Which comes first: the higher peak, then the nearer */
export const byPriority = (a: { height: number; distance: number }, b: { height: number; distance: number }) =>
  b.height - a.height || a.distance - b.distance
