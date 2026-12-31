import { expect, test, vi } from 'vitest'
import { foldCard, onFoldCard } from './wholeCard'

test('only a card that is whole is folded, the last one opened', () => {
  expect(foldCard()).toBe(false)
  const [first, second] = [vi.fn(), vi.fn()]
  const offFirst = onFoldCard(first)
  const offSecond = onFoldCard(second)
  offFirst() // gone after the other one came: it doesn't take it along
  expect(foldCard()).toBe(true)
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledOnce()
  offSecond()
  expect(foldCard()).toBe(false)
})
