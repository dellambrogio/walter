import { describe, expect, it } from 'vitest'
import type { Leg, Mode, Trip } from '../../data_providers/sbb/api'
import { legName, rideKinds, rideLines } from './legs'

const leg = (mode: Mode, operator?: string): Leg => ({ mode, line: null, from: 'A', to: 'B', depart: '08:00', arrive: '09:00', operator })
const trip = (...legs: Leg[]) => ({ legs }) as Trip

describe('rideKinds', () => {
  it('has each once, in order, without the walks', () => {
    expect(rideKinds(trip(leg('RAIL', 'SBB'), leg('WALK'), leg('RAIL', 'SBB'), leg('BUS', 'PAG'), leg('LIFT', 'StSS')))).toEqual(['SBB', 'PostBus', 'lift'])
  })
  it("has the SBB's logo for every train, PostBus's only for its own buses", () => {
    expect(rideKinds(trip(leg('RAIL', 'BOB'), leg('RAIL', 'SBB'), leg('BUS', 'AAGS'), leg('EV', 'SBB')))).toEqual(['SBB', 'bus'])
  })
  it('has the lines with their numbers, but not a lift’s', () => {
    const [train, lift] = [{ ...leg('RAIL'), line: 'S 3' }, { ...leg('CABLE_CAR'), line: '2562' }]
    expect(rideLines(trip(train, leg('WALK'), lift))).toEqual([{ kind: 'SBB', line: 'S 3' }, { kind: 'lift', line: '' }])
  })
  it('names a lift of no known kind', () => {
    expect(legName(leg('LIFT'))).toBe('Lift')
  })
})
