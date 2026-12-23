import { GlyphView } from '../dock/gallery'
import { COLORS, parseGallery } from './gallery'
import { activityIcon, type Activity } from './activities'

type Props = { activities: Activity[]; activity: Activity; onActivity: (activity: Activity) => void; onEdit: () => void } // activities: the built-in ones, then the visitor's own; onEdit: the Activities dialog

/** The activity switch's popover, above its icon in the dock (LayerDock): the activities, and last Edit activities… (the
 *  Activities dialog: make and edit your own). */
export function ActivityChoices({ activities, activity, onActivity, onEdit }: Props) {
  return (
    <div className="activity-pop">
      <div className="activity-choices" role="radiogroup" aria-label="Activity">
        {activities.map((m) => (
          <button key={m.id} role="radio" aria-checked={m.id === activity.id} className={`activity-choice ${activityClass(m)}`} onClick={() => onActivity(m)}>
            <ActivityBadge activity={m} className="activity-dot" />
            {m.name}
          </button>
        ))}
      </div>
      <button className="activity-edit" onClick={onEdit}>
        Edit activities…
      </button>
    </div>
  )
}

/** The current activity in the dock, a selector and not a layer: its glyph, white on its colour, its name (the short one
 *  where there's little room: the CSS shows one of the two) and an arrow */
export function ActivityPill({ activity }: { activity: Activity }) {
  return (
    <span className="activity-pill">
      <ActivityBadge activity={activity} className="dock-icon activity-tile" />
      <span className="activity-pill-name">{activity.name}</span>
      <span className="activity-pill-name short">{activity.short ?? activity.name}</span>
      <svg className="activity-pill-arrow" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
    </span>
  )
}

/** Its colour: summer's or winter's (in the CSS), or its icon's (a custom or a sports activity) */
const ownIcon = (m: Activity) => !!(m.custom || m.icon)
const activityClass = (m: Activity) => (m.custom ? 'custom' : m.id)
const activityStyle = (m: Activity) => {
  const icon = ownIcon(m) ? parseGallery(activityIcon(m)) : null
  return icon ? { background: COLORS[icon.color] } : undefined
}

/** An activity's badge: its glyph, white on its colour (round in the switch's popover and the Activities dialog) */
export function ActivityBadge({ activity, className = 'activity-dot' }: { activity: Activity; className?: string }) {
  return (
    <span className={`${className} ${activityClass(activity)}`} style={activityStyle(activity)} aria-hidden="true">
      <ActivityGlyph activity={activity} />
    </span>
  )
}

/** An activity's glyph, from the gallery: a boot, snowshoes, a bike, a skier, or the one chosen for the visitor's own */
function ActivityGlyph({ activity }: { activity: Activity }) {
  const icon = parseGallery(activityIcon(activity))
  return icon && <GlyphView glyph={icon.glyph} />
}
