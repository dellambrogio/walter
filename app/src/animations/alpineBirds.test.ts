import { describe, expect, it } from 'vitest'
import { birdInBounds, createAlpineBirds, stepBirds } from './alpineBirds'
import { buildBirdMeshScene } from './birds3d'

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

  it('packs valid 3D wing meshes for depth-tested mountain occlusion', () => {
    const birds = createAlpineBirds().slice(0, 6)
    const scene = buildBirdMeshScene(birds, [7.66, 45.98], 13, () => 4500)
    expect(scene.vertexCount).toBe(6 * 12)
    expect(scene.anchors[2]).toBe(4500)
    expect(Number.isFinite(scene.offsets[0])).toBe(true)
    const nLen = Math.hypot(scene.normals[0], scene.normals[1], scene.normals[2])
    expect(nLen).toBeCloseTo(1, 4)
  })
})
