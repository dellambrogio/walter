import { describe, expect, it } from 'vitest'
import { dayReasons } from './dayCheck'

const none = { snowCm: null, end: null, sunset: null }
const SUNSET = 16 * 60 + 47

describe('what speaks against a hike on its day', () => {
  it('says nothing without a reason, or without the data', () => {
    expect(dayReasons(none)).toEqual([])
    expect(dayReasons({ snowCm: 9, end: SUNSET - 60, sunset: SUNSET })).toEqual([])
    expect(dayReasons({ ...none, end: 1200 })).toEqual([])
  })

  it('warns of snow from 10 cm, and advises against it from 30', () => {
    expect(dayReasons({ ...none, snowCm: 10 })).toMatchObject([{ bad: false }])
    expect(dayReasons({ ...none, snowCm: 29 })).toMatchObject([{ bad: false }])
    expect(dayReasons({ ...none, snowCm: 30 })).toMatchObject([{ bad: true, text: 'Up to about 30 cm of snow on the way' }])
    expect(dayReasons({ ...none, snowCm: 92 })).toMatchObject([{ bad: true, short: '90 cm snow' }])
  })

  it('warns of an end close to sunset, and advises against one after it', () => {
    expect(dayReasons({ ...none, end: SUNSET - 59, sunset: SUNSET })).toMatchObject([{ bad: false, text: 'You finish only 59 min before sunset' }])
    expect(dayReasons({ ...none, end: SUNSET, sunset: SUNSET })).toMatchObject([{ bad: false, text: 'You finish at sunset' }])
    expect(dayReasons({ ...none, end: SUNSET + 19, sunset: SUNSET })).toMatchObject([{ bad: true, text: 'You finish 19 min after sunset' }])
    expect(dayReasons({ ...none, end: SUNSET + 90, sunset: SUNSET })).toMatchObject([{ text: 'You finish 1 h 30 after sunset' }])
  })
})
