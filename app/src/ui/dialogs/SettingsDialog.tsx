import { useEffect, useState } from 'react'
import type { Origin } from '../../storage/store'
import { loadCalendar, loadLunch, loadTheme, loadWeekday, saveOrigin } from '../../storage/store'
import { CalendarField, DepartureField, LunchField, StationField, ThemeField, TransitField, WeekdayField } from './settingsFields'
import { useNoTransit } from '../trip/useNoTransit'
import { CloseIcon } from '../shared/CloseIcon'

type Props = {
  origin: Origin | null
  onOrigin: (origin: Origin | null) => void
  onWeekday: (day: number | null) => void // saves the usual hiking weekday (and moves the hiking day to the next one, or to tomorrow)
  onClose: () => void
}

/** Start station, hiking day, calendar and interface theme: everything is kept in this browser only. What's kept, its export and Reset are in DataDialog. */
export function SettingsDialog({ origin, onOrigin, onWeekday, onClose }: Props) {
  const [lunch, setLunch] = useState(loadLunch)
  const [weekday, setWeekday] = useState(loadWeekday)
  const [calendar, setCalendar] = useState(loadCalendar)
  const [theme, setTheme] = useState(loadTheme)
  const noTransit = useNoTransit()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const choose = (next: Origin | null) => {
    saveOrigin(next)
    onOrigin(next)
  }

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="dialog" role="dialog" aria-modal="true" aria-label="Settings">
        <header>
          <h2>Settings</h2>
          <button className="close pill" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>

        <section className="settings-section">
          <h3>Transportation</h3>
          <StationField origin={origin} onOrigin={choose} />
          <TransitField id="settings-transit" />
          <p className="settings-hint">{noTransit ? 'The station is for the distance filter.' : 'For the distance filter and the public transport there and back.'}</p>
        </section>

        <section className="settings-section">
          <h3>Hiking day</h3>
          {origin && !noTransit && <DepartureField origin={origin} onOrigin={choose} />}
          <WeekdayField
            id="settings-weekday"
            value={weekday}
            onChange={(day) => {
              setWeekday(day)
              onWeekday(day)
            }}
          />
          <LunchField id="settings-lunch" value={lunch} onChange={setLunch} />
        </section>

        <section className="settings-section">
          <h3>Calendar</h3>
          <CalendarField id="settings-calendar" value={calendar} onChange={setCalendar} />
        </section>

        <section className="settings-section">
          <h3 id="settings-theme">Interface theme</h3>
          <ThemeField id="settings-theme" value={theme} onChange={setTheme} />
        </section>

        {/* each field is saved as it's picked: this closes, as Welcome's Done */}
        <div className="settings-save">
          <button className="primary" onClick={onClose}>
            Save
          </button>
        </div>
      </section>
    </div>
  )
}
