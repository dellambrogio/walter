import { useEffect, useRef, useState } from 'react'
import { CalendarPageIcon } from '../route/toolbarIcons'
import { downloadIcs, googleCalendarLink, googleTip, icsTip, type DayPlan } from './calendar'

/** Add to calendar, on the Plan's title row: a small menu with the .ics file (any calendar app) and Google Calendar's page
 *  (the Calendar app on Android). Greyed out without a plan. */
export function CalendarButton({ plan }: { plan: DayPlan | null }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => box.current?.contains(e.target as Node) || setOpen(false)
    // Capture phase, so Escape closes the menu and not the whole stage panel
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      e.stopImmediatePropagation()
    }
    document.addEventListener('pointerdown', away)
    window.addEventListener('keydown', key, true)
    return () => {
      document.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', key, true)
    }
  }, [open])
  const label = plan ? 'Add the day to your calendar' : 'Add to calendar: choose a start station and a connection first'
  return (
    <div className="calendar-button" ref={box}>
      <button type="button" disabled={!plan} title={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <CalendarPageIcon day={plan?.day ?? ''} />
        Add to calendar
      </button>
      {open && plan && (
        <div className="calendar-menu" role="menu">
          <button
            type="button"
            role="menuitem"
            title={icsTip()}
            onClick={() => {
              downloadIcs(plan)
              setOpen(false)
            }}
          >
            Calendar file (.ics)
          </button>
          <a role="menuitem" href={googleCalendarLink(plan)} target="_blank" rel="noreferrer" title={googleTip()} onClick={() => setOpen(false)}>
            Google Calendar ↗
          </a>
        </div>
      )}
    </div>
  )
}
