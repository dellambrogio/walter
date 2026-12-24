// A soaring bird's flapping wings as four triangles, for the canvas over the map (birdsOverlay.ts)

import type { AlpineBird } from './alpineBirds'

/** [metres east, metres north, metres up] from the bird */
export type WingPoint = readonly [number, number, number]

/** The left wing's inner and outer triangle, then the right's. About 13 px (eagle) or 7.5 px (chough) from body to
 *  wing tip at the map's centre, but never smaller than life-ish when zoomed in. */
export function birdWings(bird: AlpineBird, metresPerPixel: number): WingPoint[][] {
  const isEagle = bird.kind === 'eagle'
  const span = Math.max(isEagle ? 11 : 6, (isEagle ? 13 : 7.5) * metresPerPixel)
  const bodyHalf = span * 0.34
  const chord = span * 0.38
  const flap = Math.sin(bird.flap) * (isEagle ? 0.65 : 0.85)
  const tipZ = flap * span * 0.5
  const midZ = flap * span * 0.22
  // Heading: +x east, +y north; r points to the right wing
  const fx = Math.cos(bird.heading)
  const fy = Math.sin(bird.heading)
  const at = (forward: number, right: number, up: number): WingPoint => [fx * forward + fy * right, fy * forward - fx * right, up]

  const nose = at(bodyHalf, 0, 0)
  const tail = at(-bodyHalf * 1.15, 0, 0)
  const wing = (side: 1 | -1): WingPoint[][] => {
    const mid = at(chord * 0.15, side * span * 0.45, midZ)
    const tip = at(-chord * 0.55, side * span, tipZ)
    const trailing = at(-bodyHalf * 1.15 * 0.45, side * span * 0.25, midZ * 0.5)
    return [[nose, mid, tail], [mid, tip, trailing]]
  }
  return [...wing(-1), ...wing(1)]
}
