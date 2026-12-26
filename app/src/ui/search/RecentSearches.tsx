import { useSyncExternalStore } from 'react'
import { loadRecent, onRecentChange, recentKey, removeRecent, type RecentSearch } from '../../storage/recentSearches'
import { PinIcon } from './PlaceResults'

type Props = {
  shows: (r: RecentSearch) => boolean // those the activity can open
  onPick: (r: RecentSearch) => void
}

/** The last searches (storage/recentSearches.ts), above the list while the box is empty; each with a × of its own */
export function RecentSearches({ shows, onPick }: Props) {
  const recent = useSyncExternalStore(onRecentChange, loadRecent).filter(shows)
  if (!recent.length) return null
  return (
    <section className="place-results recent-searches" aria-label="Recent searches">
      <h3 className="place-results-head muted">Recent</h3>
      <ol>
        {recent.map((r) => {
          const name = r.kind === 'place' ? r.place.name : r.kind === 'words' ? r.text : r.name
          const detail = r.kind === 'place' ? [r.place.kind, r.place.where].filter(Boolean).join(' · ') : r.kind === 'hike' ? r.detail : null
          return (
            <li key={recentKey(r)}>
              <button onClick={() => onPick(r)}>
                {r.kind === 'place' ? <PinIcon /> : <ClockIcon />}
                <span className="result-text">
                  <strong>{name}</strong>
                  {detail && <span className="muted">{detail}</span>}
                </span>
              </button>
              <button className="disc inner" aria-label={`Remove ${name} from the recent searches`} title="Remove" onClick={() => removeRecent(r)}>
                ×
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function ClockIcon() {
  return (
    <svg className="place-pin recent-clock" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.8V8l2.2 1.4" />
    </svg>
  )
}
