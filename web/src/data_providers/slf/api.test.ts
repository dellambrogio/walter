import { describe, expect, it } from 'vitest'
import { isCurrent, region } from './api'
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
      halves: null,
      problems: ["Wind slab · above 2'200 m · N, NE, E", 'Wet snow · below treeline · all aspects'],
      until: '2026-12-10T16:00:00Z',
    })
  })

  const rated = (...dangerRatings: NonNullable<BulletinFeature['properties']['dangerRatings']>) =>
    region({ geometry: square, properties: { regions: [{ regionID: 'CH-1111', name: 'Vaud Prealps' }], dangerRatings } })

  it('tells the morning from the afternoon, with the higher as the day\'s', () => {
    const r = rated({ mainValue: 'moderate', validTimePeriod: 'earlier' }, { mainValue: 'considerable', validTimePeriod: 'later', customData: { CH: { subdivision: 'minus' } } })
    expect(r).toMatchObject({ level: 3, label: '3-', halves: { morning: { level: 2, label: '2' }, afternoon: { level: 3, label: '3-' } } })
  })

  it('counts a rating for the whole day in both halves', () => {
    expect(rated({ mainValue: 'moderate', validTimePeriod: 'all_day' }, { mainValue: 'considerable', validTimePeriod: 'later' }).halves).toEqual({
      morning: { level: 2, label: '2' },
      afternoon: { level: 3, label: '3' },
    })
    // the afternoon's is lower than the day's: nothing to tell apart
    expect(rated({ mainValue: 'considerable', validTimePeriod: 'all_day' }, { mainValue: 'low', validTimePeriod: 'later' }).halves).toBeNull()
  })

  it('says which half of the day a problem is for', () => {
    const r = region({ geometry: square, properties: { regions: [], avalancheProblems: [{ problemType: 'wet_snow', validTimePeriod: 'later', elevation: { upperBound: '2400' } }] } })
    expect(r.problems).toEqual(["Wet snow · below 2'400 m · afternoon"])
  })

  it('has level 0 without a rating', () => {
    const r = region({ geometry: square, properties: { regions: [{ regionID: 'CH-9999', name: 'Somewhere' }] } })
    expect(r.level).toBe(0)
    expect(r.label).toBe('')
    expect(r.problems).toEqual([])
  })
})

describe("the bundle's copy of the bulletin", () => {
  const copy = { retrieved: '2026-12-27T14:00:00Z', nextUpdate: '2026-12-27T16:00:00Z', features: [] }
  const at = (time: string) => Date.parse(`2026-12-27T${time}:00Z`)

  it('holds until the next bulletin is due', () => {
    expect(isCurrent(copy, at('15:59'))).toBe(true)
    expect(isCurrent(copy, at('16:00'))).toBe(false)
  })

  it('holds for a few hours only, also when no next one is given', () => {
    const early = { ...copy, retrieved: '2026-12-27T08:00:00Z' }
    expect(isCurrent(early, at('11:59'))).toBe(true)
    expect(isCurrent(early, at('12:00'))).toBe(false)
    expect(isCurrent({ ...early, nextUpdate: null }, at('12:00'))).toBe(false)
  })

  it("doesn't hold with a time that can't be read", () => {
    expect(isCurrent({ ...copy, retrieved: '' }, at('15:00'))).toBe(false)
    expect(isCurrent({ ...copy, nextUpdate: 'soon' }, at('15:00'))).toBe(false)
  })
})
