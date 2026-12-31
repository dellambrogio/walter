import { expect, it } from 'vitest'
import { phoneMay } from './able3d'

it('a phone makes 3D pictures when it is strong enough and on a quick connection', () => {
  expect(phoneMay({ deviceMemory: 8, hardwareConcurrency: 8, connection: { effectiveType: '4g' } })).toBe(true)
  expect(phoneMay({ hardwareConcurrency: 6 })).toBe(true) // Safari says no more
  expect(phoneMay({ deviceMemory: 2, hardwareConcurrency: 8 })).toBe(false)
  expect(phoneMay({ deviceMemory: 8, hardwareConcurrency: 2 })).toBe(false)
  expect(phoneMay({ connection: { effectiveType: '3g' } })).toBe(false)
})
