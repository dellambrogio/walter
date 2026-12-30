import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { parse, stageMarks } from './stageMarks'

beforeEach(() => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  })
  vi.stubGlobal('window', new EventTarget())
})
afterEach(() => vi.unstubAllGlobals())

it('reads the stored ids: strings, each once; nothing from anything else', () => {
  expect(parse('["38.16","1.02","38.16"]')).toEqual(['38.16', '1.02'])
  expect(parse('["1.02", 7, null, ""]')).toEqual(['1.02'])
  expect(parse(null)).toEqual([])
  expect(parse('{"a":1}')).toEqual([])
  expect(parse('not json')).toEqual([])
})

it('marks, unmarks and adds, each kind on its own, and tells of each change', () => {
  const done = stageMarks('walter.done')
  const stars = stageMarks('walter.favourites')
  const changed = vi.fn()
  const stop = done.onChange(changed)
  done.set('1.02', true)
  done.set('1.02', true) // already
  expect(done.load()).toEqual(['1.02'])
  expect(done.load()).toBe(done.load())
  expect(stars.load()).toEqual([])
  expect(done.add(['1.02', '38.16'])).toBe(1)
  expect(done.add(['38.16'])).toBe(0)
  done.set('1.02', false)
  expect(done.load()).toEqual(['38.16'])
  expect(changed).toHaveBeenCalledTimes(3)
  stop()
  done.set('38.16', false)
  expect(localStorage.getItem('walter.done')).toBeNull()
  expect(changed).toHaveBeenCalledTimes(3)
})
