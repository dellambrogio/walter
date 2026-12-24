import { describe, expect, it } from 'vitest'
import type { WildlifeArea } from '../data_providers/geoadmin/types'
import { DOT_ZOOM } from './tripVehicles'
import {
  DOG_SPECIES,
  buildAnimalFeatures,
  pointInArea,
  pointInPolygon,
  seedAnimals,
  stepAnimals,
} from './wildlifeAnimals'

const squareArea: WildlifeArea = {
  id: 42,
  name: 'Test Wildlife Area',
  bbox: [8.0, 46.5, 8.02, 46.52],
  polygons: [[
    [
      [8.0, 46.5],
      [8.02, 46.5],
      [8.02, 46.52],
      [8.0, 46.52],
      [8.0, 46.5],
    ],
  ]],
}

const donutArea: WildlifeArea = {
  id: 77,
  name: 'Donut Area',
  bbox: [8.0, 46.5, 8.03, 46.53],
  polygons: [[
    // Outer square
    [
      [8.0, 46.5],
      [8.03, 46.5],
      [8.03, 46.53],
      [8.0, 46.53],
      [8.0, 46.5],
    ],
    // Center hole
    [
      [8.01, 46.51],
      [8.02, 46.51],
      [8.02, 46.52],
      [8.01, 46.52],
      [8.01, 46.51],
    ],
  ]],
}

describe('wildlifeAnimals', () => {
  it('checks point-in-polygon accurately including holes', () => {
    expect(pointInPolygon(8.01, 46.51, squareArea.polygons[0])).toBe(true)
    expect(pointInPolygon(8.05, 46.51, squareArea.polygons[0])).toBe(false)

    // Inside outer ring, inside hole -> outside
    expect(pointInPolygon(8.015, 46.515, donutArea.polygons[0])).toBe(false)
    // Inside outer ring, outside hole -> inside
    expect(pointInPolygon(8.005, 46.505, donutArea.polygons[0])).toBe(true)
  })

  it('deterministically seeds animals strictly inside their wildlife area', () => {
    const first = seedAnimals(squareArea)
    const second = seedAnimals(squareArea)
    expect(first.length).toBeGreaterThan(0)
    expect(first.length).toBe(second.length)
    expect(first[0].lon).toBeCloseTo(second[0].lon, 8)
    expect(first[0].lat).toBeCloseTo(second[0].lat, 8)
    for (const a of first) expect(pointInArea(a.lon, a.lat, squareArea)).toBe(true)

    const donutAnimals = seedAnimals(donutArea, 3)
    expect(donutAnimals.length).toBeGreaterThan(0)
    for (const a of donutAnimals) expect(pointInArea(a.lon, a.lat, donutArea)).toBe(true)
  })

  it('keeps every animal strictly inside its polygon over many simulation steps', () => {
    const animals = [...seedAnimals(squareArea, 3), ...seedAnimals(donutArea, 3)]
    for (let i = 0; i < 600; i++) {
      stepAnimals(animals, 0.1)
      for (const a of animals) {
        expect(pointInArea(a.lon, a.lat, a.area)).toBe(true)
      }
    }
  })

  it('ignores tiny slivers smaller than 120 m', () => {
    const tiny: WildlifeArea = {
      id: 9,
      name: 'Tiny',
      bbox: [8.0, 46.5, 8.0005, 46.5005],
      polygons: [[[
        [8.0, 46.5],
        [8.0005, 46.5],
        [8.0005, 46.5005],
        [8.0, 46.5005],
        [8.0, 46.5],
      ]]],
    }
    expect(seedAnimals(tiny)).toEqual([])
  })

  it('hides animals below DOT_ZOOM (no circles) and shows species sprites when zoomed in', () => {
    const animals = seedAnimals(squareArea, 3)
    expect(buildAnimalFeatures(animals, DOT_ZOOM - 1).features).toHaveLength(0)

    const sprites = buildAnimalFeatures(animals, DOT_ZOOM)
    expect(sprites.features.length).toBe(animals.length)
    expect(sprites.features.every((f) => f.properties.icon.startsWith('wildlife-'))).toBe(true)

    // Viewport culling
    expect(buildAnimalFeatures(animals, DOT_ZOOM, [6.0, 45.0, 7.0, 45.5]).features).toHaveLength(0)
  })

  it('seeds only guardian dogs inside guardian-dog alp polygons', () => {
    const dogs = seedAnimals(squareArea, 2, DOG_SPECIES)
    expect(dogs.length).toBeGreaterThan(0)
    expect(dogs.length).toBeLessThanOrEqual(2)
    expect(dogs.every((d) => d.kind === 'dog' && pointInArea(d.lon, d.lat, squareArea))).toBe(true)
    expect(buildAnimalFeatures(dogs, DOT_ZOOM - 1).features).toHaveLength(0)
    const shown = buildAnimalFeatures(dogs, DOT_ZOOM)
    expect(shown.features.every((f) => f.properties.icon.startsWith('wildlife-dog-'))).toBe(true)
  })
})
