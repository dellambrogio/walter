import { describe, expect, it } from 'vitest'
import { runs } from './ElevationProfile'

describe('the profile runs', () => {
  it('splits the walked stretches from a leg not walked', () => {
    // 11 points every 100 m; a boat from 300 to 600 m
    expect(runs(11, 100, [{ from_m: 300, to_m: 600 }])).toEqual([
      { walked: true, from: 0, to: 3 },
      { walked: false, from: 3, to: 6 },
      { walked: true, from: 6, to: 10 },
    ])
    expect(runs(3, 100, [])).toEqual([{ walked: true, from: 0, to: 2 }])
  })
})
