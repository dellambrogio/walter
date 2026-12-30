import { expect, it } from 'vitest'
import { copyDue } from './copied'

it('asks for a copy from three hikes', () => {
  expect(copyDue([1, 2], [])).toBe(0)
  expect(copyDue([1, 2, 3], [])).toBe(3)
})
it('asks again only for five more', () => {
  expect(copyDue([1, 2, 3], ['1', '2', '3'])).toBe(0)
  expect(copyDue([1, 2, 3, 4, 5, 6, 7], ['1', '2', '3'])).toBe(0)
  expect(copyDue([2, 3, 4, 5, 6, 7, 8], ['1', '2', '3'])).toBe(5) // one copied since deleted
})
