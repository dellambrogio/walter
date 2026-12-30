import { beforeEach, describe, expect, it, vi } from 'vitest'
import { migration_0_8_0_reset } from './0.8.0-reset'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size
  },
})

describe('migration 0.8.0, the reset', () => {
  beforeEach(() => store.clear())

  it("deletes every walter key, and only Walter's, and makes the Welcome due", () => {
    for (const k of ['walter.origin', 'walter.favourites', 'walter.activity', 'walter.activities', 'walter.layers.hiking', 'walter.version'])
      store.set(k, '{}')
    store.set('other-app', 'x')
    store.set('walterish', 'x')
    migration_0_8_0_reset.run()
    expect([...store.keys()]).toEqual(['other-app', 'walterish', 'walter.onboarding'])
    expect(store.get('walter.onboarding')).toBe('due')
  })

  it('is safe to run twice', () => {
    store.set('walter.origin', '{}')
    migration_0_8_0_reset.run()
    migration_0_8_0_reset.run()
    expect([...store.keys()]).toEqual(['walter.onboarding'])
  })
})
