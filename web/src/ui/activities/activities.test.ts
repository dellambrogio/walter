import { describe, expect, it } from 'vitest'
import { BUILDINGS } from '../../layers/buildings'
import { CANTON_BORDERS, DEFAULT_LAYERS, OVERLAYS } from '../../layers/overlays'
import {
  BUILT_IN, CAPABILITIES, CATEGORIES, CATEGORY, categoryDock, fitToActivity, isOn, levelsToGoWith, offAtFirst, overlaysToGoWith, activityById, seasonActivity, OVERLAY_CAPABILITIES, type Activity,
} from './activities'

const summer = BUILT_IN.find((m) => m.id === 'hiking')!
const winter = BUILT_IN.find((m) => m.id === 'winter-hiking')!

describe('activities', () => {
  it('the hiking trails are off at first in Winter hiking, and on in Hiking also coming from there', () => {
    const usual = DEFAULT_LAYERS.overlays
    const cycling = BUILT_IN.find((m) => m.id === 'cycling')!
    expect(BUILT_IN.filter((a) => offAtFirst(a, 'trails'))).toEqual([winter])
    expect(overlaysToGoWith(summer, winter, ['trails', 'weather', 'stops'], usual)).toEqual(['weather', 'stops'])
    expect(overlaysToGoWith(winter, summer, ['weather'], usual)).toEqual(['weather', 'trails'])
    expect(overlaysToGoWith(cycling, winter, ['weather'], usual)).not.toContain('trails')
    expect(overlaysToGoWith(cycling, summer, ['weather'], usual)).toContain('trails')
  })

  it('hiking starts with the hikes and the weather only, the sports with the webcams too', () => {
    for (const activity of BUILT_IN) {
      const first = [...DEFAULT_LAYERS.overlays, ...(activity.overlays ?? [])].filter((o) => !offAtFirst(activity, o))
      if (activity === summer) expect(first).toEqual(['trails', 'weather'])
      else if (activity === winter) expect(first).toEqual(['weather'])
      else expect(first).toContain('webcams')
      expect(isOn(activity, 'webcams')).toBe(true)
      expect([...DEFAULT_LAYERS.overlays, ...(activity.overlays ?? [])]).not.toContain('viewpoints')
    }
  })

  it('picks the season\'s activity: Winter hiking from December to February, else Hiking', () => {
    const at = (month: number) => seasonActivity(new Date(2026, month, 15)).id
    expect([11, 0, 1].map(at)).toEqual(['winter-hiking', 'winter-hiking', 'winter-hiking'])
    expect([2, 3, 4, 5, 6, 7, 8, 9, 10].map(at).every((id) => id === 'hiking')).toBe(true)
  })

  it('has the hiking trails as a layer where one walks, not in the sports', () => {
    expect(BUILT_IN.filter((a) => isOn(a, 'trails')).map((a) => a.id)).toEqual(['hiking', 'winter-hiking'])
    expect(fitToActivity(BUILT_IN.find((a) => a.id === 'cycling')!, [], ['trails', 'webcams']).overlays).toEqual(['webcams'])
  })

  it('turns on only known capabilities, and has each stack once', () => {
    for (const activity of BUILT_IN) {
      expect(activity.capabilities.filter((c) => !CAPABILITIES.includes(c))).toEqual([])
      const stacks = activity.dock.map((s) => s.stack)
      expect(new Set(stacks).size).toBe(stacks.length)
      expect(stacks).toContain('day')
      expect(stacks).toContain('base')
    }
  })

  it('has a tile in the dock for every overlay it turns on', () => {
    for (const activity of BUILT_IN) {
      const inDock = activity.dock.flatMap((s) => s.items)
      expect(OVERLAY_CAPABILITIES.filter((c) => isOn(activity, c) && !inDock.includes(c))).toEqual([])
    }
  })

  it('knows every overlay', () => {
    // but the canton borders and 3D buildings, in every activity's base map section
    const activitiesOwn = OVERLAYS.filter((o) => o !== CANTON_BORDERS && o !== BUILDINGS).map((o) => o.id)
    expect(activitiesOwn.filter((id) => !(OVERLAY_CAPABILITIES as readonly string[]).includes(id))).toEqual([])
  })

  it('keeps summer and winter apart', () => {
    expect(isOn(summer, 'national') && !isOn(summer, 'snowshoe')).toBe(true)
    expect(isOn(winter, 'snowshoe') && !isOn(winter, 'national')).toBe(true)
    expect(isOn(winter, 'draw')).toBe(false) // drawing routes on the summer trails
  })

  it('has cycling, mountain bike and skating in one activity, Cycling, that the old ids still open', () => {
    const bike = BUILT_IN.find((m) => m.id === 'cycling')!
    expect(bike.name).toBe('Cycling')
    expect(bike.dock.find((s) => s.stack === 'sport')!.items).toEqual(['cycling', 'mtb', 'skating', 'rideclosures'])
    expect(BUILT_IN.some((m) => m.id === 'mtb' || m.id === 'skating')).toBe(false)
    expect(activityById('mtb')).toBe(bike)
    expect(activityById('skating')).toBe(bike)
  })

  it('has Cross-country skiing, without the sledge runs, that the old id still opens', () => {
    const snow = BUILT_IN.find((m) => m.id === 'xcski')!
    expect(snow.name).toBe('Cross-country skiing')
    expect(snow.dock.find((s) => s.stack === 'sport')!.items).toEqual(['xcski'])
    expect(BUILT_IN.some((m) => isOn(m, 'sledging'))).toBe(false)
    expect(BUILT_IN.some((m) => m.id === 'sledging')).toBe(false)
    expect(activityById('sledging')).toBe(snow)
  })

  it("calls Hiking and Winter hiking hiking and winter-hiking, the old ids summer and winter still opening them", () => {
    expect(BUILT_IN.map((m) => m.id)).toEqual(['hiking', 'winter-hiking', 'cycling', 'xcski'])
    expect(activityById('summer')).toBe(summer)
    expect(activityById('winter')).toBe(winter)
  })

  it('puts each tile in its category\'s folder, the folders in the categories\' order', () => {
    for (const activity of BUILT_IN) {
      for (const s of activity.dock) for (const item of s.items) expect([item, CATEGORY[item as keyof typeof CATEGORY]]).toEqual([item, s.stack])
      const order = activity.dock.map((s) => CATEGORIES.indexOf(s.stack as never))
      expect(order).toEqual([...order].sort((a, b) => a - b))
    }
    expect(stacks(summer)).toEqual(['day', 'base', 'hikes', 'trails', 'mine', 'conditions', 'transport', 'places', 'stay'])
    expect(stacks(BUILT_IN.find((m) => m.id === 'cycling')!)).toEqual(['day', 'base', 'sport', 'trails', 'conditions', 'transport', 'places', 'stay'])
    expect(categoryDock(['webcams', 'weather'])).toEqual([{ stack: 'day', items: [] }, { stack: 'base', items: [] }, { stack: 'conditions', items: ['weather', 'webcams'] }])
  })

  it('drops what an activity turns off, and falls back to its usual levels', () => {
    expect(fitToActivity(winter, ['national', 'snowshoe'], ['closures', 'weather'])).toEqual({ levels: ['snowshoe'], overlays: ['weather'] })
    expect(fitToActivity(winter, ['national'], []).levels).toEqual(['snowshoe', 'winter'])
    expect(fitToActivity(summer, ['winter'], []).levels).toEqual(['national', 'regional', 'local', 'handicap'])
    expect(fitToActivity(summer, [], []).levels).toEqual([]) // none chosen stays none
  })

  it('goes from an activity without hikes to the usual levels, not to none', () => {
    const ski = BUILT_IN.find((m) => m.id === 'xcski')!
    const into = (next: Activity, ...from: Parameters<typeof levelsToGoWith>) => fitToActivity(next, levelsToGoWith(...from), []).levels
    expect(into(summer, ski, [])).toEqual(['national', 'regional', 'local', 'handicap'])
    expect(into(winter, ski, [])).toEqual(['snowshoe', 'winter'])
    expect(into(ski, summer, ['national'])).toEqual([])
    expect(into(summer, ski, [], ['regional'])).toEqual(['regional']) // as it was left this visit
    expect(into(summer, ski, [], [])).toEqual([]) // all switched off there by hand
    expect(into(winter, summer, [])).toEqual([])
  })
})

const stacks = (m: Activity) => m.dock.map((s) => s.stack)
