import { expect, it } from 'vitest'
import { BASE_MAPS } from '../../basemap/basemaps'
import { BUILT_IN, isOn, type OverlayCapability } from '../activities/activities'
import { ALL_BASES, drawnOnPhone, firstLayers, MORE_LAYERS, moreLayers, onOwnBase, PHONE_LAYERS, phoneBases, routesName, switches, withJoined, withoutRoutes } from './phoneLayers'

it('draws the sheet’s layers and a sport’s routes, not the weather’s', () => {
  expect(drawnOnPhone(['trails', 'fog', 'cycling', 'snow', 'huts', 'toilets', 'trees', 'forest', 'buildings'])).toEqual(['trails', 'cycling', 'huts', 'toilets', 'forest', 'buildings'])
})

it('More layers: each once, only what the activity has, and drawn', () => {
  const all: OverlayCapability[] = [...PHONE_LAYERS, ...MORE_LAYERS.flatMap((g) => g.layers)]
  expect(new Set(all).size).toBe(all.length)
  expect(drawnOnPhone(all)).toEqual(all)
  for (const activity of BUILT_IN) {
    const groups = moreLayers(activity)
    expect(groups.length).toBeGreaterThan(0)
    expect(groups.map((g) => g.title), activity.id).toEqual(expect.arrayContaining(['On the way', 'Where to stay'])) // its row says “food, huts”
    for (const g of groups) {
      expect(g.layers.length).toBeGreaterThan(0)
      expect(g.layers.every((id) => isOn(activity, id))).toBe(true)
    }
  }
})

it('the base maps: each activity its three, the one it starts with among them', () => {
  expect(ALL_BASES.map((b) => b.id).sort()).toEqual(BASE_MAPS.map((b) => b.id).sort())
  const names = (id: string) => phoneBases(BUILT_IN.find((a) => a.id === id)!).map((b) => b.name)
  expect(names('hiking')).toEqual(['Light', 'National map', 'Satellite'])
  expect(names('cycling')).toEqual(['Light', 'National map', 'Satellite'])
  expect(names('winter-hiking')).toEqual(['Light', 'National map', 'Satellite'])
  expect(names('xcski')).toEqual(['Light', 'National map', 'Satellite'])
  for (const activity of BUILT_IN) expect(phoneBases(activity).map((b) => b.id), activity.id).toContain(activity.baseMap)
})

it('a kept base map the activity has no more: the one it starts with', () => {
  const [hiking, , , xcski] = BUILT_IN
  expect(onOwnBase(xcski, { base: 'winter' })).toEqual({ base: 'light' })
  expect(onOwnBase(hiking, { base: 'winter' })).toEqual({ base: 'aerial' })
  expect(onOwnBase(hiking, { base: 'light' })).toEqual({ base: 'light' })
  expect(onOwnBase(hiking, null)).toBeNull()
})

it('Warnings and restrictions: only where one walks, the parks only in Hiking', () => {
  const layers = (title: string) => BUILT_IN.map((a) => moreLayers(a).find((g) => g.title === title)?.layers)
  expect(layers('Warnings and restrictions')).toEqual([['steep', 'wildlife', 'dogs'], ['steep', 'wildlife'], undefined, undefined])
  expect(layers('To see and do')).toEqual([['sights', 'swimming', 'parks'], ['sights'], ['sights', 'swimming'], undefined])
})

it('swisstopo’s snowshoe and ski routes: only in Winter hiking', () => {
  expect(BUILT_IN.filter((a) => firstLayers(a).includes('snowshoeroutes')).map((a) => a.id)).toEqual(['winter-hiking'])
  expect(BUILT_IN.filter((a) => moreLayers(a).some((g) => g.layers.includes('skiroutes'))).map((a) => a.id)).toEqual(['winter-hiking'])
})

it('the short sheet: the same four first, then the activity’s own, none of them in More layers too', () => {
  const [hiking, winter, cycling, xcski] = BUILT_IN.map(firstLayers)
  expect(hiking).toEqual(['stops', 'webcams', 'viewpoints', 'lifts', 'trails', 'closures'])
  expect(winter).toEqual(['stops', 'webcams', 'viewpoints', 'lifts', 'trails', 'snowshoeroutes'])
  expect(cycling).toEqual(['stops', 'webcams', 'viewpoints', 'lifts', 'rideclosures'])
  expect(xcski).toEqual(['stops', 'webcams', 'viewpoints', 'lifts', 'centres'])
  for (const activity of BUILT_IN) {
    const more: string[] = moreLayers(activity).flatMap((g) => g.layers)
    expect(firstLayers(activity).filter((id) => more.includes(id)), activity.id).toEqual([])
  }
})

it('the activity’s routes: a switch named after them, and hidden only the routes go', () => {
  expect(['hiking', 'winter-hiking', 'cycling', 'xcski'].map((id) => routesName(BUILT_IN.find((a) => a.id === id)!))).toEqual(['Hiking routes', 'Winter trails', 'Cycling routes', 'Ski trails'])
  expect(withoutRoutes(['trails', 'cycling', 'mtb', 'rideclosures', 'xcski', 'stops', 'my-hikes'])).toEqual(['trails', 'rideclosures', 'stops', 'my-hikes']) // the closures have a switch of their own
})

it('two layers with one switch, where the activity has both', () => {
  const [hiking, winter, cycling, xcski] = BUILT_IN
  const names = (activity: (typeof BUILT_IN)[number], title: string) => switches(activity, moreLayers(activity).find((g) => g.title === title)!.layers).map((s) => s.label ?? s.layers.join())
  for (const activity of [hiking, cycling]) {
    expect(names(activity, 'On the way'), activity.id).toEqual(['restaurants', 'Picnic and shelters', 'water', 'toilets'])
    expect(names(activity, 'Where to stay'), activity.id).toEqual(['Hotels and guest houses', 'Huts', 'camping'])
  }
  expect(names(winter, 'On the way')).toEqual(['restaurants', 'shelters', 'toilets'])
  expect(names(xcski, 'Where to stay')).toEqual(['Hotels and guest houses'])
  expect(switches(hiking, ['huts', 'mountainhuts'])[0].layers).toEqual(['huts', 'mountainhuts'])
  // one of the two alone: from before, a link or another activity
  expect(withJoined(hiking, ['trails', 'shelters', 'huts'])).toEqual(['trails', 'shelters', 'picnic', 'huts', 'mountainhuts'])
  expect(withJoined(winter, ['shelters'])).toEqual(['shelters'])
})

it('Rental and sharing: the sport’s own first, car sharing in every activity', () => {
  expect(BUILT_IN.map((a) => moreLayers(a).find((g) => g.title === 'Rental and sharing')!.layers)).toEqual([['carsharing'], ['carsharing'], ['bikerental', 'carsharing'], ['skirental', 'carsharing']])
})
