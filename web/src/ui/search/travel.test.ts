import { expect, it } from 'vitest'
import { travelMin, travelText } from './travel'

it('reckons the way from the straight line', () => {
  expect(travelMin(0)).toBe(30)
  expect(travelMin(50)).toBe(90)
})
it('says it to the quarter of an hour', () => {
  expect(travelText(0)).toBe('30 min')
  expect(travelText(10)).toBe('45 min')
  expect(travelText(25)).toBe('1 h')
  expect(travelText(72)).toBe('2 h')
  expect(travelText(82)).toBe('2 h 15')
})
