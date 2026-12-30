import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadTheme, saveTheme } from './store'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
vi.stubGlobal('window', new EventTarget())

describe('the interface theme', () => {
  beforeEach(() => store.clear())

  it("is the system's until another is chosen, and again once it's picked back", () => {
    expect(loadTheme()).toBe('system')
    saveTheme('dark')
    expect(loadTheme()).toBe('dark')
    saveTheme('system')
    expect(loadTheme()).toBe('system')
    expect(store.size).toBe(0)
  })

  it("is the system's with an unknown value", () => {
    store.set('walter.theme', 'sepia')
    expect(loadTheme()).toBe('system')
  })
})
