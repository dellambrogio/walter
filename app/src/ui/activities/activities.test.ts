import { describe, expect, it } from 'vitest'
import { BUILDINGS } from '../../layers/buildings'
import { CANTON_BORDERS, DEFAULT_LAYERS, OVERLAYS } from '../../layers/overlays'
import {
  addFolder, BUILT_IN, CAPABILITIES, CATEGORIES, CATEGORY, categoryDock, FOLDER_ITEMS, cleanActivity, copyActivity, deleteFolder, fitToActivity, isOn, levelsToGoWith, overlaysToGoWith, activityById, seasonActivity, moveFolder, moveItem, nameProblem, offItems,
  OVERLAY_CAPABILITIES, removeItem, setActivityIcon, activityIcon, renameFolder, setAction, stackLabel, suggestFolder, validName, type Activity,
} from './activities'

const summer = BUILT_IN.find((m) => m.id === 'hiking')!
const winter = BUILT_IN.find((m) => m.id === 'winter-hiking')!

describe('activities', () => {
  it('hiking starts with the hikes and the weather only, the sports with the webcams too', () => {
    for (const activity of BUILT_IN) {
      const first = [...DEFAULT_LAYERS.overlays, ...(activity.overlays ?? [])]
      if (activity === summer || activity === winter) expect(first).toEqual(['trails', 'weather'])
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

  it('has the hiking trails as a layer in every built-in activity', () => {
    for (const activity of BUILT_IN) expect(activity.dock.find((s) => s.stack === 'trails')?.items).toContain('trails')
  })

  it('has the trails on the first time, coming from an activity without them', () => {
    const into = (from: Activity, next: Activity, on: string[]) =>
      fitToActivity(next, [], overlaysToGoWith(from, next, on, DEFAULT_LAYERS.overlays)).overlays
    const without = removeItem(copyActivity(summer, BUILT_IN), 'trails')
    expect(isOn(without, 'trails')).toBe(false)
    expect(into(without, summer, ['weather', 'clouds'])).toEqual(['weather', 'clouds', 'trails'])
    expect(into(without, summer, [])).not.toContain('weather') // switched off there: a choice
    expect(into(winter, summer, ['weather'])).not.toContain('trails') // the same
    expect(into(summer, without, ['trails', 'weather'])).not.toContain('trails')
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

  it('has an activity for each other sport, with its routes on at first and no hikes', () => {
    const sports = { cycling: ['cycling', 'mtb', 'rideclosures'], xcski: ['xcski'] } as const
    for (const [id, routes] of Object.entries(sports)) {
      const activity = BUILT_IN.find((m) => m.id === id)!
      expect(activity.overlays).toEqual([...routes, 'webcams'])
      for (const route of routes) expect(isOn(activity, route)).toBe(true)
      expect(fitToActivity(activity, ['national', 'snowshoe'], []).levels).toEqual([]) // no hikes listed there
      expect(activityIcon(activity)).toBe(activity.icon)
    }
    expect(BUILT_IN.find((m) => m.id === 'xcski')!.baseMap).toBe('light')
    expect(BUILT_IN.find((m) => m.id === 'cycling')!.baseMap).toBe('aerial')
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

  it('has the guardian dogs in summer only, the parks and accommodation in both', () => {
    expect(isOn(summer, 'dogs') && !isOn(winter, 'dogs')).toBe(true)
    for (const activity of [summer, winter]) expect(isOn(activity, 'parks') && isOn(activity, 'hotels')).toBe(true)
    expect(stackLabel(summer.dock.find((s) => s.stack === 'stay')!)).toBe('Accommodation')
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

  it('has a category for every tile', () => {
    expect(FOLDER_ITEMS.filter((c) => !(c in CATEGORY))).toEqual([])
  })

  it('drops Look at (gone, the Panorama does it) from an activity that had it, as an action or in a folder', () => {
    const older = cleanActivity({ id: 'c-8', name: 'Foldered', capabilities: ['weather', 'look-at'], dock: [{ stack: 'conditions', items: ['weather', 'look-at'] }] } as never)!
    expect(older.capabilities).not.toContain('look-at')
    expect(older.dock.find((s) => s.stack === 'conditions')!.items).toEqual(['weather'])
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
const holding = (m: Activity, stack: string) => m.dock.find((s) => s.stack === stack)!.items

describe('custom activities', () => {
  const mine = copyActivity(summer, BUILT_IN)

  it('copies an activity under a new name and id', () => {
    expect(mine.name).toBe('Hiking copy')
    expect(mine.id).toMatch(/^c-/)
    expect(mine.custom).toBe(true)
    expect(mine.icon).toBe('boot:violet') // summer's glyph, not its colour
    expect(copyActivity(winter, BUILT_IN).icon).toBe('snowshoes:violet')
    expect(copyActivity(setActivityIcon(mine, 'tent:teal'), BUILT_IN).icon).toBe('tent:teal')
    expect(activityIcon(mine)).toBe('boot:violet')
    expect(mine.capabilities).toEqual(summer.capabilities)
    expect(copyActivity(summer, [...BUILT_IN, mine]).name).toBe('Hiking copy 2')
    mine.dock[2].items.push('snowshoe')
    expect(summer.dock[2].items).not.toContain('snowshoe') // a deep copy
    mine.dock[2].items.pop()
  })

  it('checks names', () => {
    expect(validName('  Ticino ', BUILT_IN)).toBe('Ticino')
    expect(validName('hiking', BUILT_IN)).toBeNull()
    expect(validName('Hiking', BUILT_IN, 'hiking')).toBe('Hiking') // its own
    expect(validName('   ', BUILT_IN)).toBeNull()
    expect(validName('x'.repeat(31), BUILT_IN)).toBeNull()
    expect(nameProblem('WINTER HIKING', BUILT_IN)).toBe('Another activity has this name')
    expect(nameProblem('', BUILT_IN)).toBe('A name is needed')
  })

  it('adds, renames, moves and deletes folders', () => {
    let m = addFolder(mine)
    const id = m.dock.at(-1)!.stack
    expect(stackLabel(m.dock.at(-1)!)).toBe('New folder')
    expect(m.dock.at(-1)).not.toHaveProperty('icon') // folders have none
    m = renameFolder(m, id, ' Favourites ')
    expect(stackLabel(m.dock.at(-1)!)).toBe('Favourites')
    expect(stackLabel(m.dock[0])).toBe('Hiking day') // a built-in stack's own
    m = moveFolder(m, m.dock.length - 1, 0)
    expect(stacks(m)[0]).toBe(id)
    m = moveItem(m, 'webcams', id)
    m = deleteFolder(m, id)
    expect(stacks(m)).not.toContain(id)
    expect(isOn(m, 'webcams')).toBe(false) // what it held is off
    expect(deleteFolder(m, 'day')).toBe(m) // the hiking day and base map stay
    expect(deleteFolder(m, 'base')).toBe(m)
  })

  it('moves items, and turns them on and off with the folders', () => {
    let m = moveItem(mine, 'huts', 'places', 0)
    expect(holding(m, 'places')[0]).toBe('huts')
    expect(holding(m, 'stay')).not.toContain('huts')
    m = moveItem(m, 'huts', 'places', 2) // within its folder
    expect(holding(m, 'places').indexOf('huts')).toBe(2)
    m = removeItem(m, 'carsharing')
    expect(isOn(m, 'carsharing')).toBe(false)
    expect(offItems(m)).toContain('carsharing')
    m = moveItem(m, 'snowshoe', 'hikes')
    expect(isOn(m, 'snowshoe')).toBe(true)
    expect(moveItem(m, 'webcams', 'day')).toBe(m) // nothing into the hiking day or the base map
    expect(moveItem(m, 'copy', 'places')).toBe(m) // a switch, not a tile
  })

  it('switches the actions', () => {
    const m = setAction(mine, 'copy', false)
    expect(isOn(m, 'copy')).toBe(false)
    expect(isOn(m, 'photos')).toBe(true)
    expect(isOn(moveItem(m, 'webcams', 'places'), 'copy')).toBe(false) // an edit keeps the switches
  })

  it('suggests the usual folder for an item turned on again', () => {
    expect(suggestFolder(mine, 'carsharing')).toBe('transport')
    expect(suggestFolder(mine, 'snowshoe')).toBe('hikes') // its category
    expect(suggestFolder(deleteFolder(mine, 'transport'), 'carsharing')).toBe('hikes') // the first folder
  })

  it('starts winter, and a copy of it, on the light base map, and summer on the aerial photos', () => {
    expect(winter.baseMap).toBe('light')
    expect(summer.baseMap).toBe('aerial')
    const copy = copyActivity(winter, BUILT_IN)
    expect(copy.baseMap).toBe('light')
    expect(cleanActivity(JSON.parse(JSON.stringify(copy)))!.baseMap).toBe('light')
    expect(cleanActivity({ ...copy, baseMap: 'moon' })!.baseMap).toBeUndefined()
  })

  it('reads stored activities safely', () => {
    expect(cleanActivity(JSON.parse(JSON.stringify(mine)))).toEqual(mine)
    expect(cleanActivity(null)).toBeNull()
    expect(cleanActivity({ id: 'summer', name: 'Summer', dock: [] })).toBeNull() // not a custom id
    expect(cleanActivity({ id: 'c-1', name: ' ', dock: [] })).toBeNull()
    const m = cleanActivity({
      id: 'c-1', name: 'Odd', capabilities: ['copy', 'teleport'],
      dock: [{ stack: 'base', items: ['relief'] }, { stack: 'f-1', icon: 'unicorn', items: ['webcams', 'teleport', 'relief', 'webcams'] }, { stack: 'f-2', items: ['webcams'] }, 'junk'],
    })!
    expect(stacks(m)).toEqual(['day', 'base', 'f-1', 'f-2'])
    expect(holding(m, 'base')).toEqual([]) // it held Relief until that was removed
    expect(holding(m, 'f-1')).toEqual(['webcams'])
    expect(holding(m, 'f-2')).toEqual([])
    const icons = cleanActivity({
      id: 'c-2', name: 'Icons', icon: 'tent:teal',
      dock: [{ stack: 'a', icon: 'star', items: [] }, { stack: 'b', icon: 'mountain:red', items: [] }, { stack: 'c', icon: 'mountain:plaid', items: [] }, { stack: 'd', icon: 'places', items: [] }],
    })!
    expect(icons.icon).toBe('tent:teal')
    expect(icons.dock.slice(2).every((s) => !('icon' in s))).toBe(true) // folder icons from before are dropped
    expect(cleanActivity({ id: 'c-3', name: 'Bad', icon: 'unicorn:red', dock: [] })!.icon).toBeUndefined()
    expect(m.capabilities.sort()).toEqual(['copy', 'webcams'])
  })
})
