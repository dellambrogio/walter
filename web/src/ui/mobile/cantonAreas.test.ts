import { describe, expect, it } from 'vitest'
import { CANTONS } from '../search/cantons'
import { cantonAt, cantonBox, cantonCounts, pushApart } from './cantonAreas'

describe('cantonAreas', () => {
  it('has every canton, its middle inside its bounds', () => {
    for (const canton of Object.keys(CANTONS)) {
      const [lon, lat] = cantonAt(canton)!
      const [w, s, e, n] = cantonBox(canton)!
      expect(lon > w && lon < e && lat > s && lat < n, canton).toBe(true)
    }
  })
  it('knows no other', () => {
    expect(cantonAt('XX')).toBeNull()
    expect(cantonBox('XX')).toBeNull()
  })
  it('counts the hikes by canton, without those abroad', () => {
    expect([...cantonCounts([{ canton: 'BE' }, { canton: 'TI' }, { canton: 'BE' }, { canton: null }])]).toEqual([['BE', 2], ['TI', 1]])
  })
  it('pushes overlapping circles apart, and leaves the others', () => {
    const [a, b, c] = pushApart([{ x: 0, y: 0, r: 10 }, { x: 5, y: 0, r: 10 }, { x: 100, y: 0, r: 10 }])
    expect(b.x - a.x).toBeGreaterThan(21)
    expect(c.x).toBe(100)
  })
  it('parts two in the same place', () => {
    const [a, b] = pushApart([{ x: 0, y: 0, r: 5 }, { x: 0, y: 0, r: 5 }])
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(11)
  })
})
