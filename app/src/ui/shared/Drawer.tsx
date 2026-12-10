// Phone: a detail panel (a stage, a trail, a hike, a centre) is a drawer at the right edge, closed when it opens
// so the map shows what was picked; a tab at the right edge's middle slides it in and out (App.css .drawer).
// On a wider screen the panel is always shown and the tab is hidden.

/** The tab that slides the drawer in and out, at the middle of the right edge (beside the drawer when it's open) */
export function DrawerTab({ open, onToggle, what }: { open: boolean; onToggle: (open: boolean) => void; what: string }) {
  const label = open ? `Hide the ${what}'s details` : `Show the ${what}'s details`
  return (
    <button type="button" className={`drawer-tab${open ? ' open' : ''}`} aria-expanded={open} aria-label={label} title={label} onClick={() => onToggle(!open)}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={open ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} />
      </svg>
    </button>
  )
}
