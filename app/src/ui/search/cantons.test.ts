import { describe, expect, it } from 'vitest'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import { ABROAD, groupByCanton } from './cantons'

const stage = (id: string, canton: string | null) => ({ id, canton }) as StageSummary

describe('groupByCanton', () => {
  it('groups by canton, the cantons by name, abroad last, each keeping the order', () => {
    const groups = groupByCanton([stage('a', 'VS'), stage('b', null), stage('c', 'BE'), stage('d', 'VS'), stage('e', 'GE')])
    expect(groups.map((g) => g.name)).toEqual(['Bern', 'Geneva', 'Valais', ABROAD])
    expect(groups[2].stages.map((s) => s.id)).toEqual(['a', 'd'])
  })
})
