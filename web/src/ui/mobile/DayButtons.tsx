// What to do with a planned day: its tickets and the calendar, in My Hikes' drawing sheet (Plan's Go? has them in its day plan)

import { CalendarButton } from '../trip/CalendarButton'
import type { DayPlan } from '../trip/calendar'
import { SbbLogo } from '../trip/SbbLogo'

export function DayButtons({ plan }: { plan: DayPlan | null }) {
  const { out, back } = plan?.tickets ?? {}
  return (
    <div className="m-grid m-ready">
      {out?.app && <a className="m-second" href={out.app} target="_blank" rel="noreferrer"><SbbLogo />Ticket there ↗</a>}
      {back?.app && <a className="m-second" href={back.app} target="_blank" rel="noreferrer"><SbbLogo />Ticket back ↗</a>}
      <CalendarButton plan={plan} />
    </div>
  )
}
