import type { Place } from '../../data_providers/geoadmin/api'

// Places named like the search (towns, regions, peaks, valleys, lakes: swisstopo's names, asked live), above the
// hikes or trails it lists; picking one moves the map there

type Props = {
  places: Place[]
  onPick: (place: Place) => void
}

export function PlaceResults({ places, onPick }: Props) {
  if (!places.length) return null
  return (
    <section className="place-results" aria-label="Places">
      <h3 className="place-results-head muted">Places</h3>
      <ol>
        {places.map((p) => (
          <li key={p.id}>
            <button onClick={() => onPick(p)} title={`Show ${p.name} on the map`}>
              <PinIcon />
              <span className="result-text">
                <strong>{p.name}</strong>
                <span className="muted">{[p.kind, p.where].filter(Boolean).join(' · ')}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

function PinIcon() {
  return (
    <svg className="place-pin" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="8" cy="6.5" r="1.8" fill="currentColor" />
    </svg>
  )
}
