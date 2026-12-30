import { describe, expect, it } from 'vitest'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { DayFit } from '../search/bestForDay'
import { against, pickHikes, pickOpen } from './pickHikes'

const hike = (id: string, lon: number, more: Partial<StageSummary> = {}) =>
  ({ id, route_name: id, from_name: 'A', to_name: 'B', time_h: 3, bbox: [lon, 46.8, lon + 0.02, 46.82], ...more }) as StageSummary
const fit = (score: number, more: Partial<DayFit> = {}): DayFit => ({ warning: 0, score, sky: 'Sunny', why: '', unchecked: false, ...more })
const ids = (hikes: StageSummary[], fits: DayFit[], count = 3) => pickHikes(hikes, new Map(hikes.map((s, i) => [s.id, fits[i]])), count).map((s) => s.id)

describe('the hikes suggested for the day', () => {
  it('are the best, far apart while there are enough', () => {
    const hikes = [hike('best', 7), hike('beside', 7.03), hike('east', 9), hike('middle', 8)]
    expect(ids(hikes, [fit(90), fit(85), fit(60), fit(70)])).toEqual(['best', 'middle', 'east'])
    expect(ids(hikes.slice(0, 3), [fit(90), fit(85), fit(60)])).toEqual(['best', 'beside', 'east']) // not enough: the near one too
  })

  it('leave out what is warned of, wet, in the fog, too short, too long or only a connecting path, rather than fill up', () => {
    const hikes = [
      hike('warned', 6.5), hike('wet', 7), hike('stroll', 7.5, { time_h: 0.5 }), hike('long', 8, { time_h: 8 }), hike('link', 8.5, { from_name: 'Verbindungsweg' }), hike('foggy', 8.8), hike('fine', 9),
    ]
    expect(ids(hikes, [fit(90, { warning: 1 }), fit(90, { sky: 'Wet' }), fit(90), fit(90), fit(90), fit(90, { sky: 'Fog or low cloud' }), fit(10)])).toEqual(['fine'])
  })

  it('has one of each route, and what was checked before what was not', () => {
    const hikes = [hike('a1', 7, { route_name: 'a' }), hike('a2', 8, { route_name: 'a' }), hike('unknown', 9), hike('b', 10)]
    expect(ids(hikes, [fit(90), fit(89), fit(88, { unchecked: true }), fit(10)])).toEqual(['a1', 'b', 'unknown'])
  })

  it('never has a closed trail, and those open first', () => {
    const hikes = [hike('closed', 7), hike('unknown', 8), hike('open', 9)]
    const fits = new Map(hikes.map((s, i) => [s.id, fit(90 - i)]))
    expect(pickOpen(hikes, fits, new Map([['closed', 'closed'], ['open', 'open']]), 3)).toEqual({ hikes: [hikes[2], hikes[1]], bad: false })
  })

  it('are the best of the rest on a day without a good one, one fewer, for the warning', () => {
    const hikes = [hike('avalanches', 6), hike('snowy', 7), hike('wet', 8), hike('wetter', 8.03), hike('stroll', 9, { time_h: 0.5 }), hike('closed', 10)]
    const fits = new Map(hikes.map((s, i) => [s.id, [fit(95, { warning: 2 }), fit(90, { warning: 1 }), fit(40, { sky: 'Wet' }), fit(30, { sky: 'Wet' }), fit(99), fit(99)][i]]))
    const candidates = pickHikes(hikes, fits, 48, 16)
    const { hikes: found, bad } = pickOpen(candidates, fits, new Map([['closed', 'closed']]), 4)
    expect(bad).toBe(true)
    expect(found.map((s) => s.id)).toEqual(['wet', 'wetter', 'snowy']) // the near one before one with a warning
    expect(against(hikes.slice(1), fits)).toEqual(['rain or snowfall', 'warnings on the way'])
  })

  it('has no other hikes beside a good one', () => {
    const hikes = [hike('fine', 7), hike('wet', 8)]
    const fits = new Map([['fine', fit(50)], ['wet', fit(90, { sky: 'Wet' })]])
    expect(pickOpen(pickHikes(hikes, fits, 48, 16), fits, new Map(), 3)).toEqual({ hikes: [hikes[0]], bad: false })
  })
})
