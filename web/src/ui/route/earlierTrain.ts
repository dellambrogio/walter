// An earlier connection for a hike that ends too close to sunset, or after it: offered in the warning at the top of its
// panel (DayWarning.tsx), a click picks it in the Plan. Without one, how short a hike would do.

import { useEffect, useState } from 'react'
import { tripsArrivingBy, type Trip } from '../../data_providers/sbb/api'
import { hhmm, minutesOf, swissTime } from '../../data_providers/sbb/clock'

/** No one is sent to a train before this (minutes since midnight): also leaves out the night's */
const FIRST_TRAIN = 5 * 60

/** Minutes since midnight. walk: from the stop to the start; hike: its hours and lunch */
export type DayOut = { day: string; walk: number; hike: number; sunset: number }

/** The arrival at the stop that ends the hike `left` minutes before sunset */
export const arriveBy = ({ walk, hike, sunset }: DayOut, left: number) => Math.floor(sunset) - left - hike - walk

/** The last of the trips there that arrives in time, leaves at a decent hour and hasn't left yet; null: none */
export function lastInTime(trips: Trip[], day: string, by: number, now: number): Trip | null {
  const fit = trips.filter((t) => {
    const depart = minutesOf(t.depart, day)
    return t.depart.slice(0, 10) === day && depart >= FIRST_TRAIN && minutesOf(t.arrive, day) <= by && swissTime(day, hhmm(depart)) > now
  })
  return fit.sort((a, b) => a.depart.localeCompare(b.depart) || b.arrive.localeCompare(a.arrive)).at(-1) ?? null
}

/** The longest hike, in minutes of walking to the half hour, that ends `wanted` minutes before sunset with the same
 *  connection, when this one of `walking` minutes ends `left` before; null: under an hour, not worth saying */
export function hikeThatFits(walking: number, left: number, wanted: number): number | null {
  const fits = Math.floor((walking - (wanted - left)) / 30) * 30
  return fits >= 60 ? fits : null
}

/** trip null: there's none */
export type Earlier = { trip: Trip | null; left: number }
type Ask = DayOut & { origin: string; stopId: string; left: number; wanted: number }

/** Asks the timetable for an earlier connection: the last one that leaves the daylight `wanted`, else, where the hike ends
 *  after sunset, the last one that ends it before. null: nothing asked, no answer yet, or the timetable can't be reached */
export function useEarlierTrain(ask: Ask | null): Earlier | null {
  const key = ask ? JSON.stringify(ask) : ''
  const [found, setFound] = useState<{ key: string; earlier: Earlier } | null>(null)
  useEffect(() => {
    if (!key) return
    const a = JSON.parse(key) as Ask
    const controller = new AbortController()
    const look = async (left: number): Promise<Trip | null> => {
      const by = arriveBy(a, left)
      if (by <= FIRST_TRAIN) return null
      return lastInTime(await tripsArrivingBy(a.origin, a.stopId, a.day, hhmm(by), controller.signal), a.day, by, Date.now())
    }
    const run = async () => {
      const trip = (await look(a.wanted)) ?? (a.left < 0 ? await look(1) : null)
      const left = trip ? Math.floor(a.sunset) - a.hike - a.walk - minutesOf(trip.arrive, a.day) : a.left
      if (!controller.signal.aborted) setFound({ key, earlier: { trip, left } })
    }
    run().catch(() => {}) // the warning stands without an offer
    return () => controller.abort()
  }, [key])
  return found?.key === key ? found.earlier : null
}
