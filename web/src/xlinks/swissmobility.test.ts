import { expect, it } from 'vitest'
import { ridePage } from './swissmobility'

it('gives a ride’s page', () => {
  expect(ridePage('mtb', '1')).toBe('https://schweizmobil.ch/en/mountainbiking-in-switzerland/route-1')
})
