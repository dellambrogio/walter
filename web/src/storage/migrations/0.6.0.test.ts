import { beforeEach, describe, expect, it, vi } from 'vitest'
import { migration_0_6_0 } from './0.6.0'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

const MINE = JSON.stringify([{ id: 'c-1', name: 'Ticino walks', custom: true, dock: [] }])

describe('migration 0.6.0', () => {
  beforeEach(() => store.clear())

  it('moves the mode in use and the custom modes to the presets\' keys, the layers left alone', () => {
    store.set('walter.mode', 'c-1')
    store.set('walter.modes', MINE)
    store.set('walter.layers.c-1', '{"base":"light"}')
    migration_0_6_0.run()
    expect([...store.keys()].sort()).toEqual(['walter.layers.c-1', 'walter.preset', 'walter.presets'])
    expect(store.get('walter.preset')).toBe('c-1')
    expect(store.get('walter.presets')).toBe(MINE)
  })

  it('is safe to run twice, and a new key already there wins', () => {
    store.set('walter.mode', 'winter')
    store.set('walter.preset', 'xcski')
    migration_0_6_0.run()
    migration_0_6_0.run()
    expect(store.get('walter.preset')).toBe('xcski')
    expect(store.has('walter.mode')).toBe(false)
  })

  it('does nothing on a browser without modes', () => {
    migration_0_6_0.run()
    expect(store.size).toBe(0)
  })
})
