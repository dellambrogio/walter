import { beforeEach, describe, expect, it, vi } from 'vitest'
import { migration_0_6_0 } from './0.6.0'
import { migration_0_8_0 } from './0.8.0'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

const MINE = JSON.stringify([{ id: 'c-1', name: 'Ticino walks', custom: true, dock: [] }])

describe('migration 0.8.0', () => {
  beforeEach(() => store.clear())

  it("moves the preset in use and the custom presets to the activities' keys, the layers left alone", () => {
    store.set('walter.preset', 'c-1')
    store.set('walter.presets', MINE)
    store.set('walter.layers.c-1', '{"base":"light"}')
    migration_0_8_0.run()
    expect([...store.keys()].sort()).toEqual(['walter.activities', 'walter.activity', 'walter.layers.c-1'])
    expect(store.get('walter.activity')).toBe('c-1')
    expect(store.get('walter.activities')).toBe(MINE)
  })

  it('is safe to run twice, and a new key already there wins', () => {
    store.set('walter.preset', 'winter')
    store.set('walter.activity', 'xcski')
    migration_0_8_0.run()
    migration_0_8_0.run()
    expect(store.get('walter.activity')).toBe('xcski')
    expect(store.has('walter.preset')).toBe(false)
  })

  it('brings the modes from before 0.6.0 all the way to activities', () => {
    store.set('walter.mode', 'winter')
    store.set('walter.modes', MINE)
    migration_0_6_0.run()
    migration_0_8_0.run()
    expect([...store.keys()].sort()).toEqual(['walter.activities', 'walter.activity'])
    expect(store.get('walter.activity')).toBe('winter-hiking')
  })

  it("gives Hiking and Winter hiking their new ids, the one in use and their layers", () => {
    store.set('walter.preset', 'summer')
    store.set('walter.layers', '{"base":"aerial"}')
    store.set('walter.layers.winter', '{"base":"winter"}')
    store.set('walter.layers.xcski', '{"base":"grey"}')
    migration_0_8_0.run()
    expect([...store.keys()].sort()).toEqual(['walter.activity', 'walter.layers.hiking', 'walter.layers.winter-hiking', 'walter.layers.xcski'])
    expect(store.get('walter.activity')).toBe('hiking')
    expect(store.get('walter.layers.hiking')).toBe('{"base":"aerial"}')
    expect(store.get('walter.layers.winter-hiking')).toBe('{"base":"winter"}')
    store.set('walter.activity', 'winter')
    migration_0_8_0.run()
    expect(store.get('walter.activity')).toBe('winter-hiking')
  })

  it('does nothing on a browser without presets', () => {
    migration_0_8_0.run()
    expect(store.size).toBe(0)
  })
})
