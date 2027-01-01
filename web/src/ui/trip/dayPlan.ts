// The planned day, as the trip planner has it, and what it's planned around in words

import type { Stop, Trip } from '../../data_providers/sbb/api'

/** One way's ticket links (ticketLink). Both, as the event may be made on a computer and opened on a phone */
export type Tickets = { app: string | null; web: string | null }

/** ride: by bike or on skates */
export type DayKind = 'hike' | 'ride' | 'ski' | 'sledge'

export type DayPlan = {
  day: string // "YYYY-MM-DD"
  title: string // "Hike: Weisstannen → Elm"
  kind?: DayKind // a hike unless said
  origin: string
  startStop: string
  endStop: string
  out: Trip | null // null: without public transport, or it starts at home
  back: Trip | null
  home?: { start: boolean; end: boolean } // by public transport, but it starts or ends at the start station: nothing to take
  hike: { start: number; end: number; lunch: number; time_h: number } // minutes since midnight of the day
  readyAt: number // at the stop after the hike
  url: string // back to this plan in Walter
  tickets?: { out: Tickets; back: Tickets } // to buy the tickets of the picked connections
  stops?: { start: Stop | null; end: Stop | null } // where the rides end and start, and the walks (and lifts) to the trail
}

/** What the day is planned around, in words */
const WORDS: Record<DayKind, { one: string; doing: string }> = {
  hike: { one: 'hike', doing: 'hiking' }, ride: { one: 'ride', doing: 'riding' }, ski: { one: 'ski trail', doing: 'skiing' }, sledge: { one: 'sledge run', doing: 'sledging' },
}
export const dayWord = ({ kind = 'hike' }: { kind?: DayKind }) => WORDS[kind].one
export const dayDoing = ({ kind = 'hike' }: { kind?: DayKind }) => WORDS[kind].doing

/** Not the one without public transport */
export const byTransit = (plan: DayPlan) => !!(plan.out || plan.back || plan.home)
