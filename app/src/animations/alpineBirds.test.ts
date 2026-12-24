import { describe, expect, it } from 'vitest'
import { MIN_BIRD_ZOOM, MORE_BIRDS_ZOOM, birdInBounds, createAlpineBirds, stepBirds } from './alpineBirds'
import { FAR_SITES, NEAR_SITES } from './birdSites'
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
    const [lon, lat] = FAR_SITES[0]
    expect(birdInBounds(birds[0], [lon - 0.1, lat - 0.1, lon + 0.1, lat + 0.1])).toBe(true)
    expect(birdInBounds(birds[0], [lon + 1, lat, lon + 2, lat + 1])).toBe(false)
  })

  it('has summits all over the Alps, Ticino and the Jura, more of them closer up', () => {
    const near = (lon: number, lat: number, km: number) =>
      [...FAR_SITES, ...NEAR_SITES].some(([x, y]) => Math.hypot((x - lon) * 76.5, (y - lat) * 111.3) < km)
    for (const [lon, lat] of [[7.66, 45.98], [9.04, 46.49], [8.91, 46.81], [9.02, 45.93], [9.34, 47.25], [7.5, 47.25], [10.2, 46.7]]) {
      expect(near(lon, lat, 12)).toBe(true)
    }
    const zooms = new Set(createAlpineBirds().map((b) => b.minZoom))
    expect([...zooms]).toEqual([MIN_BIRD_ZOOM, MORE_BIRDS_ZOOM])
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
