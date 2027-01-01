import { describe, expect, it } from 'vitest'
import type { Trip } from '../data_providers/sbb/api'
import { readTravel, travelScope, withLunch, withPicked, withTravel } from './useSelectedTravel'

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
  const [travels, lunches] = [[travel], [lunch]]
  it('comes back as it was', () => expect(readTravel(JSON.stringify({ travels, lunches }))).toEqual({ travels, lunches }))
  it('knows the only one kept from before there were several', () => expect(readTravel(JSON.stringify({ travel, lunch: null }))).toEqual({ travels, lunches: [] }))
  it('is nothing when it’s broken, each part for itself', () => {
    for (const raw of [null, '{', '5', '{}']) expect(readTravel(raw)).toEqual({ travels: [], lunches: [] })
    expect(readTravel(JSON.stringify({ travels: [{ ...travel, out: '08:00' }, travel], lunches }))).toEqual({ travels, lunches })
  })
  it('of a hike is still there after another one’s, and changes in its place', () => {
    const other = { for: travelScope('stage:1.06', '2027-01-03', '~', 'Bern'), none: true }
    const both = withTravel(withTravel({ travels: [], lunches: [] }, travel), other)
    expect(both.travels).toEqual([other, travel])
    expect(withTravel(both, { ...travel, out: ten }).travels).toEqual([{ ...travel, out: ten }, other])
    expect(withLunch(withLunch({ travels: [], lunches }, { ...lunch, plan: 'stage:1.06' }), { ...lunch, minutes: 30 }).lunches.map((l) => [l.plan, l.minutes])).toEqual([['stage:1.05', 30], ['stage:1.06', 0]])
  })
  it('keeps only the last ones', () => {
    let kept = readTravel(null)
    for (let day = 1; day <= 30; day++) kept = withTravel(kept, { for: String(day) })
    expect([kept.travels.length, kept.travels[0].for]).toEqual([12, '30'])
  })
  it('is for one hike, day and start station', () =>
    expect(new Set([travel.for, travelScope('stage:1.05', '2027-01-04', '~', 'Bern'), travelScope('stage:1.06', '2027-01-03', '~', 'Bern'), travelScope('stage:1.05', '2027-01-03', '~', null)]).size).toBe(4))
})
