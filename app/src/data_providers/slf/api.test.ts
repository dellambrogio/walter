import { describe, expect, it } from 'vitest'
import { region } from './api'
import type { BulletinFeature } from './types'

const square = { type: 'Polygon' as const, coordinates: [[[7, 46], [7.1, 46], [7.1, 46.1], [7, 46]]] }

describe('a bulletin region', () => {
  it('takes the highest rating, its subdivision, and its problems', () => {
    const f: BulletinFeature = {
      geometry: square,
      properties: {
        regions: [{ regionID: 'CH-1111', name: 'Vaud Prealps' }],
        validTime: { startTime: '2026-12-09T16:00:00Z', endTime: '2026-12-10T16:00:00Z' },
        dangerRatings: [
          { mainValue: 'moderate', customData: { CH: { subdivision: 'neutral' } } },
          { mainValue: 'considerable', customData: { CH: { subdivision: 'plus' } } },
        ],
        avalancheProblems: [
          { problemType: 'wind_slab', elevation: { lowerBound: '2200' }, aspects: ['N', 'NE', 'E'] },
          { problemType: 'wet_snow', elevation: { upperBound: 'treeline' }, aspects: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] },
        ],
      },
    }
    expect(region(f)).toEqual({
      id: 'CH-1111',
      name: 'Vaud Prealps',
      level: 3,
      label: '3+',
      problems: ["Wind slab · above 2'200 m · N, NE, E", 'Wet snow · below treeline · all aspects'],
      until: '2026-12-10T16:00:00Z',
    })
  })

  it('has level 0 without a rating', () => {
    const r = region({ geometry: square, properties: { regions: [{ regionID: 'CH-9999', name: 'Somewhere' }] } })
    expect(r.level).toBe(0)
    expect(r.label).toBe('')
    expect(r.problems).toEqual([])
  })
})
