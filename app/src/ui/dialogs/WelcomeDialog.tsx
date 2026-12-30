import { useEffect, useRef, useState } from 'react'
import type { Origin } from '../../storage/store'
import { loadLunch, loadWeekday, saveOrigin } from '../../storage/store'
import { DepartureField, LunchField, StationField, TransitField, WeekdayField } from './settingsFields'
import { useNoTransit } from '../trip/useNoTransit'
import { CloseIcon } from '../shared/CloseIcon'
import { WelcomeArt } from './WelcomeArt'

type Props = {
  origin: Origin | null
  onOrigin: (origin: Origin | null) => void
  onWeekday: (day: number | null) => void // saves the usual hiking weekday (and moves the hiking day to the next one, or to tomorrow)
  onClose: () => void // done or skipped: it isn't shown again
  start?: number // the step it opens on (the #ui page shows both)
}

const STEPS = 2

/** A new visitor's first look, in two steps: the start station (and what Walter is), then the hiking day. Skipped at
 *  any time; each setting is saved as it's picked
 *  (the same fields as in Settings, where they can be changed later). */
export function WelcomeDialog({ origin, onOrigin, onWeekday, onClose, start = 0 }: Props) {
  const [step, setStep] = useState(start)
  const title = useRef<HTMLHeadingElement>(null)
  const shown = useRef(start)
  // Another step: its title read out, and the keyboard goes on from its top
  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    title.current?.focus({ preventScroll: true })
  }, [step])
  const [lunch, setLunch] = useState(loadLunch)
  const [weekday, setWeekday] = useState(loadWeekday)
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

  // No closing on a click outside, unlike Settings: a stray tap on the map would lose it for good
  return (
    <div className="dialog-backdrop">
      <section className="dialog welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <WelcomeArt step={step} />
        <button className="close pill" aria-label="Skip" title="Skip" onClick={onClose}>
          <CloseIcon />
        </button>
        {/* the middle scrolls on a short screen (a phone, landscape): the picture and the buttons stay in view */}
        <div className="welcome-body" key={step}>
          <h2 id="welcome-title" ref={title} tabIndex={-1}>{step === 0 ? 'Welcome to Walter' : 'Your hiking day'}</h2>
          {step === 0 ? (
            <>
              <p>Hikes all over Switzerland, with the weather and the train there and back. Where do you leave from?</p>
              <StationField origin={origin} onOrigin={choose} />
              <TransitField id="welcome-transit" />
              {origin && !noTransit && <DepartureField origin={origin} onOrigin={choose} />}
              <p className="settings-hint">{noTransit ? 'The station is for the distance to each hike.' : 'For the distance to each hike and the connections there and back.'}</p>
            </>
          ) : (
            <>
              <p>Always out on the same day? Walter can start on it, and plan your lunch break.</p>
              <WeekdayField
                id="welcome-weekday"
                value={weekday}
                onChange={(day) => {
                  setWeekday(day)
                  onWeekday(day)
                }}
              />
              <LunchField id="welcome-lunch" value={lunch} onChange={setLunch} />
              <p className="settings-hint">Kept in this browser only. Change it any time in ☰ → Settings.</p>
            </>
          )}
        </div>
        <div className="welcome-actions">
          <span className="welcome-dots" role="img" aria-label={`Step ${step + 1} of ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => <span key={i} className={i === step ? 'on' : undefined} />)}
          </span>
          <button onClick={onClose}>Skip</button>
          {step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}
          {step < STEPS - 1 ? (
            <button className="primary" onClick={() => setStep(step + 1)}>Next</button>
          ) : (
            <button className="primary" onClick={onClose}>Done</button>
          )}
        </div>
      </section>
    </div>
  )
}
