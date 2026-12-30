import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { loadPresets, onPresetsChange, removePreset, savePreset } from './filterPresets'

const kept = new Map<string, string>()
const storage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) }
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('window', new EventTarget())
})
afterEach(() => vi.unstubAllGlobals())

it('keeps presets in order, a name again in the place of the old one, per kind', () => {
  const changed = vi.fn()
  onPresetsChange(changed)
  savePreset({ for: 'hikes', name: ' Sunday ', filters: 'km=5-15' })
  savePreset({ for: 'trails', name: 'Sunday', filters: 'tkm=0-5' })
  savePreset({ for: 'hikes', name: 'Long', filters: 'km=20-35' })
  expect(savePreset({ for: 'hikes', name: 'sunday', filters: 'km=1-2' })).toBe(true)
  expect(loadPresets().map((p) => [p.for, p.name, p.filters])).toEqual([['hikes', 'sunday', 'km=1-2'], ['trails', 'Sunday', 'tkm=0-5'], ['hikes', 'Long', 'km=20-35']])
  expect(changed).toHaveBeenCalledTimes(4)
  removePreset('hikes', 'Sunday')
  expect(loadPresets().map((p) => p.name)).toEqual(['Sunday', 'Long'])
})

it('drops what isn’t a preset', () => {
  kept.set('walter.presets', '[{"for":"hikes","name":"A","filters":""},{"for":"x","name":"B","filters":""},{"name":1},null]')
  expect(loadPresets().map((p) => p.name)).toEqual(['A'])
  kept.set('walter.presets', '{oops')
  expect(loadPresets()).toEqual([])
})

it('says when the browser didn’t keep it', () => {
  vi.stubGlobal('localStorage', { ...storage, setItem: () => { throw new Error('full') } })
  expect(savePreset({ for: 'hikes', name: 'A', filters: '' })).toBe(false)
})
