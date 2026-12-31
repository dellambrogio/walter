import { describe, expect, it } from 'vitest'
import { frameLine } from './pictureMap'

describe('frameLine', () => {
  it('has the whole line in the picture, with room around it', () => {
    const { points } = frameLine([[2600000, 1200000], [2610000, 1201000], [2604000, 1209000]], 1080, 520)
    for (const [x, y] of points) {
      expect(x).toBeGreaterThan(50)
      expect(x).toBeLessThan(1030)
      expect(y).toBeGreaterThan(50)
      expect(y).toBeLessThan(470)
    }
  })
  it('shows at least 3 km across, north at the top', () => {
    const { box, points } = frameLine([[2600000, 1200000], [2600100, 1200100]], 1000, 500)
    expect(box[2] - box[0]).toBe(3000)
    expect(points[1][1]).toBeLessThan(points[0][1])
  })
})
