import { expect, it } from 'vitest'
import type { ClosureLine } from '../../data_providers/geoadmin/api'
import { along, closuresOnWay, inForce, lasting } from './closedWay'

const HIKE: [number, number][] = [[8, 46.5], [8.02, 46.5]] // about 1.5 km eastwards
const closed = (line: [number, number][], over: Partial<ClosureLine> = {}): ClosureLine =>
  ({ kind: 'closure', title: 'Gorge', reason: 'Rockfall', duration: 'until further notice', description: null, provider: null, url: null, file: null, line, ...over })
const ON = closed([[8.005, 46.50005], [8.01, 46.50005]])
const CROSSING = closed([[8.01, 46.49], [8.01, 46.51]])
const DAY = '2026-12-29'

it('counts a closure along the way, not one that crosses it', () => {
  expect(along(ON.line, HIKE).on).toBeCloseTo(383, -1)
  expect(along(CROSSING.line, HIKE).on).toBeLessThan(60)
  expect(closuresOnWay([ON], HIKE, DAY)).toHaveLength(1)
  expect(closuresOnWay([CROSSING], HIKE, DAY)).toEqual([])
  expect(closuresOnWay([closed([[8.01, 46.5], [8.0105, 46.5]])], HIKE, DAY)).toHaveLength(1) // a bridge, 38 m
})

it('leaves out one that is over by the day, or not yet on', () => {
  const c = closed(ON.line, { duration: '18.08.2026 – 31.03.2027' })
  expect([inForce(c, '2026-08-17'), inForce(c, DAY), inForce(c, '2027-03-31'), inForce(c, '2027-04-01')]).toEqual([false, true, true, false])
  expect(inForce(ON, DAY)).toBe(true)
  expect([lasting(c), lasting(closed([], { duration: 'Until further notice' })), lasting(closed([], { duration: null }))]).toEqual(['until 31 March 2027', 'until further notice', null])
})

it('takes the parts of a closure as one, and knows its detour', () => {
  const detour = closed([[8.005, 46.5], [8.007, 46.51], [8.01, 46.5]], { kind: 'detour' })
  const found = closuresOnWay([detour, { ...ON, title: 'Gorge I' }, { ...ON, title: 'Gorge II' }], HIKE, DAY)
  expect(found).toMatchObject([{ closure: { kind: 'closure' }, detour: true }])
  expect(closuresOnWay([ON], HIKE, DAY)[0].detour).toBe(false)
})
