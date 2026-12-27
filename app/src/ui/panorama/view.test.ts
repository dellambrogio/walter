import { describe, expect, it } from 'vitest'
import { ACROSS, dragged, PITCH, turned, verticalFov, zoomed, wheelSteps, spread, standsOut } from './view'

const v = { bearing: 10, pitch: 80, across: 60 }

describe('panorama view', () => {
  it('works out the vertical field of view from the one across', () => {
    expect(verticalFov(60, 400, 400)).toBeCloseTo(60)
    expect(verticalFov(60, 600, 300)).toBeLessThan(60)
    expect(verticalFov(60, 0, 300)).toBe(60)
  })

  it('turns against the drag, round the compass', () => {
    expect(dragged(v, 200, 0, 400, 400).bearing).toBeCloseTo(360 + 10 - 19.5)
    expect(dragged(v, -100, 0, 400, 400).bearing).toBeCloseTo(19.75)
    expect(dragged(v, 0, 10_000, 400, 400).pitch).toBe(PITCH.max)
    expect(dragged(v, 0, -10_000, 400, 400).pitch).toBe(PITCH.min)
  })

  it('tilts much more slowly than it turns', () => {
    expect(dragged(v, 0, -100, 400, 400).pitch).toBeCloseTo(80 - 1.875)
    expect(dragged(v, 0, 40, 400, 400).pitch).toBeCloseTo(80.75)
  })

  it('turns by degrees, keeping the bearing 0–360', () => {
    expect(turned(v, -20).bearing).toBe(350)
    expect(turned(v, 355).bearing).toBe(5)
  })

  it('zooms within its bounds', () => {
    expect(zoomed(v, 1).across).toBeCloseTo(54)
    expect(zoomed(v, 100).across).toBe(ACROSS.min)
    expect(zoomed(v, -100).across).toBe(ACROSS.max)
  })
})

it('zooms gently with the wheel: a notch a little, a flick no more than a step', () => {
  expect(wheelSteps(-100, false)).toBeCloseTo(0.4)
  expect(wheelSteps(3, true)).toBeCloseTo(-0.4)
  expect(wheelSteps(-5000, false)).toBe(1)
})

describe('the peak that stands out most', () => {
  const near = { bearing: 10, angle: 8, distance: 5000 }
  const far = { bearing: 170, angle: 2, distance: 40000 }
  it('is the highest in the view, all round', () => {
    expect(standsOut([far, near])).toBe(near)
    expect(standsOut([])).toBeNull()
  })
  it('is one in the opening view with a best view known, over north too', () => {
    expect(standsOut([far, near], 180)).toBe(far)
    expect(standsOut([far, near], 350)).toBe(near)
    expect(standsOut([far, near], 90)).toBeNull()
  })
})

describe('the viewpoints marked', () => {
  it('drops one that would overlap one before it, and those out of view', () => {
    expect(spread([{ x: 0, y: 0 }, { x: 10, y: 10 }, null, { x: 40, y: 0 }], 30)).toEqual([true, false, false, true])
  })
})
