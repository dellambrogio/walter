import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ANIMATED, animates, loadAnimated, loadAnimation, onAnimationChange, saveAnimated, saveAnimation } from './store'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
vi.stubGlobal('window', new EventTarget())

describe('the animation setting', () => {
  beforeEach(() => store.clear())

  it('defaults to false and persists true/false', () => {
    expect(loadAnimation()).toBe(false)
    saveAnimation(true)
    expect(loadAnimation()).toBe(true)
    saveAnimation(false)
    expect(loadAnimation()).toBe(false)
  })

  it('notifies listeners and resets to false when cleared', () => {
    const spy = vi.fn()
    const off = onAnimationChange(spy)
    saveAnimation(true)
    saveAnimation(null)
    off()
    saveAnimation(true)
    expect(spy).toHaveBeenCalledTimes(2)
    expect(loadAnimation()).toBe(true)
    saveAnimation(null)
    expect(loadAnimation()).toBe(false)
  })

  it('moves a kind only with Animate map and its own switch on', () => {
    expect(ANIMATED.every(loadAnimated)).toBe(true)
    expect(ANIMATED.some(animates)).toBe(false)
    saveAnimation(true)
    saveAnimated('birds', false)
    saveAnimated('dogs', false)
    expect(ANIMATED.filter(animates)).toEqual(['wildlife', 'transport', 'hikers', 'precipitation'])
    saveAnimation(false)
    saveAnimation(true) // the kinds' switches are kept
    expect(animates('birds')).toBe(false)
    saveAnimated('birds', true)
    saveAnimated('dogs', true)
    expect(ANIMATED.every(animates)).toBe(true)
    expect(store.has('walter.animation-off')).toBe(false)
  })

  it('tells the listeners of a kind switched', () => {
    const spy = vi.fn()
    const off = onAnimationChange(spy)
    saveAnimated('hikers', false)
    off()
    expect(spy).toHaveBeenCalledTimes(1)
  })
})
