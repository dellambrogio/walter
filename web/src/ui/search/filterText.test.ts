import { describe, expect, it } from 'vitest'
import { busyText, foundText, hikeParts, rideParts, trailParts } from './filterText'
import { DEFAULT_FILTERS } from './filters'
import { DEFAULT_RIDE_FILTERS } from './rideFilters'
import { DEFAULT_TRAIL_FILTERS } from './trailFilters'

describe('the filters in words', () => {
  it('say nothing when none is set', () => {
    expect(hikeParts(DEFAULT_FILTERS)).toEqual([])
    expect(trailParts(DEFAULT_TRAIL_FILTERS)).toEqual([])
    expect(rideParts(DEFAULT_RIDE_FILTERS)).toEqual([])
  })

  it('tell a hike’s, in the drawer’s order', () => {
    expect(hikeParts({ ...DEFAULT_FILTERS, km: [5, 12], time: [0, 4.5], station: [0, 50], technique: ['medium', 'easy'], favourites: true, hideDone: true })).toEqual([
      '5 km–12 km', 'Time ≤ 4 h 30', 'Technique: easy, medium', 'From the station ≤ 50 km', 'Favourites', 'Hide hiked',
    ])
    expect(hikeParts({ ...DEFAULT_FILTERS, fitness: [] })).toEqual(['Fitness: none'])
  })

  it('leave out those of a layer that’s off', () => {
    const f = { ...DEFAULT_FILTERS, snow: [0, 30] as [number, number], weather: ['sunny', 'dry'] as typeof DEFAULT_FILTERS.weather, fog: true }
    expect(hikeParts(f)).toEqual(['Snow ≤ 30 cm', 'Dry, Sunny', 'Above fog'])
    expect(hikeParts(f, { weather: false, fog: true, snow: false })).toEqual(['Above fog'])
    expect(hikeParts(f, { weather: false, fog: false, snow: false })).toEqual([])
  })

  it('tell a ski trail’s, the kind and the wind only where there’s a choice', () => {
    const f = { ...DEFAULT_TRAIL_FILTERS, kinds: ['ski' as const], style: ['skating' as const], lit: true, wind: 30 }
    expect(trailParts(f)).toEqual(['Ski trails', 'Style: skating', 'Lit', 'Gusts ≤ 30 km/h'])
    expect(trailParts(f, { wind: false, kinds: false })).toEqual(['Style: skating', 'Lit'])
  })

  it('tell a ride’s, no busy roads apart from a few', () => {
    expect(rideParts({ ...DEFAULT_RIDE_FILTERS, busy: 0, open: true, hideDone: true })).toEqual(['No busy roads', 'No closures', 'Hide ridden'])
    expect(rideParts({ ...DEFAULT_RIDE_FILTERS, busy: 2 })).toEqual(['Busy roads ≤ 2 km'])
    expect([null, 0, 1].map(busyText)).toEqual(['Any', 'None', '1 km'])
  })
})

describe('how many are found', () => {
  it('counts them, one without an s', () => {
    expect(foundText('hike', [], false, false)).toBe('0 hikes')
    expect(foundText('route', [1], false, false)).toBe('1 route')
    expect(foundText('trail', [1, 2], false, true)).toBe('2 trails in the map area')
    expect(foundText('hike', Array(1234).fill(0), false, false)).toMatch(/^1.234 hikes$/)
  })

  it('tells loading from failed', () => {
    expect(foundText('hike', null, false, true)).toBe('…')
    expect(foundText('hike', null, true, true)).toBe('Could not load')
  })
})
