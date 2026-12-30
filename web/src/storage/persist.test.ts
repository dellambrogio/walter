import { afterEach, expect, it, vi } from 'vitest'
import { keepStorage } from './persist'

afterEach(() => vi.unstubAllGlobals())

it('asks the browser to keep the storage, once', async () => {
  const persist = vi.fn(async () => true)
  vi.stubGlobal('navigator', { storage: { persisted: async () => false, persist } })
  expect(await keepStorage()).toBe(true)
  expect(persist).toHaveBeenCalledOnce()
  vi.stubGlobal('navigator', { storage: { persisted: async () => true, persist } })
  expect(await keepStorage()).toBe(true)
  expect(persist).toHaveBeenCalledOnce()
})

it('breaks nothing where it is not offered or fails', async () => {
  vi.stubGlobal('navigator', {})
  expect(await keepStorage()).toBe(false)
  vi.stubGlobal('navigator', { storage: { persisted: async () => false, persist: async () => Promise.reject(new Error('no')) } })
  expect(await keepStorage()).toBe(false)
})
