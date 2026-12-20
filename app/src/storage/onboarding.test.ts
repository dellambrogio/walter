import { beforeEach, describe, expect, it, vi } from 'vitest'
import { finishOnboarding, markOnboarding, onboardingDue } from './onboarding'
import { upgradeStore } from './version'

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

const plain = new URLSearchParams('')

describe('the Welcome panel', () => {
  beforeEach(() => store.clear())

  it('is due on a first visit, until closed', () => {
    markOnboarding(upgradeStore().previous)
    expect(onboardingDue(plain)).toBe(true)
    markOnboarding(upgradeStore().previous) // the next visit
    expect(onboardingDue(plain)).toBe(true)
    finishOnboarding()
    expect(onboardingDue(plain)).toBe(false)
    markOnboarding(upgradeStore().previous)
    expect(onboardingDue(plain)).toBe(false)
  })

  it('is not shown to someone who used Walter before it', () => {
    store.set('walter.origin', JSON.stringify({ name: 'Bern', lon: 7.4, lat: 46.9 })) // from before versions were kept
    markOnboarding(upgradeStore().previous)
    expect(onboardingDue(plain)).toBe(false)
    store.clear()
    store.set('walter.version', '0.1.0')
    markOnboarding(upgradeStore().previous)
    expect(onboardingDue(plain)).toBe(false)
  })

  it('waits while a link opens a stage, a route or a hike', () => {
    markOnboarding(null)
    for (const link of ['stage=1.02', 'route=1', 'hike=7.9,46.6/8,46.6']) expect(onboardingDue(new URLSearchParams(link))).toBe(false)
    expect(onboardingDue(new URLSearchParams('activity=winter&map=11/46.6/8.1'))).toBe(true)
  })
})
