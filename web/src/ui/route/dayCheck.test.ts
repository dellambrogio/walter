import { describe, expect, it } from 'vitest'
import { dayReasons, dayStatus } from './dayCheck'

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

  it('warns of gusts from 60 km/h, and advises against them from 90', () => {
    expect(dayReasons({ ...none, gust: 59 })).toEqual([])
    expect(dayReasons({ ...none, gust: 60 })).toMatchObject([{ bad: false }])
    expect(dayReasons({ ...none, gust: 102 })).toMatchObject([{ bad: true, text: 'Gusts of up to 102 km/h on the way' }])
  })

  it('says how much of the way has deep snow', () => {
    const text = (deepKm: number, km = 17) => dayReasons({ ...none, snowCm: 60, deep: { deepKm, km } })[0].text
    expect(text(2.2)).toBe('Up to about 60 cm of snow on the way, 30 cm or more on about 10% of it')
    expect(text(0.3)).toBe('Up to about 60 cm of snow on the way, 30 cm or more on a short part of it')
    expect(text(16.5)).toBe('Up to about 60 cm of snow on the way, 30 cm or more nearly all the way')
    expect(dayReasons({ ...none, snowCm: 20, deep: { deepKm: 0, km: 17 } })[0].text).toBe('Up to about 20 cm of snow on the way')
  })

  it('warns of an end close to sunset, and advises against one after it', () => {
    expect(dayReasons({ ...none, end: SUNSET - 59, sunset: SUNSET })).toMatchObject([{ bad: false, text: 'You finish only 59 min before sunset' }])
    expect(dayReasons({ ...none, end: SUNSET, sunset: SUNSET })).toMatchObject([{ bad: false, text: 'You finish at sunset' }])
    expect(dayReasons({ ...none, end: SUNSET + 19, sunset: SUNSET })).toMatchObject([{ bad: true, text: 'You finish 19 min after sunset' }])
    expect(dayReasons({ ...none, end: SUNSET + 90, sunset: SUNSET })).toMatchObject([{ text: 'You finish 1 h 30 after sunset' }])
  })
})

describe('what was checked', () => {
  const fine = { closures: [], danger: 'low' as const, snowCm: 4, onSnow: false }

  it('says what was found where there is no warning', () => {
    expect(dayStatus(fine)).toEqual({ found: ['no closures found', 'avalanche danger below level 3', 'up to about 4 cm of snow'], asking: [], unchecked: [] })
    expect(dayStatus({ ...fine, snowCm: 86 }).found).not.toContain('up to about 90 cm of snow') // in the warning
    expect(dayStatus({ ...fine, snowCm: 86, onSnow: true }).found).toContain('up to about 90 cm of snow')
  })

  it('says it of the wind too, but not of a wind in the warning', () => {
    expect(dayStatus({ ...fine, gust: 40 }).found).toContain('gusts below 60 km/h')
    expect(dayStatus({ ...fine, gust: 70 }).found).toHaveLength(3)
    expect(dayStatus({ ...fine, gust: null }).unchecked).toMatchObject([{ what: 'wind' }])
  })

  it('tells not checked and still asked from nothing found', () => {
    expect(dayStatus({ closures: 'failed', danger: 'unrated', snowCm: 'none', onSnow: false })).toMatchObject({ found: [], unchecked: [{ what: 'closures' }, { what: 'avalanches' }, { what: 'snow' }] })
    expect(dayStatus({ closures: null, danger: null, snowCm: null, onSnow: false })).toEqual({ found: [], asking: ['closures', 'avalanches', 'snow'], unchecked: [] })
    // a ski trail: too little snow is in the warning, and nobody reports its closures
    expect(dayStatus({ ...fine, closures: 'unknown', snowCm: 3, onSnow: true, bare: true })).toMatchObject({ found: ['avalanche danger below level 3'], unchecked: [{ what: 'closures' }] })
    expect(dayReasons({ snowCm: null, end: null, sunset: null, bare: 3 })).toMatchObject([{ bad: false, short: 'hardly any snow' }])
    expect(dayStatus({ ...fine, danger: 'off' })).toMatchObject({ found: ['no closures found', 'up to about 4 cm of snow'], unchecked: [] })
  })
})
