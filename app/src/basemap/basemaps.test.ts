import { expect, it } from 'vitest'
import { cleanLayers } from '../layers/overlays'
import { baseVisibility } from './baseLayers'
import { BASE_MAPS, knownBaseMap } from './basemaps'

it('lists the base maps in one order, named after the swisstopo ones', () => {
  expect(BASE_MAPS.map((b) => b.label)).toEqual(['Imagery Base Map', 'Light Base Map', 'Winter Base Map', 'National Map', 'National Map Winter'])
})

it('opens the National Map for the grey one, removed', () => {
  expect(knownBaseMap('grey')).toBe('color')
  expect(knownBaseMap('aerial')).toBe('aerial')
  expect(knownBaseMap('gone')).toBeUndefined()
  expect(cleanLayers({ base: 'grey', overlays: ['stops'], terrain: true })).toEqual({ base: 'color', overlays: ['stops'], terrain: true })
})

it('shows the light map for an unknown one', () => {
  const shown = baseVisibility('gone', [{ id: 'roads', label: false, type: 'line', base: 'light' }])
  expect([...shown].filter(([, on]) => on)).toEqual([['roads', true]])
})
