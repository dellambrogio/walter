import { describe, expect, it } from 'vitest'
import { byPriority, LIFTS, placeLabels } from './labels'

const box = (x: number, y: number, width = 100, height = 20) => ({ x, y, width, height })

describe('peak labels', () => {
  it('stands a lone label on the shortest line', () => {
    expect(placeLabels([box(300, 300)], 800, 600)).toEqual([LIFTS[0]])
  })

  it('lifts a label that would cover one placed before, and leaves out what never fits', () => {
    const crowd = [box(300, 300), box(310, 300), box(320, 300), box(330, 300), box(340, 300), box(350, 300)]
    expect(placeLabels(crowd, 800, 600)).toEqual([...LIFTS, null, null])
  })

  it('places labels side by side when they have room', () => {
    expect(placeLabels([box(100, 300), box(250, 300)], 800, 600)).toEqual([LIFTS[0], LIFTS[0]])
  })

  it('leaves out labels off the screen or cut by its edges', () => {
    expect(placeLabels([box(20, 300), box(790, 300), box(400, 700), box(400, 30)], 800, 600)).toEqual([null, null, null, null])
  })

  it('ranks the higher peak first, then the nearer', () => {
    const peaks = [
      { name: 'Low', height: 2000, distance: 5 },
      { name: 'High far', height: 4000, distance: 90 },
      { name: 'High near', height: 4000, distance: 20 },
    ]
    expect(peaks.sort(byPriority).map((p) => p.name)).toEqual(['High near', 'High far', 'Low'])
  })
})
