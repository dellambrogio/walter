import { beforeEach, describe, expect, it, vi } from 'vitest'
import { migration_0_7_5 } from './0.7.5'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

const CHOICE = JSON.stringify({ base: 'light', layers: false })

describe('migration 0.7.5', () => {
  beforeEach(() => store.clear())

  it("moves the portal's base map and layers to the panorama's key", () => {
    store.set('walter.portal', CHOICE)
    migration_0_7_5.run()
    expect([...store.keys()]).toEqual(['walter.panorama'])
    expect(store.get('walter.panorama')).toBe(CHOICE)
  })

  it('is safe to run twice, and a new key already there wins', () => {
    store.set('walter.portal', CHOICE)
    store.set('walter.panorama', '{"base":"aerial","layers":true}')
    migration_0_7_5.run()
    migration_0_7_5.run()
    expect(store.get('walter.panorama')).toBe('{"base":"aerial","layers":true}')
    expect(store.has('walter.portal')).toBe(false)
  })

  it('does nothing on a browser without a portal choice', () => {
    migration_0_7_5.run()
    expect(store.size).toBe(0)
  })
})
