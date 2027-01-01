import { expect, it } from 'vitest'
import type { BBox } from '../../data_providers/swisstopo/api'
import { regionBox, regionWithOne } from './startRegion'

const bern = { lon: 7.44, lat: 46.95 }
const inside = ([w, s, e, n]: BBox, r: BBox) => w >= r[0] && s >= r[1] && e <= r[2] && n <= r[3]

it('stays round the station with a hike there, or with none known', () => {
  expect(regionWithOne(bern, [[9, 46, 9.1, 46.1], [7.4, 46.9, 7.5, 47]])).toEqual(regionBox(bern))
  expect(regionWithOne(bern, [])).toEqual(regionBox(bern))
})

it('widens to the hike that takes the least, the station still in it', () => {
  const near: BBox = [7.6, 46.6, 7.8, 46.7]
  const far: BBox = [9, 46, 9.1, 46.1]
  const region = regionWithOne(bern, [far, near])
  expect(inside(near, region)).toBe(true)
  expect(inside(regionBox(bern), region)).toBe(true)
  expect(inside(far, region)).toBe(false)
})

it('widens for one that is only partly in it', () => {
  const across: BBox = [7.6, 46.9, 7.9, 47]
  expect(inside(across, regionWithOne(bern, [across]))).toBe(true)
})
