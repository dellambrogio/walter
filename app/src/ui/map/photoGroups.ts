// The stage's photo icons on the map, grouped: photos whose icons would touch at this zoom become one icon with
// their count, so a stage seen whole isn't buried under cameras. Pure: the caller projects the points.

/**
 * Greedy grouping in screen pixels: each photo joins the first group whose first photo is within `radius`, else
 * starts one. The groups, and the photos in each, keep the order given (along the stage).
 */
export function groupPhotos<T>(items: T[], point: (item: T) => { x: number; y: number }, radius: number): T[][] {
  const groups: { seed: { x: number; y: number }; items: T[] }[] = []
  for (const item of items) {
    const p = point(item)
    const group = groups.find((g) => Math.hypot(g.seed.x - p.x, g.seed.y - p.y) <= radius)
    if (group) group.items.push(item)
    else groups.push({ seed: p, items: [item] })
  }
  return groups.map((g) => g.items)
}
