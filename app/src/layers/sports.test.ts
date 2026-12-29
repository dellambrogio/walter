import { describe, expect, it } from 'vitest'
import { LAYER_ORDER } from '../ui/map/layerOrder'
import { ROUTE_LINES, routeBlocks, SPORT_OVERLAYS } from './sports'

const [cycling, mtb] = ROUTE_LINES

it("the sports' routes are lines of ours in the dock's order, not image tiles", () => {
  expect(SPORT_OVERLAYS.map((o) => o.id)).toEqual(['cycling', 'mtb', 'skating', 'xcski', 'sledging'])
  expect(SPORT_OVERLAYS.every((o) => !o.tiles)).toBe(true)
})

it('every line of a route has its place in the stack', () => {
  for (const s of ROUTE_LINES) for (const part of ['', '-casing', '-hit', ...s.ways!.map((w) => `-${w}`)]) expect(LAYER_ORDER).toContain(`sport-${s.id}${part}`)
})

describe("the routes' tooltip", () => {
  it('names every route on the stretch and what it is', () => {
    expect(routeBlocks([{ sport: cycling, px: 2, props: { routes: '1 Rhone-Route\n9 Seen-Route', unpaved: true } }])).toEqual([{ routes: ['1 Rhone-Route', '9 Seen-Route'], what: 'Cycling routes, unpaved here' }])
    expect(routeBlocks([{ sport: mtb, px: 2, props: { routes: '1 Alpine Bike', transport: 'cable car' } }])).toEqual([{ routes: ['1 Alpine Bike'], what: 'Mountain bike route, by cable car here' }])
  })

  it("names another sport's routes on the same road, not one beside it", () => {
    const near = (px: number) => routeBlocks([{ sport: cycling, px, props: { routes: '1 Rhone-Route' } }, { sport: mtb, px: 1, props: { routes: '1 Alpine Bike' } }]).map((b) => b.what)
    expect(near(2)).toEqual(['Cycling route', 'Mountain bike route'])
    expect(near(8)).toEqual(['Mountain bike route'])
  })
})
