import { expect, test } from 'vitest'
import { stageKey, swapStage } from './direction'
import type { StageDetail } from './types'

const stage = {
  id: '1.05', from_name: 'A', to_name: 'B', start: [7, 46], end: [8, 47], time_h: 3, time_back_h: 4, ascent: 100, descent: 700,
  profile: { step_m: 50, elevations: [900, 1000, 600, 300] }, line: [[1, 1], [2, 2], [3, 3]],
  legs: [{ from_m: 0, to_m: 40, mode: 'boat' }, { from_m: 100, to_m: 150, mode: 'bus' }],
} as unknown as StageDetail

test('a stage the other way round: ends, times, climb, profile, line and legs', () => {
  expect(swapStage(stage)).toMatchObject({
    id: '1.05', from_name: 'B', to_name: 'A', start: [8, 47], end: [7, 46], time_h: 4, time_back_h: 3, ascent: 700, descent: 100,
    profile: { step_m: 50, elevations: [300, 600, 1000, 900] }, line: [[3, 3], [2, 2], [1, 1]],
    legs: [{ from_m: 0, to_m: 50, mode: 'bus' }, { from_m: 110, to_m: 150, mode: 'boat' }],
  })
  expect(stage.line[0]).toEqual([1, 1]) // the one loaded is left alone
})

test('swapped twice, as it was', () => {
  expect(swapStage(swapStage(stage))).toEqual({ ...stage, swapped: false })
})

test('each way has a key of its own', () => {
  expect(stageKey(stage)).toBe('stage:1.05')
  expect(stageKey(swapStage(stage))).toBe('stage:1.05:back')
})
