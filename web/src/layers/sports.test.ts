import { describe, expect, it } from 'vitest'
import { LAYER_ORDER } from '../ui/map/layerOrder'
import { ridesNear, rideLine, ROUTE_LINES, SPORT_OVERLAYS } from './sports'

const [cycling, mtb] = ROUTE_LINES

it("the sports' routes are lines of ours in the dock's order, not image tiles", () => {
  expect(SPORT_OVERLAYS.map((o) => o.id)).toEqual(['cycling', 'mtb', 'skating', 'xcski', 'sledging'])
  expect(SPORT_OVERLAYS.every((o) => !o.tiles)).toBe(true)
})

it('every line of a route has its place in the stack', () => {
  for (const s of ROUTE_LINES) for (const part of ['', '-casing', '-hit', ...s.ways!.map((w) => `-${w}`)]) expect(LAYER_ORDER).toContain(`sport-${s.id}${part}`)
})

describe('the routes at a click', () => {
  const near = (px: number) => ridesNear([{ sport: cycling, px, props: { routes: '1 Rhone-Route\n9 Seen-Route' } }, { sport: mtb, px: 1, props: { routes: '1 Alpine Bike' } }]).map((r) => r.id)

  it("are every one on the road, the line drawn on top first", () => {
    expect(near(2)).toEqual(['mtb.1', 'cycling.1', 'cycling.9'])
  })

  it("leave out another sport's line beside it", () => {
    expect(near(8)).toEqual(['mtb.1'])
  })
})

it("a route's line is every stretch it's on, not those of a number that starts alike", () => {
  const stretch = (routes: string, x: number) => ({ type: 'Feature' as const, properties: { routes }, geometry: { type: 'MultiLineString' as const, coordinates: [[[x, 46], [x + 1, 46]] as [number, number][]] } })
  const cyclingLines = { type: 'FeatureCollection' as const, features: [stretch('1 Rhone-Route', 6), stretch('1 Rhone-Route\n9 Seen-Route', 7), stretch('11 Doubs', 8)] }
  expect(rideLine('cycling.1', { cycling: cyclingLines })?.coordinates.map((l) => l[0][0])).toEqual([6, 7])
  expect(rideLine('mtb.1', { cycling: cyclingLines })).toBeNull()
})
