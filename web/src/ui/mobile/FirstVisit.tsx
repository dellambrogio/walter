// A first visit on the phone: what for, then from where. Both can be changed later in the menu. Skipped at any time, but not by a stray tap beside it

import { useEffect, useRef, useState } from 'react'
import { saveOrigin, type Origin } from '../../storage/store'
import type { Activity } from '../activities/activities'
import { StationField, TransitField } from '../dialogs/settingsFields'
import { WelcomeArt } from '../dialogs/WelcomeArt'
import { ActivityChoice } from './ActivityChoice'
import { chosen } from './season'

type Props = { activities: Activity[]; activity: Activity; onActivity: (activity: Activity) => void; origin: Origin | null; onOrigin: (origin: Origin | null) => void; onClose: () => void }

export function FirstVisit({ activities, activity, onActivity, origin, onOrigin, onClose }: Props) {
  const [step, setStep] = useState(0)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [step])
  return (
    <div className="dialog-backdrop">
      <section className="dialog welcome m-first" role="dialog" aria-modal="true" aria-labelledby="first-title">
        <WelcomeArt step={step} />
        <div className="welcome-body" key={step}>
          <h2 id="first-title" ref={title} tabIndex={-1}>{step === 0 ? 'Welcome to Walter' : 'Where do you leave from?'}</h2>
          {step === 0 ? (
            <>
              <p>Hikes all over Switzerland, with the weather and the train there and back. What would you like to do?</p>
              <ActivityChoice activities={activities} activity={activity} onPick={onActivity} />
            </>
          ) : (
            <>
              <StationField origin={origin} onOrigin={(next) => { saveOrigin(next); onOrigin(next) }} />
              <TransitField id="first-transit" />
              <p className="settings-hint">For the hikes near you and the trains there and back. You can change it in the menu, under Walter’s logo.</p>
            </>
          )}
        </div>
        <div className="m-foot">
          <button type="button" className="m-second" onClick={onClose}>Skip</button>
          <button type="button" className="m-main" onClick={() => {
            if (step === 1) return onClose()
            chosen()
            setStep(1)
          }}>{step === 0 ? 'Next' : 'Start'}</button>
        </div>
      </section>
    </div>
  )
}
