import { describe, expect, it } from 'vitest'
import { bookingUrl } from './carSharing'

const station = { id: 'mobility:69910', name: 'Aadorf Bahnhof' }
const now = new Date('2026-12-02T07:00:00Z')

describe('bookingUrl', () => {
  it('opens the station without a day', () => {
    expect(bookingUrl(station, '', now)).toBe('https://mobility.ch/en/location?location=s69910')
  })

  it('books the hiking day from 8 to 18 Swiss time, winter or summer', () => {
    const winter = new URL(bookingUrl(station, '2026-12-05', now)).searchParams
    expect([winter.get('start'), winter.get('return')]).toEqual(['2026-12-05T07:00:00.000Z', '2026-12-05T17:00:00.000Z'])
    const summer = new URL(bookingUrl(station, '2027-07-10', now)).searchParams
    expect(summer.get('start')).toBe('2027-07-10T06:00:00.000Z')
  })

  it('leaves out a day that has begun', () => {
    expect(bookingUrl(station, '2026-11-30', now)).toBe('https://mobility.ch/en/location?location=s69910')
  })
})
