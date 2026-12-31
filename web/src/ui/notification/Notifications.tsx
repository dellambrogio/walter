// Where the notifications show (notifications.ts): once, in App, over everything. On a phone above the tabs or what's open over them, in a wide window at the bottom of the map

import './notification.css'
import { useShown } from './notifications'

export function Notifications() {
  const notice = useShown()
  // Always there, empty or not: a screen reader reads out what comes into it
  return (
    <div className="notifications" role="status">
      {notice && (
        <div className="notification" key={notice.key}>
          <span>{notice.title && <b>{notice.title} </b>}{notice.text}</span>
          {notice.action && <button type="button" className="notification-action" onClick={notice.action.run}>{notice.action.label}</button>}
          {notice.close && (notice.close.word
            ? <button type="button" className="notification-action" onClick={notice.close.run}>{notice.close.label}</button>
            : <button type="button" className="notification-close" aria-label={notice.close.label} onClick={notice.close.run}>×</button>)}
        </div>
      )}
    </div>
  )
}
