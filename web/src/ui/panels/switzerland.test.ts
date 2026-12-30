import { expect, it } from 'vitest'
import { BORDER, fromMinimap, onMinimap, SIZE } from './switzerland'

const border = BORDER.slice(1, -1).split('L').map((p) => p.split(' ').map(Number))

function inside([x, y]: [number, number]) {
  let is = false
  border.forEach(([x1, y1], i) => {
    const [x2, y2] = border[(i + 1) % border.length]
    if (y1 > y !== y2 > y && x < x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)) is = !is
  })
  return is
}

it('has the border whole on the minimap', () => {
  for (const [x, y] of border) {
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x).toBeLessThanOrEqual(SIZE.width)
    expect(y).toBeGreaterThanOrEqual(0)
    expect(y).toBeLessThanOrEqual(SIZE.height)
  }
})

it('puts places on the right side of the border', () => {
  for (const at of [[7.44, 46.95], [6.15, 46.2], [8.96, 46.0], [9.84, 46.5], [8.63, 47.7], [7.6, 47.55]]) expect(inside(onMinimap([at[0], at[1]])), String(at)).toBe(true) // Bern, Geneva, Lugano, St. Moritz, Schaffhausen, Basel
  for (const at of [[9.19, 45.46], [7.85, 48.0], [6.87, 45.83]]) expect(inside(onMinimap([at[0], at[1]])), String(at)).toBe(false) // Milan, Freiburg, Mont Blanc
})

it('goes from the minimap back to the place', () => {
  const [lon, lat] = fromMinimap(...onMinimap([7.44, 46.95]))
  expect(lon).toBeCloseTo(7.44)
  expect(lat).toBeCloseTo(46.95)
})
