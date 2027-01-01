// Links to Mobility's car sharing: a station, to book a car there

import { swissTime } from '../data_providers/sbb/clock'
import type { CarSharingProperties } from '../data_providers/sharedmobility/api'

const BOOK = 'https://mobility.ch/en/location' // Mobility's own station finder
const RENT_FROM = '08:00' // on the hiking day, Swiss time
const RENT_TO = '18:00'

/** The station on mobility.ch: "mobility:69910" -> its finder at station 69910, for the hiking day if it's one to
 *  come ('' or a past day: Mobility's own default, from now) */
export function bookingUrl({ id }: Pick<CarSharingProperties, 'id'>, day: string, now = new Date()): string {
  const params = new URLSearchParams({ location: `s${id.replace(/^mobility:/, '')}` })
  const start = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(swissTime(day, RENT_FROM)) : null
  if (start && start > now) {
    params.set('start', start.toISOString())
    params.set('return', new Date(swissTime(day, RENT_TO)).toISOString())
  }
  return `${BOOK}?${params}`
}
