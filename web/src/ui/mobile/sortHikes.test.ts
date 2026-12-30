import { describe, expect, it } from 'vitest'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import { sortHikes } from './sortHikes'

const hike = (id: string, time_h: number, from_name = 'A') => ({ id, time_h, from_name, route_name: id, nr: 1 }) as StageSummary
const hikes = [hike('b', 3), hike('a', 5), hike('c', 1), hike('link', 0.5, 'Verbindungsweg X')]
const ids = (list: StageSummary[]) => list.map((s) => s.id).join()

describe('sortHikes', () => {
  it('puts the best views first, those without a score after', () => expect(ids(sortHikes(hikes, 'views', { c: 40, a: 80 }, () => null))).toBe('a,c,b,link'))
  it('goes by name until the views are there', () => expect(ids(sortHikes(hikes, 'views', null, () => null))).toBe('a,b,c,link'))
  it('goes by time, both ways, the connecting paths last', () => {
    expect(ids(sortHikes(hikes, 'short', null, () => null))).toBe('c,b,a,link')
    expect(ids(sortHikes(hikes, 'long', null, () => null))).toBe('a,b,c,link')
  })
  it('puts the nearest first, those of unknown distance last', () => expect(ids(sortHikes(hikes, 'near', null, (s) => ({ a: 9, c: 20 })[s.id] ?? null))).toBe('a,c,b,link'))
})
