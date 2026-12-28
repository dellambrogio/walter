import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, readParams, writeParams, type Filters } from './filters'
import { hikeParts, trailParts } from './filterText'
import { hikePresets, hikeValues, sameFilters, TRAIL_PRESETS, withLevels } from './presets'

const HIKING: Filters['levels'] = ['national', 'regional', 'local', 'handicap']
const WINTER: Filters['levels'] = ['snowshoe', 'winter']
const using = (id: string, levels = HIKING): Filters => ({ ...DEFAULT_FILTERS, levels, ...hikePresets(levels).find((p) => p.id === id)!.values })
const onIn = (f: Filters) => hikePresets(f.levels).find((p) => sameFilters(p.values, hikeValues(f)))?.id

describe('Walter’s presets', () => {
  it('say what they filter', () => {
    expect(hikePresets(HIKING).map((p) => [p.name, hikeParts({ ...DEFAULT_FILTERS, ...p.values }).join(' · ')])).toEqual([
      ['Easy going', 'Time ≤ 3 h · ↑ ≤ 300 m · Technique: easy'],
      ['Good workout', expect.stringMatching(/^Time 3 h–6 h · ↑ 300 m–1.000 m$/)],
      ['Big day', expect.stringMatching(/^Time ≥ 6 h · ↑ ≥ 1.000 m$/)],
    ])
    expect(trailParts(TRAIL_PRESETS[0].values)).toEqual(['≤ 6 km', 'Difficulty: easy'])
  })

  it('are found again from a link, and not once a filter is changed', () => {
    const params = new URLSearchParams()
    writeParams(using('workout'), params)
    expect(onIn(readParams(params))).toBe('workout')
    expect(onIn({ ...using('workout'), favourites: true })).toBeUndefined()
    expect(onIn({ ...using('workout'), text: 'eiger', wxDay: '2026-12-28' })).toBe('workout') // not the drawer's
  })

  it('go on as the other season’s when the levels change', () => {
    const winter = withLevels(using('big'), WINTER)
    expect(onIn(winter)).toBe('big')
    expect(winter.time[0]).toBe(3.5)
    expect(withLevels(winter, HIKING)).toEqual(using('big'))
    const own = { ...DEFAULT_FILTERS, km: [5, 9] as [number, number] }
    expect(withLevels(own, WINTER)).toEqual({ ...own, levels: WINTER })
  })
})

it('sameFilters: whatever the order the choices were picked in', () => {
  const f = hikeValues(DEFAULT_FILTERS)
  expect(sameFilters({ ...f, fitness: ['easy', 'medium'] }, { ...f, fitness: ['medium', 'easy'] })).toBe(true)
  expect(sameFilters({ ...f, fitness: ['easy'] }, f)).toBe(false)
})
