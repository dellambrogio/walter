// A row with an icon, a name and a switch, in the filters

import type { ReactNode } from 'react'

/** One layer: its icon, its name and a switch, the whole row clickable; `radio`, one of a choice (a base map);
 *  `unavailable`, why it can't show now: greyed out, its switch kept as it was for when it can again; `note`, a line under its name */
export function LayerRow({ label, on, onClick, line, radio, unavailable, note, children }: { label: string; on: boolean; onClick: () => void; line?: boolean; radio?: boolean; unavailable?: string; note?: string; children: ReactNode }) {
  return (
    <button type="button" role={radio ? 'radio' : 'switch'} aria-checked={on} className="layer-row" disabled={!!unavailable} onClick={onClick}>
      <span className={`layer-row-icon${line ? ' line' : ''}`} aria-hidden="true">{children}</span>
      <span className="layer-row-name">
        {label}
        {(unavailable ?? note) && <span className="layer-row-note">{unavailable ?? note}</span>}
      </span>
      <span className="layer-switch" aria-hidden="true" />
    </button>
  )
}
