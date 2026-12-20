import { describe, expect, it } from 'vitest'
import { spacedPhotos } from './photoSpacing'

const at = (p: { x: number; y: number; k?: string }) => p

describe('spacedPhotos', () => {
  it('shows photos far apart', () => {
    expect(spacedPhotos([{ x: 0, y: 0 }, { x: 100, y: 0 }], at, 30)).toHaveLength(2)
  })

  it('hides the photos within the radius of one shown', () => {
    const items = [{ x: 0, y: 0, k: 'a' }, { x: 200, y: 0, k: 'b' }, { x: 20, y: 0, k: 'c' }, { x: 10, y: 15, k: 'd' }, { x: 45, y: 0, k: 'e' }]
    expect(spacedPhotos(items, at, 30).map((i) => i.k)).toEqual(['a', 'b', 'e'])
  })
})
