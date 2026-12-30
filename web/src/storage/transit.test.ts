import { beforeEach, expect, it, vi } from 'vitest'
import { loadNoTransit, onNoTransitChange, saveNoTransit } from './store'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
vi.stubGlobal('window', new EventTarget())

beforeEach(() => store.clear())

it('plans with public transport until it is turned off, and says when that changes', () => {
  const changed = vi.fn()
  const stop = onNoTransitChange(changed)
  expect(loadNoTransit()).toBe(false)
  saveNoTransit(true)
  expect(loadNoTransit()).toBe(true)
  saveNoTransit(false)
  expect(loadNoTransit()).toBe(false)
  expect(store.size).toBe(0)
  stop()
  saveNoTransit(true)
  expect(changed).toHaveBeenCalledTimes(2)
})
