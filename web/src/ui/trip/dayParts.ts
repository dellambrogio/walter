// The parts of a planned day (TripPlanner), for its cards and overview (mobile/DayCards, mobile/DayStrip)

import type { DayKind } from './calendar'
import type { HourWeather } from '../../data_providers/meteoswiss/api'
import type { Trip } from '../../data_providers/sbb/api'

/** When a hike without public transport can start */
export const STARTS = Array.from({ length: 21 }, (_, i) => 6 * 60 + i * 30) // 6:00 to 16:00

/** One way of the day, there or back, as the pull-down offers it */
export type TripWay = {
  label: string // "Bern → Grindelwald"
  trips: Trip[]
  selected: Trip | null
  onPick: (trip: Trip) => void
  onLater: (() => Promise<void>) | null // adds the next ones to trips; null: there are none
  tickets: string | null // the picked one's search at the SBB
  home: string | null // the start station, when it starts or ends there: nothing to take
  none: boolean // the day is without public transport
  onNone: () => void // plan it so
}

/** Times in minutes since midnight of the day */
export type DayProps = {
  strip?: HTMLElement | null // where the day at a glance goes (Plan's summary card); undefined: over the cards, in a card of its own
  day: string
  out: TripWay
  back: TripWay
  hike: { start: number; end: number; lunch: { start: number; minutes: number }; title: string; detail: string; color: string; kind?: DayKind } // color: its line's on the map
  onLunch: (minutes: number) => void
  onStart?: (minutes: number) => void // to pick when the hike starts; without it, the connection there says it
  readyAt: number // at the stop after the hike, walk included
  hours: HourWeather[] // the forecast at the hike that day; empty: none
  place: { lat: number; lon: number } // where the sun rises and sets for the plan: near the trail
}
