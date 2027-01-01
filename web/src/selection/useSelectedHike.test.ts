import { describe, expect, it } from 'vitest'
import { nextLabel, nextStep, readKept } from './useSelectedHike'

const kept = { id: '1.05', of: 'hikes', where: 'hikes', back: true, at: 2, day: '2026-12-31' }

describe('readKept', () => {
  it('gives back what was kept', () => expect(readKept(JSON.stringify(kept), '2026-12-30')).toEqual(kept))
  it('knows a hike kept from before there were rides', () => expect(readKept('{"id":"1.05","back":false,"step":0,"day":"2026-12-31"}', '2026-12-30')).toMatchObject({ of: 'hikes', where: 'hikes' }))
  it('asks for the day again once it has gone by', () => expect(readKept(JSON.stringify(kept), '2027-01-01')).toEqual({ ...kept, at: 1, day: '' }))
  it('knows the steps from before Where', () => {
    const before = (step: number) => readKept(JSON.stringify({ ...kept, at: undefined, step }), '2026-12-30')?.at
    expect([0, 1, 2, 3].map(before)).toEqual([1, 2, 3, 3])
    expect(readKept(JSON.stringify({ ...kept, at: undefined, step: 0 }), '2026-12-30')?.day).toBe('') // not picked then
  })
  it('takes nothing broken', () => {
    expect(readKept(null, '2026-12-30')).toBeNull()
    expect(readKept('{', '2026-12-30')).toBeNull()
    expect(readKept('{"id":5}', '2026-12-30')).toBeNull()
    expect(readKept(JSON.stringify({ ...kept, at: 9 }), '2026-12-30')?.at).toBe(1)
  })
})

describe('what comes next', () => {
  it('is the day, without one', () => expect([nextStep(''), nextLabel('')]).toEqual([1, 'Choose a day']))
  it('is the travel, with one', () => expect([nextStep('2027-01-03'), nextLabel('2027-01-03')]).toEqual([2, 'Plan for Sun 3 Jan']))
})
