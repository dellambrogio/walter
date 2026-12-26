import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { addRecent, loadRecent, onRecentChange, removeRecent, type RecentSearch } from './recentSearches'

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) })
  vi.stubGlobal('window', new EventTarget())
})
afterEach(() => vi.unstubAllGlobals())

const words = (text: string): RecentSearch => ({ kind: 'words', text })
const texts = () => loadRecent().map((r) => (r.kind === 'words' ? r.text : r.kind))

it('keeps the last five, the newest first, each once', () => {
  const changed = vi.fn()
  onRecentChange(changed)
  for (const t of ['a', 'b', 'c', 'd', 'e', 'f']) addRecent(words(t))
  expect(texts()).toEqual(['f', 'e', 'd', 'c', 'b'])
  addRecent(words('C'))
  expect(texts()).toEqual(['C', 'f', 'e', 'd', 'b'])
  expect(changed).toHaveBeenCalledTimes(7)
})

it('removes one', () => {
  addRecent(words('a'))
  addRecent({ kind: 'trail', id: '7', name: 'Loipe' })
  removeRecent(words('a'))
  expect(texts()).toEqual(['trail'])
})

it('ignores odd data', () => {
  for (const odd of ['{', '{}', 'null', '[null, 1, {"kind":"place","place":{"id":"x","name":"X","kind":"Peak","center":[1]}}, {"kind":"words","text":""}]']) {
    kept.set('walter.searches', odd)
    expect(loadRecent()).toEqual([])
  }
})
