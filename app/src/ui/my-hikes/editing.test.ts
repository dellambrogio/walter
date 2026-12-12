import { describe, expect, it } from 'vitest'
import type { LonLat } from '../../data_providers/swisstopo/api'
import { closeLoop, editHint, insertAt, legMidpoints, NO_HISTORY, outAndBack, record, redo, undo } from './editing'

const A: LonLat = [7.9, 46.6]
const B: LonLat = [7.91, 46.6]
const C: LonLat = [7.92, 46.6]

describe('history', () => {
  it('undoes and redoes each change, whatever it was', () => {
    let h = record(NO_HISTORY, []) // added A
    h = record(h, [A]) // added B
    h = record(h, [A, B]) // cleared
    const u1 = undo(h, [])!
    expect(u1.points).toEqual([A, B])
    const u2 = undo(u1.history, u1.points)!
    expect(u2.points).toEqual([A])
    const r = redo(u2.history, u2.points)!
    expect(r.points).toEqual([A, B])
    expect(redo(r.history, r.points)!.points).toEqual([])
  })
  it('has nothing to undo or redo at first', () => {
    expect(undo(NO_HISTORY, [A])).toBeNull()
    expect(redo(NO_HISTORY, [A])).toBeNull()
  })
  it('forgets what was undone once something else changes', () => {
    const u = undo(record(NO_HISTORY, [A]), [A, B])!
    expect(record(u.history, u.points).future).toEqual([])
  })
})

describe('closeLoop and outAndBack', () => {
  it('goes back to the start', () => {
    expect(closeLoop([A, B, C])).toEqual([A, B, C, A])
    expect(closeLoop([A, B, A])).toEqual([A, B, A]) // a loop already
    expect(closeLoop([A])).toEqual([A])
  })
  it('comes back the same way', () => {
    expect(outAndBack([A, B, C])).toEqual([A, B, C, B, A])
    expect(outAndBack([A])).toEqual([A])
  })
})

describe('insertAt', () => {
  it('puts the point between the leg’s ends', () => {
    expect(insertAt([A, C], 0, B)).toEqual([A, B, C])
    expect(insertAt([A, B, C], 1, [0, 0])).toEqual([A, B, [0, 0], C])
  })
})

describe('legMidpoints', () => {
  // A straight line east, a point every ~77 m
  const line = Array.from({ length: 21 }, (_, i) => [7.9 + i * 0.001, 46.6, 1000])
  it('is halfway along each leg', () => {
    const handles = legMidpoints([A, B, C], line)
    expect(handles.map((h) => h.leg)).toEqual([0, 1])
    expect(handles[0].at[0]).toBeCloseTo(7.905, 5)
    expect(handles[1].at[0]).toBeCloseTo(7.915, 5)
  })
  it('finds the way back of an out and back, not the way out', () => {
    const there = line
    const back = [...line].reverse().slice(1)
    const handles = legMidpoints([A, C, A], [...there, ...back])
    expect(handles.map((h) => h.leg)).toEqual([0, 1])
    expect(handles[0].at[0]).toBeCloseTo(7.91, 5)
    expect(handles[1].at[0]).toBeCloseTo(7.91, 5)
  })
  it('has none while the line is for other points', () => {
    expect(legMidpoints([A, [8.2, 46.9]], line)).toEqual([])
  })
  it('leaves out short legs', () => {
    expect(legMidpoints([A, B, C], line, 1000)).toEqual([])
  })
})

describe('editHint', () => {
  it('asks for points first, then tells how to add and remove one', () => {
    expect(editHint(1, false)).toBe('Click the map to add points')
    expect(editHint(1, true)).toBe('Tap the map to add points')
    expect(editHint(3, false)).toContain('right-click a point to remove it')
    expect(editHint(3, true)).toContain('tap a point to remove it')
  })
})
