// What to do with a planned day: its tickets, the calendar, and what the place adds (Plan's Check: the map, Share)

import type { ReactNode } from 'react'
import { CalendarButton } from '../trip/CalendarButton'
import type { DayPlan } from '../trip/calendar'
import { SbbLogo } from '../trip/SbbLogo'

export function DayButtons({ plan, children }: { plan: DayPlan | null; children?: ReactNode }) {
  const { out, back } = plan?.tickets ?? {}
  return (
    <div className="m-grid m-ready">
      {out?.app && <a className="m-second" href={out.app} target="_blank" rel="noreferrer"><SbbLogo />Ticket there ↗</a>}
      {back?.app && <a className="m-second" href={back.app} target="_blank" rel="noreferrer"><SbbLogo />Ticket back ↗</a>}
      <CalendarButton plan={plan} />
      {children}
    </div>
  )
}
