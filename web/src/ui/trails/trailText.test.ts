import { describe, expect, it } from 'vitest'
import type { TrailDetail } from '../../data_providers/openstreetmap/api'
import { dayEnds, trailTraits } from './trailText'

const trail = (more: Partial<TrailDetail> = {}): TrailDetail => ({
  id: 'r1',
  kind: 'ski',
  name: 'Goms',
  named: true,
  shape: 'line',
  km: 12,
  time_h: 1.5,
  lit: false,
  oneway: false,
  bbox: [8, 46, 8.2, 46.2],
  point: [8.1, 46.1],
  geometry: { type: 'LineString', coordinates: [[8, 46], [8.1, 46.1], [8.2, 46.2]] },
  ...more,
})

it('a trail’s traits: only those it has', () => {
  expect(trailTraits(trail())).toBe('')
  expect(trailTraits(trail({ difficulty: 'easy', style: 'both', lit: true, oneway: true, shape: 'network' }))).toBe('easy · classic and skating · lit · one-way · network')
  expect(trailTraits(trail({ shape: 'loop' }))).toBe('loop')
})

describe('where a day starts and ends', () => {
  it('is end to end on a line, and at the foot of a sledge run', () => {
    expect(dayEnds(trail())).toEqual([[8, 46], [8.2, 46.2]])
    expect(dayEnds(trail({ kind: 'sledge' }))).toEqual([[8.2, 46.2], [8.2, 46.2]])
  })

  it('is one place on a loop and a network', () => {
    expect(dayEnds(trail({ shape: 'loop' }))).toEqual([[8, 46], [8, 46]])
    expect(dayEnds(trail({ shape: 'network', geometry: { type: 'MultiLineString', coordinates: [[[8, 46], [8.2, 46.2]]] } }))).toEqual([[8.1, 46.1], [8.1, 46.1]])
  })
})
