import { expect, it, vi } from 'vitest'
import { markSuggested, suggestDue } from './suggested'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) })

it('the good hikes come once a day, and not over what a link opens', () => {
  const plain = new URLSearchParams('map=7/46.8/8.2&base=light')
  expect(suggestDue(plain, '2026-12-29')).toBe(true)
  expect(suggestDue(new URLSearchParams('stage=1.11'), '2026-12-29')).toBe(false)
  expect(suggestDue(new URLSearchParams('ride=cycling.1'), '2026-12-29')).toBe(false)
  markSuggested('2026-12-29')
  expect(suggestDue(plain, '2026-12-29')).toBe(false)
  expect(suggestDue(plain, '2026-12-30')).toBe(true)
})
