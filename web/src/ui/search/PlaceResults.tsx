import { useState } from 'react'
import type { Place } from '../../data_providers/geoadmin/api'

// Places named like the search (towns, regions, peaks, valleys, lakes: swisstopo's names, asked live), above the
// hikes or trails it lists: the best three, the others behind More places; picking one moves the map there

const FIRST = 3

type Props = {
  text: string // the search they answer
  places: Place[]
  onPick: (place: Place) => void
}

export function PlaceResults({ text, places, onPick }: Props) {
  const [allFor, setAllFor] = useState<string | null>(null) // the search whose More places was clicked
  if (!places.length) return null
  return (
    <section className="place-results" aria-label="Places">
      <h3 className="place-results-head muted">Places</h3>
      <ol>
        {(allFor === text ? places : places.slice(0, FIRST)).map((p) => (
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
        {allFor !== text && places.length > FIRST && (
          <li>
            <button className="more-places" onClick={() => setAllFor(text)}>
              More places ({places.length - FIRST})
            </button>
          </li>
        )}
      </ol>
    </section>
  )
}

export function PinIcon() {
  return (
    <svg className="place-pin" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="8" cy="6.5" r="1.8" fill="currentColor" />
    </svg>
  )
}
