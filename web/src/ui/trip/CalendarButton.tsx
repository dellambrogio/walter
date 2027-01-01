import { useSyncExternalStore } from 'react'
import { loadCalendar, onCalendarChange, type CalendarApp } from '../../storage/store'
import { CalendarPageIcon } from '../route/toolbarIcons'
import { downloadIcs, googleCalendarLink, googleTip, icsTip, outlookCalendarLink, outlookTip } from '../../xlinks/calendar'
import type { DayPlan } from './dayPlan'

/** Each calendar's name, how the day gets there (a link, or the .ics file), and its tooltip */
const CALENDAR: Record<CalendarApp, { name: string; link?: (plan: DayPlan) => string; tip: () => string }> = {
  google: { name: 'Google Calendar', link: googleCalendarLink, tip: googleTip },
  apple: { name: 'Apple Calendar', tip: icsTip },
  microsoft: { name: 'Outlook', link: outlookCalendarLink, tip: outlookTip },
}

/** Add to calendar, on the Plan's title row: puts the day in the calendar chosen in the settings (Google's at first),
 *  in one click: Google Calendar's page (the Calendar app on Android), the .ics file (Apple Calendar opens it, as
 *  most calendar apps) or Outlook on the web. Greyed out without a plan. */
export function CalendarButton({ plan }: { plan: DayPlan | null }) {
  const { name, link, tip } = CALENDAR[useSyncExternalStore(onCalendarChange, loadCalendar)]
  const label = plan ? `Add the day to ${name}: ${tip()}. The calendar is chosen in Settings` : 'Add to calendar: choose a start station and a connection first'
  const content = (
    <>
      <CalendarPageIcon day={plan?.day ?? ''} />
      Add to calendar
    </>
  )
  const button = plan && link ? (
    // a real link: a new tab opened by a script could be blocked
    <a href={link(plan)} target="_blank" rel="noreferrer" title={label}>
      {content}
    </a>
  ) : (
    <button type="button" disabled={!plan} title={label} onClick={() => plan && downloadIcs(plan)}>
      {content}
    </button>
  )
  return <div className="calendar-button">{button}</div>
}
