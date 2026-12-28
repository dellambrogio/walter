import { useEffect, useState } from 'react'
import type { Origin } from '../../storage/store'
import { loadLunch, loadWeekday, saveOrigin } from '../../storage/store'
import { DepartureField, LunchField, StationField, WeekdayField } from './settingsFields'
import { CloseIcon } from '../shared/CloseIcon'

type Props = {
  origin: Origin | null
  onOrigin: (origin: Origin | null) => void
  onWeekday: (day: number | null) => void // saves the usual hiking weekday (and moves the hiking day to the next one, or to tomorrow)
  onClose: () => void // done or skipped: it isn't shown again
}

/** A new visitor's first look: what Walter is, and the settings worth setting first, each saved as it's picked
 *  (the same fields as in Settings, where they can be changed later). */
export function WelcomeDialog({ origin, onOrigin, onWeekday, onClose }: Props) {
  const [lunch, setLunch] = useState(loadLunch)
  const [weekday, setWeekday] = useState(loadWeekday)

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

  // No closing on a click outside, unlike Settings: a stray tap on the map would lose it for good
  return (
    <div className="dialog-backdrop">
      <section className="dialog welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <header>
          <h2 id="welcome-title">Welcome to Walter</h2>
          <button className="close pill" aria-label="Skip" title="Skip" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        {/* the middle scrolls on a short screen (a phone, landscape): the title and Skip / Done stay in view */}
        <div className="welcome-body">
          <p>
            Hikes in Switzerland on a map: SchweizMobil's stages, the weather, and the public transport there and
            back. A few settings first, all optional.
          </p>

          <section className="settings-section">
            <h3>Where you leave from</h3>
            <StationField origin={origin} onOrigin={choose} />
            {origin && <DepartureField origin={origin} onOrigin={choose} />}
            <p className="settings-hint">For the distance to each hike and the connections there and back.</p>
          </section>

          <section className="settings-section">
            <h3>Your hiking day</h3>
            <WeekdayField
              id="welcome-weekday"
              value={weekday}
              onChange={(day) => {
                setWeekday(day)
                onWeekday(day)
              }}
            />
            <LunchField id="welcome-lunch" value={lunch} onChange={setLunch} />
            <p className="settings-hint">The weather and the plans start on this day: tomorrow, or the next such weekday.</p>
          </section>

          <p className="settings-hint welcome-later">Kept in this browser only. Change them any time in ☰ → Settings.</p>
        </div>
        <div className="welcome-actions">
          <button onClick={onClose}>Skip</button>
          <button className="primary" onClick={onClose}>
            Done
          </button>
        </div>
      </section>
    </div>
  )
}
