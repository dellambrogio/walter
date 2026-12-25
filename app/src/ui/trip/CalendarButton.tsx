import { useSyncExternalStore } from 'react'
import { loadCalendar, onCalendarChange, type CalendarApp } from '../../storage/store'
import { CalendarPageIcon } from '../route/toolbarIcons'
import { downloadIcs, googleCalendarLink, googleTip, icsTip, outlookCalendarLink, outlookTip, type DayPlan } from './calendar'

/** Each calendar's name, how the day gets there (a link, or the .ics file), and its tooltip */
const CALENDAR: Record<CalendarApp, { name: string; link?: (plan: DayPlan) => string; tip: () => string }> = {
  google: { name: 'Google Calendar', link: googleCalendarLink, tip: googleTip },
  apple: { name: 'Apple Calendar', tip: icsTip },
  microsoft: { name: 'Outlook', link: outlookCalendarLink, tip: outlookTip },
}

/** Add to calendar, on the Plan's title row, or in a stage's mini dock (`bar`: its text below its icon, as the others there): puts the day in the calendar chosen in the settings (Google's at first),
 *  in one click: Google Calendar's page (the Calendar app on Android), the .ics file (Apple Calendar opens it, as
 *  most calendar apps) or Outlook on the web. Greyed out without a plan. */
export function CalendarButton({ plan, bar = false }: { plan: DayPlan | null; bar?: boolean }) {
  const { name, link, tip } = CALENDAR[useSyncExternalStore(onCalendarChange, loadCalendar)]
  const label = plan ? `Add the day to ${name}: ${tip()}. The calendar is chosen in Settings` : 'Add to calendar: choose a start station and a connection first'
  const content = (
    <>
      <CalendarPageIcon day={plan?.day ?? ''} />
      {bar ? <span className="bar-label">Calendar</span> : 'Add to calendar'}
    </>
  )
  const button = plan && link ? (
    // a real link: a new tab opened by a script could be blocked
    <a href={link(plan)} target="_blank" rel="noreferrer" title={label} aria-label={bar ? 'Add to calendar' : undefined}>
      {content}
    </a>
  ) : (
    <button type="button" disabled={!plan} title={label} aria-label={bar ? 'Add to calendar' : undefined} onClick={() => plan && downloadIcs(plan)}>
      {content}
    </button>
  )
  return bar ? button : <div className="calendar-button">{button}</div>
}
