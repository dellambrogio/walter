import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadAnimation, onAnimationChange, saveAnimation } from './store'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
vi.stubGlobal('window', new EventTarget())

describe('the animation setting', () => {
  beforeEach(() => store.clear())

  it('defaults to true and persists true/false', () => {
    expect(loadAnimation()).toBe(true)
    saveAnimation(true)
    expect(loadAnimation()).toBe(true)
    saveAnimation(false)
    expect(loadAnimation()).toBe(false)
  })

  it('notifies listeners and resets to true when cleared', () => {
    const spy = vi.fn()
    const off = onAnimationChange(spy)
    saveAnimation(false)
    saveAnimation(null)
    off()
    saveAnimation(false)
    expect(spy).toHaveBeenCalledTimes(2)
    expect(loadAnimation()).toBe(false)
    saveAnimation(null)
    expect(loadAnimation()).toBe(true)
  })
})
