import { expect, it } from 'vitest'
import { DEFAULT_LEVELS } from '../shared/levels'
import { hasColours, legendGroups, type OnMap } from './legendGroups'
import { MORE_LAYERS, PHONE_LAYERS } from './phoneLayers'

const none: OnMap = { base: 'light', levels: [], overlays: [], zoom: 15, favourites: false, favouriteRides: [], myHikes: false }
const ids = (on: Partial<OnMap>) => {
  const { lines, areas, signs } = legendGroups({ ...none, ...on })
  return [...lines, ...areas, ...signs].map((g) => g.id)
}

it('explains every layer there is a tile for, and a sport’s routes', () => {
  for (const id of [...PHONE_LAYERS, ...MORE_LAYERS.flatMap((g) => g.layers), 'cycling', 'mtb', 'skating', 'rideclosures', 'xcski', 'sledging'])
    expect(ids({ overlays: [id] }), id).not.toEqual([])
})

it('only what’s on the map', () => {
  expect(ids({})).toEqual([])
  expect(ids({ overlays: ['my-hikes'] })).toEqual([]) // none drawn yet
  expect(ids({ levels: DEFAULT_LEVELS, overlays: ['trails', 'steep', 'stops', 'water'] })).toEqual(['hikes', 'trails', 'steep', 'stops', 'places'])
  expect(legendGroups({ ...none, levels: ['national'] }).lines[0].entries.map((e) => e.name)).toEqual(['National'])
  expect(legendGroups({ ...none, levels: ['national'], favourites: true }).lines[0].entries.map((e) => e.name)).toEqual(['National', 'Favourite, outlined'])
})

it('says what shows only from closer', () => {
  const far = (zoom: number) => legendGroups({ ...none, zoom, overlays: ['trails'] }).lines[0].far
  expect([far(8), far(12)]).toEqual([true, false])
  expect([hasColours('steep'), hasColours('water')]).toEqual([true, false])
})
