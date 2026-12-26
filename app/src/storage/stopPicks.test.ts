import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { addStopPicks, drawnEnds, loadStopPicks, onStopPicksChange, pickStop, stageEnds, stopPicks } from './stopPicks'

beforeEach(() => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) })
  vi.stubGlobal('window', new EventTarget())
})
afterEach(() => vi.unstubAllGlobals())

it("keeps a stage's pick at its end, whichever way it's walked", () => {
  const changed = vi.fn()
  onStopPicksChange(changed)
  pickStop([stageEnds('1.11', false).end], '85')
  expect(changed).toHaveBeenCalledOnce()
  expect(loadStopPicks()[stageEnds('1.11', true).start]).toBe('85')
  expect(loadStopPicks()[stageEnds('1.11', true).end]).toBeUndefined()
})

it("keeps a drawn hike's pick by where its end is", () => {
  pickStop([drawnEnds([7.9, 46.6], [8, 46.7]).start], '85')
  expect(loadStopPicks()[drawnEnds([7.9000001, 46.6], [9, 46.9]).start]).toBe('85') // the other end moved
  expect(loadStopPicks()[drawnEnds([7.91, 46.6], [8, 46.7]).start]).toBeUndefined()
})

it('adds an imported file\'s, those here first, and nothing from odd data', () => {
  pickStop(['a'], '1')
  addStopPicks(stopPicks({ a: '2', b: '3', c: 4 }))
  expect(loadStopPicks()).toEqual({ a: '1', b: '3' })
  for (const odd of [undefined, null, 'x', ['1']]) expect(stopPicks(odd)).toEqual({})
})
