import { expect, it } from 'vitest'
import { seasonOffer } from './season'

const [winter, summer] = [new Date(2026, 11, 30), new Date(2026, 6, 1)]

it('offers the season’s hiking, in both directions', () => {
  expect(seasonOffer({ id: 'hiking' }, winter, null)?.id).toBe('winter-hiking')
  expect(seasonOffer({ id: 'winter-hiking' }, summer, null)?.id).toBe('hiking')
})
it('stays quiet in season, in another sport, and once turned down', () => {
  expect(seasonOffer({ id: 'hiking' }, summer, null)).toBeNull()
  expect(seasonOffer({ id: 'cycling' }, winter, null)).toBeNull()
  expect(seasonOffer({ id: 'hiking' }, winter, 'winter-hiking')).toBeNull()
})
it('asks again when the season turns', () => expect(seasonOffer({ id: 'winter-hiking' }, summer, 'winter-hiking')?.id).toBe('hiking'))
