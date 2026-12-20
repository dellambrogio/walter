import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearCustomActivities, deleteCustomActivityData, loadCustomActivities, saveCustomActivities } from './customActivities'
import { BUILT_IN, copyActivity, removeItem } from './activities'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

describe('custom activities in storage', () => {
  beforeEach(() => store.clear())

  it('keeps them as they were left', () => {
    const a = removeItem(copyActivity(BUILT_IN[0], BUILT_IN), 'webcams')
    const b = copyActivity(BUILT_IN[1], [...BUILT_IN, a])
    saveCustomActivities([a, b])
    expect(loadCustomActivities()).toEqual([a, b])
  })

  it('starts without any, also when the stored ones are broken', () => {
    expect(loadCustomActivities()).toEqual([])
    store.set('walter.activities', '{not json')
    expect(loadCustomActivities()).toEqual([])
    store.set('walter.activities', JSON.stringify([{ id: 'c-1', name: 'Ok', dock: [] }, 42, { id: 'c-1', name: 'Twin', dock: [] }]))
    expect(loadCustomActivities().map((m) => m.name)).toEqual(['Ok'])
  })

  it('forgets a deleted activity\'s layers, and everything on Delete my data', () => {
    const a = copyActivity(BUILT_IN[0], BUILT_IN)
    saveCustomActivities([a])
    store.set(`walter.layers.${a.id}`, '{}')
    store.set('walter.layers.hiking', '{}') // Hiking's stay
    deleteCustomActivityData(a.id)
    expect(store.has(`walter.layers.${a.id}`)).toBe(false)
    store.set(`walter.layers.${a.id}`, '{}')
    clearCustomActivities()
    expect([...store.keys()]).toEqual(['walter.layers.hiking'])
  })
})
