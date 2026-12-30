import { expect, it } from 'vitest'
import type { OnWay } from '../route/closedWay'
import { closuresCount, rideClosures } from './closedRide'

const on = (title: string, kind: 'closure' | 'detour', detour = false, reason = 'Other'): OnWay =>
  ({ closure: { kind, route: true, title, reason, duration: '01.12.2026 – 30.04.2027', description: null, provider: null, url: null, file: null }, detour })

it('says what is closed, with no way around first', () => {
  const found = rideClosures([on('Kloten', 'closure', true), on('Susten', 'detour'), on('Furka', 'closure', false, 'Winter closure of mountain pass')])
  expect(found.map((c) => c.text)).toEqual([
    'Closed: Furka (winter closure of mountain pass, until 30 April 2027)',
    'Closed, with a detour: Kloten (until 30 April 2027)',
    'Detour: Susten (until 30 April 2027)',
  ])
  expect(found.map((c) => c.bad)).toEqual([true, false, false])
  expect(closuresCount(found)).toBe('2 closures and 1 detour on the way')
  expect(closuresCount(found.slice(2))).toBe('1 detour on the way')
})
