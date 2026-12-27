import { describe, expect, it } from 'vitest'
import { BUILT_IN, type Activity } from '../activities/activities'
import { dockGroups, dockLayers, layerSections, onCount } from './layerSections'

const summer = BUILT_IN.find((p) => p.id === 'hiking')!

describe('dockLayers', () => {
  it('holds Shadow, Webcams and Viewpoints in every built-in activity, and Trails in those with the hiking trails', () => {
    for (const activity of BUILT_IN) expect(dockLayers(activity)).toEqual(['shadow', ...(activity.capabilities.includes('trails') ? ['trails'] : []), 'webcams', 'viewpoints'])
    expect(dockLayers(summer)).toContain('trails')
  })

  it('leaves Trails, Webcams and Viewpoints out when the activity turns them off', () => {
    expect(dockLayers({ id: 'c', name: 'Mine', custom: true, capabilities: ['fog'], dock: [] })).toEqual(['shadow'])
  })
})

describe('dockGroups', () => {
  it("puts them under the drawer's section names, in its order", () => {
    expect(dockGroups(summer).map((g) => [g.label, g.rows])).toEqual([
      ['Base map', ['shadow']],
      ['Hiking trails', ['trails']],
      ['Weather', ['webcams']],
      ['Places', ['viewpoints']],
    ])
  })

  it('leaves none of them out, in every built-in activity', () => {
    for (const activity of BUILT_IN) expect(dockGroups(activity).flatMap((g) => g.rows).sort()).toEqual([...dockLayers(activity)].sort())
  })

  it('has Shadow in an activity with no folders', () => {
    expect(dockGroups({ id: 'c', name: 'Mine', custom: true, capabilities: [], dock: [] })).toEqual([{ id: 'base', label: 'Base map', rows: ['shadow'] }])
  })
})

describe('layerSections', () => {
  it("lists the activity's folders but the hiking day, the base map first", () => {
    const sections = layerSections(summer)
    expect(sections.map((s) => s.id)).not.toContain('day')
    expect(sections[0]).toMatchObject({ id: 'base', base: true, relief: true, rows: [] })
  })

  it('leaves Draw out (it is in the My Hikes drawer) and keeps the My Hikes layer', () => {
    const mine = layerSections(summer).find((s) => s.id === 'mine')!
    expect(mine.rows).toEqual(['my-hikes'])
    expect(layerSections(summer).flatMap((s) => s.rows)).not.toContain('draw')
  })

  it('drops a folder left with nothing, and My Hikes when it is not built', () => {
    expect(layerSections(summer, { myHikes: false }).some((s) => s.id === 'mine')).toBe(false)
  })

  it("names a custom activity's folders as it does", () => {
    const custom: Activity = { id: 'c', name: 'Mine', custom: true, capabilities: ['fog'], dock: [{ stack: 'day', items: [] }, { stack: 'f-1', label: 'Sky', items: ['fog', 'draw'] }] }
    expect(layerSections(custom)).toEqual([{ id: 'f-1', label: 'Sky', base: false, relief: false, rows: ['fog'] }])
  })

  it('counts the levels and overlays on', () => {
    const hikes = layerSections(summer).find((s) => s.id === 'hikes')!
    expect(onCount(hikes, ['national', 'local'], [])).toBe(2)
    const conditions = layerSections(summer).find((s) => s.id === 'conditions')!
    expect(onCount(conditions, [], ['weather', 'fog', 'stops'])).toBe(2)
  })
})
