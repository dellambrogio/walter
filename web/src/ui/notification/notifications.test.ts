import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { hold, notify, readMs, release, shown } from './notifications'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  vi.runAllTimers()
  vi.useRealTimers()
})

test('one that passes goes over the one that holds, which is back afterwards', () => {
  hold('season', { text: 'It’s winter' })
  notify('Link copied')
  expect(shown()?.text).toBe('Link copied')
  vi.advanceTimersByTime(readMs('Link copied'))
  expect(shown()?.text).toBe('It’s winter')
  release('season')
  expect(shown()).toBeNull()
})

test('a second one takes the first one’s place, for its whole time', () => {
  notify('one')
  vi.advanceTimersByTime(readMs('one') - 1)
  notify('two')
  vi.advanceTimersByTime(readMs('two') - 1)
  expect(shown()?.text).toBe('two')
  vi.advanceTimersByTime(1)
  expect(shown()).toBeNull()
})

test('its × closes it', () => {
  notify('Link copied')
  shown()!.close!.run()
  expect(shown()).toBeNull()
})

test('of those that hold the last to come shows, also when an earlier one changes', () => {
  hold('shell', { text: '5 hikes' })
  hold('panorama', { text: 'Tap' })
  hold('shell', { text: '6 hikes' })
  expect(shown()?.text).toBe('Tap')
  release('panorama')
  expect(shown()?.text).toBe('6 hikes')
  release('shell')
})

test('the longer the text, the longer it stays, between 3 and 9 s', () => {
  expect(readMs('Hi')).toBe(3000)
  expect(readMs('x'.repeat(50))).toBe(5500)
  expect(readMs('x'.repeat(500))).toBe(9000)
})
