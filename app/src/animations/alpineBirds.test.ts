import { describe, expect, it } from 'vitest'
import { birdInBounds, createAlpineBirds, stepBirds } from './alpineBirds'
import { birdWings } from './birds3d'

describe('alpineBirds', () => {
  it('creates deterministic soaring eagles and choughs around Swiss peaks', () => {
    const birds = createAlpineBirds()
    expect(birds.length).toBeGreaterThan(20)
    expect(birds.some((b) => b.kind === 'eagle')).toBe(true)
    expect(birds.some((b) => b.kind === 'chough')).toBe(true)
    for (const b of birds) {
      expect(Number.isFinite(b.lon)).toBe(true)
      expect(Number.isFinite(b.lat)).toBe(true)
      expect(Number.isFinite(b.heading)).toBe(true)
    }
  })

  it('orbits smoothly around each peak without drifting away', () => {
    const birds = createAlpineBirds()
    const b = birds[0]
    const startLon = b.lon
    const startLat = b.lat
    stepBirds(birds, 0.1)
    expect(b.lon !== startLon || b.lat !== startLat).toBe(true)
    for (let i = 0; i < 600; i++) stepBirds(birds, 0.1)
    expect(Math.abs(b.lon - b.centerLon)).toBeLessThan(0.05)
    expect(Math.abs(b.lat - b.centerLat)).toBeLessThan(0.05)
  })

  it('culls birds outside the viewport bounds', () => {
    const birds = createAlpineBirds()
    const matterhorn = birds[0]
    expect(birdInBounds(matterhorn, [7.5, 45.8, 7.8, 46.1])).toBe(true)
    expect(birdInBounds(matterhorn, [9.0, 47.0, 9.5, 47.5])).toBe(false)
  })

  it('spreads both wings from the body, across the way it flies, and flaps them', () => {
    const bird = { ...createAlpineBirds()[0], heading: 0, flap: Math.PI / 2 } // flying east, wings at their highest
    const [, left, , right] = birdWings(bird, 10)
    expect(left[1][1]).toBeGreaterThan(0) // the left tip to the north
    expect(right[1][1]).toBeCloseTo(-left[1][1])
    expect(left[1][2]).toBeGreaterThan(0)
    expect(birdWings({ ...bird, flap: -Math.PI / 2 }, 10)[1][1][2]).toBeLessThan(0)
  })
})
