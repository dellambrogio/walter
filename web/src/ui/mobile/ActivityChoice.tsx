import type { Activity } from '../activities/activities'

/** What Walter is used for, one of a list */
export function ActivityChoice({ activities, activity, onPick }: { activities: Activity[]; activity: Activity; onPick: (activity: Activity) => void }) {
  return (
    <div role="radiogroup" aria-label="Activity">
      {activities.map((a) => (
        <button key={a.id} type="button" role="radio" aria-checked={a.id === activity.id} className="m-choice" onClick={() => onPick(a)}>{a.name}</button>
      ))}
    </div>
  )
}
