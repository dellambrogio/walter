import { useState, useSyncExternalStore } from 'react'
import type { Activity } from '../activities/activities'
import { APP_VERSION } from '../../storage/version'
import { feedbackUrl } from './feedback'
import { BottomSheet } from '../mobile/BottomSheet'

const onConnection = (listener: () => void) => {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

type Props = {
  activity: Activity
  onClose: () => void
  onBack?: () => void
}

/** The feedback form, Tally's, in a frame: loaded only once this is open, so nothing of theirs runs before. */
export function FeedbackDialog({ activity, onClose, onBack }: Props) {
  const online = useSyncExternalStore(onConnection, () => navigator.onLine)
  const [started, setStarted] = useState(online) // stays once shown: a connection lost while writing doesn't lose the text
  const [loaded, setLoaded] = useState(false)
  if (online && !started) setStarted(true)
  return (
    <BottomSheet title="Send feedback" tall onClose={onClose} onBack={onBack}>
      <div className="m-feedback">
        {!online && <p role="status">You’re offline. Sending feedback needs a connection.</p>}
        {started && (
          <>
            {!loaded && <p className="muted" role="status">Loading the form…</p>}
            <iframe className="feedback-form" title="Feedback form" src={feedbackUrl('embed', APP_VERSION, activity)} referrerPolicy="origin" onLoad={() => setLoaded(true)} />
            <p className="muted">
              Your answers go to <a href="https://tally.so/help/privacy-policy" target="_blank" rel="noreferrer">Tally</a>, with Walter’s version and the
              activity. Form not showing?{' '}
              <a href={feedbackUrl('page', APP_VERSION, activity)} target="_blank" rel="noreferrer">
                Open in a new tab ↗
              </a>
            </p>
          </>
        )}
      </div>
    </BottomSheet>
  )
}
