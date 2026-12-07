import { describe, expect, it } from 'vitest'
import { heightOf, resample, runs, TREE_M } from './canopy'

describe('heightOf', () => {
  it('reads the legend colours, and their near shades', () => {
    expect(heightOf(255, 255, 255)).toBe(0)
    expect(heightOf(255, 255, 171)).toBe(1)
    expect(heightOf(171, 245, 0)).toBe(TREE_M)
    expect(heightOf(0, 158, 140)).toBe(30)
    expect(heightOf(0, 160, 135)).toBe(30) // smoothed by the tiles
    expect(heightOf(0, 105, 92)).toBe(40)
  })
  it('takes a clear pixel as open ground', () => expect(heightOf(0, 105, 92, 0)).toBe(0))
})

describe('resample', () => {
  it('puts a point every step along the line, with its ends', () => {
    const line: [number, number][] = [[8, 47], [8, 47.001]] // ~111 m north
    const points = resample(line, 10)
    expect(points.length).toBe(13) // 0, 10 … 110, and the end
    expect(points[0]).toEqual(line[0])
    expect(points.at(-1)).toEqual(line[1])
  })
})

describe('runs', () => {
  const pts = (n: number) => Array.from({ length: n }, (_, i): [number, number] => [i, 0])
  const flags = (s: string) => [...s].map((c) => c === 'T')
  const shape = (rs: { points: [number, number][]; trees: boolean }[]) => rs.map((r) => `${r.trees ? 'T' : '.'}${r.points[0][0]}-${r.points.at(-1)![0]}`)

  it('cuts the line into open and wooded stretches that meet', () => {
    expect(shape(runs(pts(10), flags('..TTTTTT..'), 10))).toEqual(['.0-2', 'T2-8', '.8-9'])
  })
  it('bridges a short clearing and drops a lone tree', () => {
    expect(shape(runs(pts(20), flags('TTTTT.TTTT....T.....'), 10))).toEqual(['T0-10', '.10-19'])
  })
  it('keeps a line in the open whole', () => expect(shape(runs(pts(5), flags('.....'), 10))).toEqual(['.0-4']))
  it('keeps a short stretch at an end: the next piece of the line goes on with it', () => {
    expect(shape(runs(pts(10), flags('TT........'), 10))).toEqual(['T0-2', '.2-9'])
  })
})
