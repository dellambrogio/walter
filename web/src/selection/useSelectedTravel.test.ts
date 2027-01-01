import { describe, expect, it } from 'vitest'
import type { Trip } from '../data_providers/sbb/api'
import { readTravel, travelScope, withPicked } from './useSelectedTravel'

const trip = (from: string, to: string): Trip => ({ depart: `2027-01-03T${from}:00+01:00`, arrive: `2027-01-03T${to}:00+01:00`, transfers: 0, legs: [] })
const [eight, nine, ten] = [trip('08:00', '09:00'), trip('09:00', '10:00'), trip('10:00', '11:00')]

it('the picked connection is in its place, once', () => {
  expect(withPicked([eight, ten], nine)).toEqual([eight, nine, ten])
  expect(withPicked([eight, nine], ten)).toEqual([eight, nine, ten])
  expect(withPicked([nine], eight)).toEqual([eight, nine])
  expect(withPicked([eight, nine], { ...nine })).toHaveLength(2)
  expect(withPicked([eight], undefined)).toEqual([eight])
})

describe('the travel kept', () => {
  const travel = { for: travelScope('stage:1.05', '2027-01-03', '~', 'Bern'), none: false, out: nine, backAfter: '15:30' }
  const lunch = { plan: 'stage:1.05', usual: 45, minutes: 0 }
  it('comes back as it was', () => expect(readTravel(JSON.stringify({ travel, lunch }))).toEqual({ travel, lunch }))
  it('is nothing when it’s broken, each part for itself', () => {
    for (const raw of [null, '{', '5', '{}']) expect(readTravel(raw)).toEqual({ travel: null, lunch: null })
    expect(readTravel(JSON.stringify({ travel: { ...travel, out: '08:00' }, lunch }))).toEqual({ travel: null, lunch })
  })
  it('is for one hike, day and start station', () =>
    expect(new Set([travel.for, travelScope('stage:1.05', '2027-01-04', '~', 'Bern'), travelScope('stage:1.06', '2027-01-03', '~', 'Bern'), travelScope('stage:1.05', '2027-01-03', '~', null)]).size).toBe(4))
})
