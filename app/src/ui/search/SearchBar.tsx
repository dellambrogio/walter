import { type ReactNode, useRef } from 'react'
import type { Place } from '../../data_providers/geoadmin/api'
import { addRecent } from '../../storage/recentSearches'

type Props = {
  menu: ReactNode // the app menu (☰ Walter: About, Data and Settings), at the bar's left end
  label: string // what it searches
  text: string // the words, which filter the list and the map
  place: Place | null // the place picked: its name stands in the box, and filters nothing
  onText: (text: string) => void // typed or cleared: the place picked goes too
  visible: boolean // the results
  onVisible: (visible: boolean) => void
}

/** The search bar, the hikes' and the trails': ☰ Walter, the box, × while there's something in it (the only thing that
 *  clears it), and the lens, which shows and hides the results */
export function SearchBar({ menu, label, text, place, onText, visible, onVisible }: Props) {
  const box = useRef<HTMLInputElement>(null)
  const value = place?.name ?? text
  return (
    <div className="search-bar">
      {menu}
      <input ref={box} className="search" type="search" placeholder={label} aria-label={label} enterKeyHint="search"
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          if (text.trim().length > 1) addRecent({ kind: 'words', text: text.trim() })
          e.currentTarget.blur() // phone: Search on the keyboard puts it away to show the results
        }}
        value={value} onFocus={() => onVisible(true)} onClick={() => onVisible(true)} onChange={(e) => { onText(e.target.value); onVisible(true) }} />
      {value && (
        <button className="disc inner search-clear" aria-label="Clear the search" title="Clear the search"
          onClick={() => {
            onText('')
            if (visible) box.current?.focus() // to search again
          }}>
          ×
        </button>
      )}
      <button className="results-toggle" onClick={() => onVisible(!visible)} aria-expanded={visible}
        aria-label={visible ? 'Hide results' : 'Show results'} title={visible ? 'Hide results' : 'Show results'}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {visible ? <path d="M15 5l-7 7 7 7" /> : <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 20 20" /></>}
        </svg>
      </button>
    </div>
  )
}
