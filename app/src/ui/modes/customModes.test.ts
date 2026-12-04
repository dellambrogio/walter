import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearCustomModes, deleteCustomModeData, loadCustomModes, saveCustomModes } from './customModes'
import { BUILT_IN, copyMode, removeItem } from './modes'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

describe('custom modes in storage', () => {
  beforeEach(() => store.clear())

  it('keeps them as they were left', () => {
    const a = removeItem(copyMode(BUILT_IN[0], BUILT_IN), 'webcams')
    const b = copyMode(BUILT_IN[1], [...BUILT_IN, a])
    saveCustomModes([a, b])
    expect(loadCustomModes()).toEqual([a, b])
  })

  it('starts without any, also when the stored ones are broken', () => {
    expect(loadCustomModes()).toEqual([])
    store.set('walter.modes', '{not json')
    expect(loadCustomModes()).toEqual([])
    store.set('walter.modes', JSON.stringify([{ id: 'c-1', name: 'Ok', dock: [] }, 42, { id: 'c-1', name: 'Twin', dock: [] }]))
    expect(loadCustomModes().map((m) => m.name)).toEqual(['Ok'])
  })

  it('forgets a deleted mode\'s layers, and everything on Delete my data', () => {
    const a = copyMode(BUILT_IN[0], BUILT_IN)
    saveCustomModes([a])
    store.set(`walter.layers.${a.id}`, '{}')
    store.set('walter.layers', '{}') // summer's stay
    deleteCustomModeData(a.id)
    expect(store.has(`walter.layers.${a.id}`)).toBe(false)
    store.set(`walter.layers.${a.id}`, '{}')
    clearCustomModes()
    expect([...store.keys()]).toEqual(['walter.layers'])
  })
})
