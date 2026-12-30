import { Sparkles } from 'lucide-react'

/** The panel Good hikes (ui/suggest), or what the activity has in their place */
export type SuggestControls = {
  label: string // "Good hikes"
  day: string // the hiking day, in words
  onOpen: () => void
}

/** The way to the panel Good hikes, beside the filter chip; in a narrow window its icon alone */
export function SuggestChip({ suggest: { label, day, onOpen } }: { suggest: SuggestControls }) {
  return (
    <button className="suggest-chip" aria-label={label} title={`${label} for ${day}`} onClick={onOpen}>
      <Sparkles size={16} aria-hidden="true" />
      <span className="suggest-chip-name">{label}</span>
    </button>
  )
}

/** The same in words, first in the results while the box is empty: on a phone, where the chip is only an icon */
export function SuggestRow({ suggest: { label, day, onOpen } }: { suggest: SuggestControls }) {
  return (
    <section className="place-results suggest-row" aria-label="Suggestions">
      <ol>
        <li>
          <button onClick={onOpen}>
            <Sparkles className="place-pin" size={16} aria-hidden="true" />
            <span className="result-text">
              <strong>{label} for {day}</strong>
            </span>
          </button>
        </li>
      </ol>
    </section>
  )
}
