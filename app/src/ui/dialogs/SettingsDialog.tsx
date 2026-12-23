import { useEffect, useState } from 'react'
import type { Origin } from '../../storage/store'
import { loadAnimation, loadCalendar, loadLunch, loadWeekday, saveOrigin } from '../../storage/store'
import { AnimationField, CalendarField, DepartureField, LunchField, StationField, WeekdayField } from './settingsFields'

type Props = {
  origin: Origin | null
  onOrigin: (origin: Origin | null) => void
  onWeekday: (day: number | null) => void // saves the usual hiking weekday (and moves the hiking day to the next one)
  onClose: () => void
}

/** Start station, hiking day, calendar and map: everything is kept in this browser only. What's kept, its export and Reset are in DataDialog. */
export function SettingsDialog({ origin, onOrigin, onWeekday, onClose }: Props) {
  const [lunch, setLunch] = useState(loadLunch)
  const [weekday, setWeekday] = useState(loadWeekday)
  const [calendar, setCalendar] = useState(loadCalendar)
  const [animation, setAnimation] = useState(loadAnimation)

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
          <button className="close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </header>

        <section className="settings-section">
          <h3>Transportation</h3>
          <StationField origin={origin} onOrigin={choose} />
          <p className="settings-hint">For the distance filter and the public transport there and back.</p>
        </section>

        <section className="settings-section">
          <h3>Hiking day</h3>
          {origin && <DepartureField origin={origin} onOrigin={choose} />}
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
          <h3>Map</h3>
          <AnimationField id="settings-animation" value={animation} onChange={setAnimation} />
          <p className="settings-hint">Show moving trains, buses, lifts, hikers and skiers on the selected route.</p>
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
