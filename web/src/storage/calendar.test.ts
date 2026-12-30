import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadCalendar, saveCalendar } from './store'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
vi.stubGlobal('window', new EventTarget())

describe('the calendar setting', () => {
  beforeEach(() => store.clear())

  it("is Google's until another is chosen", () => {
    expect(loadCalendar()).toBe('google')
    saveCalendar('microsoft')
    expect(loadCalendar()).toBe('microsoft')
  })

  it('goes back to Google when cleared, or with an unknown value', () => {
    saveCalendar('apple')
    saveCalendar(null)
    expect(loadCalendar()).toBe('google')
    store.set('walter.calendar', 'yahoo')
    expect(loadCalendar()).toBe('google')
  })
})
