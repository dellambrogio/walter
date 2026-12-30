import { describe, expect, it } from 'vitest'
import { liftLink } from './lifts'

const lift = { id: 1, kind: 'cable_car' as const, name: 'Chrindi-Stockhorn', bottom_m: 1646, top_m: 2147, length_m: 1200 }
const stops = 'Chrindi_I8507259~Stockhorn_I8507260'

describe('liftLink', () => {
  it('prefers the website', () => {
    expect(liftLink({ ...lift, website: 'https://stockhorn.ch', sbb_stops: stops }, '', '2026-12-02')).toBe('https://stockhorn.ch')
  })

  it('else the trip up on sbb.ch, on the hiking day', () => {
    expect(liftLink({ ...lift, sbb_stops: stops }, '2026-12-05', '2026-12-02')).toBe(
      'https://www.sbb.ch/en?stops=Chrindi_I8507259~Stockhorn_I8507260&day=2026-12-05&time=08_00&moment=dep',
    )
    expect(liftLink({ ...lift, sbb_stops: 'Zinal (télépherique)_I8530144~Sorebois_I8530145' }, '', '2026-12-02')).toBe(
      'https://www.sbb.ch/en?stops=Zinal%20(t%C3%A9l%C3%A9pherique)_I8530144~Sorebois_I8530145',
    )
  })

  it('leaves out a past day, and has nothing without either', () => {
    expect(liftLink({ ...lift, sbb_stops: stops }, '2026-11-30', '2026-12-02')).toBe('https://www.sbb.ch/en?stops=Chrindi_I8507259~Stockhorn_I8507260')
    expect(liftLink(lift, '2026-12-05', '2026-12-02')).toBeNull()
  })
})
