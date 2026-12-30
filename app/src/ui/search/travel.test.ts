import { expect, it } from 'vitest'
import { travelMin, travelText } from './travel'

it('reckons the way from the straight line', () => {
  expect(travelMin(0)).toBe(30)
  expect(travelMin(50)).toBe(90)
})
it('says it to the quarter of an hour', () => {
  expect(travelText(0)).toBe('about 30 min away')
  expect(travelText(10)).toBe('about 45 min away')
  expect(travelText(25)).toBe('about 1 h away')
  expect(travelText(72)).toBe('about 2 h away')
  expect(travelText(82)).toBe('about 2 h 15 away')
})
