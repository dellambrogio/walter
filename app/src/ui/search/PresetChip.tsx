import { useState } from 'react'
import { useDismiss } from '../shared/useDismiss'
import type { PresetControls } from './presets'

type Props = {
  controls: PresetControls
  onAll: () => void // opens the Filters drawer
}

/** The one filter chip, beside the search box: the preset on, or how many filters are set. A click opens the presets
 *  and the way to every filter (the Filters drawer); × clears them. */
export function PresetChip({ controls: { presets, current, count, pick, clear }, onAll }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useDismiss<HTMLDivElement>(open, () => setOpen(false))
  const name = presets.find((p) => p.id === current)?.name
  const active = count > 0
  const then = (action: () => void) => () => {
    action()
    setOpen(false)
  }
  return (
    <div className="filter-row" ref={ref}>
      <span className={`preset-chip${active ? ' active' : ''}`}>
        <button className="preset-chip-open" aria-expanded={open} aria-haspopup="dialog" title="Filter presets" onClick={() => setOpen(!open)}>
          <FiltersIcon />
          <span className="preset-chip-name">{name ?? (active ? `Filters · ${count}` : 'Filters')}</span>
          {active && <span className="preset-chip-count" aria-hidden="true">{count}</span>}
          <span className="filter-chip-caret" aria-hidden="true">▾</span>
        </button>
        {active && (
          <button className="preset-chip-clear disc" onClick={then(clear)} aria-label="Clear the filters" title="Clear the filters">
            ×
          </button>
        )}
      </span>
      {open && (
        <div className="preset-menu" role="dialog" aria-label="Filter presets">
          <PresetRows presets={presets} current={current} onPick={(id) => then(() => pick(id))()} />
          <button className="preset-all" onClick={then(onAll)}>
            All filters…
          </button>
        </div>
      )}
    </div>
  )
}

/** The presets, a row each: its name and what it filters; the one on is pressed, and a click on it clears it. With
 *  onRemove, the visitor's own have a × */
export function PresetRows({ presets, current, onPick, onRemove }: { presets: PresetControls['presets']; current: string | null; onPick: (id: string) => void; onRemove?: (id: string) => void }) {
  return (
    <ul className="preset-rows">
      {presets.map((p) => (
        <li key={p.id}>
          <button className="preset-row" aria-pressed={p.id === current} onClick={() => onPick(p.id)}>
            <strong>{p.name}</strong>
            <span>{p.about}</span>
          </button>
          {onRemove && p.saved && (
            <button className="preset-remove disc inner" aria-label={`Delete the preset ${p.name}`} title="Delete" onClick={() => onRemove(p.id)}>
              ×
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Two sliders */
function FiltersIcon() {
  return (
    <svg className="filter-chip-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M2 5h6M12 5h2M2 11h2M8 11h6" />
      <circle cx="10" cy="5" r="1.9" />
      <circle cx="6" cy="11" r="1.9" />
    </svg>
  )
}
