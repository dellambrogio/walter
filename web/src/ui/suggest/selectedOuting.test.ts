import { describe, expect, it } from 'vitest'
import type { PlannedWay } from '../../selection/plannedWay'
import type { Outing } from './outing'
import { selectedOuting } from './selectedOuting'

const way = (more: Partial<PlannedWay> = {}) =>
  ({ id: '1.02', what: 'hike', name: 'A → B', back: false, mine: false, line: [[7.4, 46.9], [7.5, 47]], pieces: [], bbox: [7.4, 46.9, 7.5, 47], color: '#123456', onSnow: false, elevations: null, range: null,
    outing: { from_name: 'B', to_name: 'A', km: 9, ascent: 100, descent: 300, time_h: 3 }, ...more }) as unknown as PlannedWay
const listed = { id: '1.02', from_name: 'A', to_name: 'B', ascent: 300, descent: 100, technique: 'easy' } as Outing

describe('the selected one in the list', () => {
  it('is the list\'s own', () => expect(selectedOuting(way(), [listed])).toBe(listed))
  it('goes the way round it is selected', () =>
    expect(selectedOuting(way({ back: true }), [listed])).toMatchObject({ from_name: 'B', to_name: 'A', ascent: 100, descent: 300, technique: 'easy' }))
  it('is told by its plan when the list has not got it', () =>
    expect(selectedOuting(way({ id: 'hike:5', mine: true, name: 'My walk' }), [listed])).toMatchObject({ route_name: 'My walk', what: 'My Hikes', km: 9 }))
})
