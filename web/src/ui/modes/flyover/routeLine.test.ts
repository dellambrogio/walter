import { describe, expect, it } from 'vitest'
import type { Ride } from '../../../data_providers/openstreetmap/api'
import { rideRoute } from './routeLine'
import { buildTimeline } from './timeline'

const along = { from: 'A', to: 'B', km: 32, ascent: 500, descent: 500, line: [[8, 47], [8.2, 47], [8.4, 47]], profile: { step_m: 15_170, elevations: [500, 1000, 500] } }

describe('the flyover of a cycling route', () => {
  const ride = { name: 'Route', ...along } as unknown as Ride

  it('goes at a rider’s pace: slower uphill, downhill as on the flat', () => {
    const route = rideRoute('cycling.1', 'cycling', ride, null)!
    expect(route.key).toBe('ride:cycling.1')
    expect(route.line.map((p) => Math.round((p[2] ?? 0) / 10) * 10)).toEqual([500, 1000, 500])
    const { start, end, parts } = buildTimeline({ ...route, plan: null, day: '2026-12-30' })!
    expect([start, end]).toEqual([540, 540 + 180]) // 2 h of way, 1 h of climb
    const [a, b, c] = parts[0].times
    expect((b - a) / (c - b)).toBeCloseTo(2.05, 1)
  })

  it('is a stage’s, not a whole route’s in stages', () => {
    const stage = { nr: 1, ...along }
    const staged = { ...ride, stages: [stage] } as unknown as Ride
    expect(rideRoute('cycling.1', 'cycling', staged, null)).toBeNull()
    expect(rideRoute('cycling.1.1', 'cycling', staged, staged.stages![0])?.line).toHaveLength(3)
  })
})
