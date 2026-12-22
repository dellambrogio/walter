import { expect, test } from 'vitest'
import { allowOverlap } from './declutter'

test('flat, every point symbol shows', () => {
  for (const id of ['webcams', 'huts', 'stops']) expect(allowOverlap(id, false)).toBe(true)
})

test('in 3D the colliding symbols give way, the webcams only zoomed out', () => {
  expect(allowOverlap('huts', true)).toBe(false)
  expect(allowOverlap('webcams', true)).toEqual(['step', ['zoom'], false, 10, true])
})
