import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearCustomPresets, deleteCustomPresetData, loadCustomPresets, saveCustomPresets } from './customPresets'
import { BUILT_IN, copyPreset, removeItem } from './presets'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

describe('custom presets in storage', () => {
  beforeEach(() => store.clear())

  it('keeps them as they were left', () => {
    const a = removeItem(copyPreset(BUILT_IN[0], BUILT_IN), 'webcams')
    const b = copyPreset(BUILT_IN[1], [...BUILT_IN, a])
    saveCustomPresets([a, b])
    expect(loadCustomPresets()).toEqual([a, b])
  })

  it('starts without any, also when the stored ones are broken', () => {
    expect(loadCustomPresets()).toEqual([])
    store.set('walter.presets', '{not json')
    expect(loadCustomPresets()).toEqual([])
    store.set('walter.presets', JSON.stringify([{ id: 'c-1', name: 'Ok', dock: [] }, 42, { id: 'c-1', name: 'Twin', dock: [] }]))
    expect(loadCustomPresets().map((m) => m.name)).toEqual(['Ok'])
  })

  it('forgets a deleted preset\'s layers, and everything on Delete my data', () => {
    const a = copyPreset(BUILT_IN[0], BUILT_IN)
    saveCustomPresets([a])
    store.set(`walter.layers.${a.id}`, '{}')
    store.set('walter.layers', '{}') // summer's stay
    deleteCustomPresetData(a.id)
    expect(store.has(`walter.layers.${a.id}`)).toBe(false)
    store.set(`walter.layers.${a.id}`, '{}')
    clearCustomPresets()
    expect([...store.keys()]).toEqual(['walter.layers'])
  })
})
