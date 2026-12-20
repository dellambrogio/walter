import { describe, expect, it } from 'vitest'
import { groupPhotos } from './photoGroups'

const at = (p: { x: number; y: number }) => p

describe('groupPhotos', () => {
  it('keeps photos far apart on their own', () => {
    expect(groupPhotos([{ x: 0, y: 0 }, { x: 100, y: 0 }], at, 30).map((g) => g.length)).toEqual([1, 1])
  })

  it('groups the photos within the radius of a group’s first', () => {
    const groups = groupPhotos([{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 20, y: 0 }, { x: 10, y: 15 }, { x: 45, y: 0 }], at, 30)
    expect(groups.map((g) => g.length)).toEqual([3, 1, 1])
  })

  it('keeps the order given within a group', () => {
    const items = [{ x: 0, y: 0, k: 'a' }, { x: 5, y: 0, k: 'b' }]
    expect(groupPhotos(items, at, 30)[0].map((i) => i.k)).toEqual(['a', 'b'])
  })
})
