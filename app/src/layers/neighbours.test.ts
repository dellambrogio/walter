import { expect, it } from 'vitest'
import { aroundPlace, closestOf } from './neighbours'

const at = (name: string, lon: number, lat: number) => ({ name, geometry: { coordinates: [lon, lat] } })

it('leaves out what is nearer than asked, for the next one that way', () => {
  const all = [at('beside', 8, 46.002), at('next', 8, 46.02), at('far', 8, 46.2)]
  expect(aroundPlace(all, [8, 46]).north?.item.name).toBe('beside')
  expect(aroundPlace(all, [8, 46], 1000).north?.item.name).toBe('next')
  expect(aroundPlace(all, [8, 46], 1000).south).toBeNull()
})

it('has no closest among none', () => {
  expect(closestOf([], [8, 46])).toBeNull()
})
