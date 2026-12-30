import { expect, it } from 'vitest'
import { doneWord, splitMarks } from './useRideMarks'

it("keeps the rides' marks apart from the hikes'", () => {
  const { hikes, rides } = splitMarks(new Set(['1.02', 'cycling.6.2', 'mtb.779', '38.16', 'skating.77']))
  expect([...hikes]).toEqual(['1.02', '38.16'])
  expect([...rides]).toEqual(['cycling.6.2', 'mtb.779', 'skating.77'])
})

it('says ridden, or skated', () => {
  expect([doneWord('cycling'), doneWord('mtb'), doneWord('skating')]).toEqual(['Ridden', 'Ridden', 'Skated'])
})
