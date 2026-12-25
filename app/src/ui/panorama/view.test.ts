import { describe, expect, it } from 'vitest'
import { ACROSS, dragged, PITCH, turned, verticalFov, zoomed, wheelSteps, spread } from './view'

const v = { bearing: 10, pitch: 80, across: 60 }

describe('panorama view', () => {
  it('works out the vertical field of view from the one across', () => {
    expect(verticalFov(60, 400, 400)).toBeCloseTo(60)
    expect(verticalFov(60, 600, 300)).toBeLessThan(60)
    expect(verticalFov(60, 0, 300)).toBe(60)
  })

  it('turns against the drag, round the compass', () => {
    expect(dragged(v, 100, 0, 400, 400).bearing).toBeCloseTo(360 + 10 - 15)
    expect(dragged(v, -100, 0, 400, 400).bearing).toBeCloseTo(25)
    expect(dragged(v, 0, 10_000, 400, 400).pitch).toBe(PITCH.max)
    expect(dragged(v, 0, -10_000, 400, 400).pitch).toBe(PITCH.min)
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

describe('the viewpoints marked', () => {
  it('drops one that would overlap one before it, and those out of view', () => {
    expect(spread([{ x: 0, y: 0 }, { x: 10, y: 10 }, null, { x: 40, y: 0 }], 30)).toEqual([true, false, false, true])
  })
})
