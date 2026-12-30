import { describe, expect, it } from 'vitest'
import { readKept } from './usePlannedHike'

const kept = { id: '1.05', back: true, step: 2, day: '2026-12-31' }

describe('readKept', () => {
  it('gives back what was kept', () => expect(readKept(JSON.stringify(kept), '2026-12-30')).toEqual(kept))
  it('asks for the day again once it has gone by', () => expect(readKept(JSON.stringify(kept), '2027-01-01')).toEqual({ ...kept, step: 0 }))
  it('takes nothing broken', () => {
    expect(readKept(null, '2026-12-30')).toBeNull()
    expect(readKept('{', '2026-12-30')).toBeNull()
    expect(readKept('{"id":5}', '2026-12-30')).toBeNull()
    expect(readKept(JSON.stringify({ ...kept, step: 9 }), '2026-12-30')?.step).toBe(0)
  })
})
