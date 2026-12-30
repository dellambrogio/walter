import { beforeEach, describe, expect, it, vi } from 'vitest'
import { migration_0_2_0 } from './0.2.0'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
const modes = () => JSON.parse(store.get('walter.modes')!)

// A copy of Summer as 0.1.0 kept it, with a folder of its own and the Services folder renamed
const OLD = {
  id: 'c-1', name: 'Ticino walks', custom: true, icon: 'sun:violet', baseMap: 'light',
  capabilities: ['relief', 'national', 'weather', 'lifts', 'huts', 'mountainhuts', 'hotels', 'copy'],
  dock: [
    { stack: 'day', items: [] },
    { stack: 'base', items: ['relief'] },
    { stack: 'f-abc', label: 'Favourites', icon: 'heart:pink', items: ['hotels', 'national'] },
    { stack: 'services', label: 'Stuff', items: ['weather', 'lifts', 'huts', 'nope'] },
    { stack: 'places', items: ['mountainhuts'] },
  ],
}

describe('migration 0.2.0', () => {
  beforeEach(() => store.clear())

  it('rebuilds a custom mode\'s folders from the categories, keeping the rest of it', () => {
    store.set('walter.modes', JSON.stringify([OLD]))
    migration_0_2_0.run()
    expect(modes()).toEqual([{
      id: 'c-1', name: 'Ticino walks', custom: true, icon: 'sun:violet', baseMap: 'light',
      capabilities: ['relief', 'national', 'weather', 'lifts', 'huts', 'mountainhuts', 'hotels', 'copy'],
      dock: [
        { stack: 'day', items: [] },
        { stack: 'base', items: ['relief'] },
        { stack: 'hikes', items: ['national'] },
        { stack: 'conditions', items: ['weather'] },
        { stack: 'transport', items: ['lifts'] },
        { stack: 'stay', items: ['huts', 'mountainhuts', 'hotels'] },
      ],
    }])
  })

  it('is safe to run twice', () => {
    store.set('walter.modes', JSON.stringify([OLD]))
    migration_0_2_0.run()
    const once = store.get('walter.modes')
    migration_0_2_0.run()
    expect(store.get('walter.modes')).toBe(once)
  })

  it('leaves odd data alone, and does nothing without modes', () => {
    migration_0_2_0.run()
    expect(store.has('walter.modes')).toBe(false)
    store.set('walter.modes', '{broken')
    migration_0_2_0.run()
    expect(store.get('walter.modes')).toBe('{broken')
    store.set('walter.modes', JSON.stringify([null, { id: 'c-2' }, 'x']))
    migration_0_2_0.run()
    expect(modes()).toEqual([null, { id: 'c-2' }, 'x'])
  })
})
