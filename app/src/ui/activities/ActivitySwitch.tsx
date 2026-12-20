import { useEffect, useRef, useState } from 'react'
import { GlyphView } from '../dock/gallery'
import { COLORS, parseGallery } from './gallery'
import { activityIcon, type Activity } from './activities'

type Props = { activities: Activity[]; activity: Activity; onActivity: (activity: Activity) => void; onEdit: () => void } // activities: the built-in ones, then the visitor's own; onEdit: the Activities dialog

/** The activity switcher, bottom left: a round button in the current activity's colour, popping up the activities above it,
 *  and last Edit activities… (the Activities dialog: make and edit your own). */
export function ActivitySwitch({ activities, activity, onActivity, onEdit }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(false)
    // Capture phase, so Escape closes the pop and not a panel
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      e.stopImmediatePropagation()
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  if (activities.length < 2) return null
  return (
    <div className="activity-switch" ref={ref}>
      {open && (
        <div className="activity-pop">
          <div className="activity-choices" role="radiogroup" aria-label="Activity">
          {activities.map((m) => (
            <button key={m.id} role="radio" aria-checked={m.id === activity.id} className={`activity-choice ${activityClass(m)}`}
              onClick={() => { onActivity(m); setOpen(false) }}>
              <ActivityBadge activity={m} className="activity-dot" />
              {m.name}
            </button>
          ))}
          </div>
          <button className="activity-edit" onClick={() => { setOpen(false); onEdit() }}>
            Edit activities…
          </button>
        </div>
      )}
      <button className={`activity-button ${activityClass(activity)}`} style={activityStyle(activity)} aria-label={`Activity: ${activity.name}`} title={`${activity.name} activity: change`}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <ActivityGlyph activity={activity} />
      </button>
    </div>
  )
}

/** Its colour: summer's or winter's (in the CSS), or its icon's (a custom or a sports activity) */
const ownIcon = (m: Activity) => !!(m.custom || m.icon)
const activityClass = (m: Activity) => (m.custom ? 'custom' : m.id)
const activityStyle = (m: Activity) => {
  const icon = ownIcon(m) ? parseGallery(activityIcon(m)) : null
  return icon ? { background: COLORS[icon.color] } : undefined
}

/** An activity's round badge: its glyph, white on its colour (in the switcher and the Activities dialog) */
export function ActivityBadge({ activity, className = 'activity-dot' }: { activity: Activity; className?: string }) {
  return (
    <span className={`${className} ${activityClass(activity)}`} style={activityStyle(activity)} aria-hidden="true">
      <ActivityGlyph activity={activity} />
    </span>
  )
}

/** A custom or sports activity's glyph from the gallery; summer's and winter's own */
function ActivityGlyph({ activity }: { activity: Activity }) {
  const icon = ownIcon(activity) ? parseGallery(activityIcon(activity)) : null
  return icon ? <GlyphView glyph={icon.glyph} /> : <ActivityIcon id={activity.id} />
}

/** A sun for summer, a snowflake for winter, a dot for any other activity */
function ActivityIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {id === 'hiking' ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
        </>
      ) : id === 'winter-hiking' ? (
        <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2M3.5 10.5l3.1-.6-1-3M20.5 13.5l-3.1.6 1 3M3.5 13.5l3.1.6-1 3M20.5 10.5l-3.1-.6 1-3" />
      ) : (
        <circle cx="12" cy="12" r="5" />
      )}
    </svg>
  )
}
