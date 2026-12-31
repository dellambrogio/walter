import { expect, it } from 'vitest'
import { fitShare, readShare, USUAL } from './split'

it('leaves room for the list and for the details', () => {
  expect(fitShare(0.5, 800)).toBe(0.5)
  expect(fitShare(0, 800) * 800).toBeCloseTo(150)
  expect((1 - fitShare(1, 800)) * 800).toBeCloseTo(190)
  expect(fitShare(0.9, 300)).toBe(USUAL) // no room for both
})

it('starts as usual with nothing kept, or nonsense', () => {
  expect([null, '', 'x', '0', '1', '7'].map(readShare)).toEqual(Array(6).fill(USUAL))
  expect(readShare('0.6')).toBe(0.6)
})
