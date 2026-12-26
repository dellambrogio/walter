import { describe, expect, it } from 'vitest'
import { BASE_MAPS } from '../basemap/basemaps'
import { fogPixel } from './fog'
import { fogTone, toneById } from './fogTones'

const light = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

describe('fogTone', () => {
  it('is darker on the white maps and lighter on the aerial photos than on the others', () => {
    for (const part of ['fog', 'overcastLight', 'overcastShade', 'sea', 'deck', 'cloudTint'] as const) {
      const [dark, mid, white] = ['light', 'color', 'aerial'].map((base) => light(fogTone(base)[part]))
      expect(dark, part).toBeLessThan(mid)
      expect(white, part).toBeGreaterThan(mid)
    }
    expect(fogTone('winter')).toBe(fogTone('light'))
    expect(fogTone('grey')).toBe(fogTone('color'))
  })

  it("is found again by its id, as in the tiles' addresses, for every base map", () => {
    for (const { id } of BASE_MAPS) expect(toneById(fogTone(id).id)).toBe(fogTone(id))
  })

  it("colours the fog's tiles", () => {
    const under = { fog: 1, overcast: 0, top_m: 900 }
    for (const { id } of BASE_MAPS) expect(fogPixel(500, under, 'all', 0.5, fogTone(id)).slice(0, 3)).toEqual([...fogTone(id).fog])
  })
})
