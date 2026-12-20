// The stage's photo icons on the map, thinned: a photo whose icon would touch one already shown at this zoom is
// hidden, so a stage seen whole isn't buried under cameras. Pure: the caller projects the points.

/**
 * Greedy in screen pixels: each photo is shown unless one shown before it is within `radius`. The photos shown
 * keep the order given (along the stage).
 */
export function spacedPhotos<T>(items: T[], point: (item: T) => { x: number; y: number }, radius: number): T[] {
  const shown: { at: { x: number; y: number }; item: T }[] = []
  for (const item of items) {
    const p = point(item)
    if (!shown.some((s) => Math.hypot(s.at.x - p.x, s.at.y - p.y) <= radius)) shown.push({ at: p, item })
  }
  return shown.map((s) => s.item)
}
