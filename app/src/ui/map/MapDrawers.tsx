// The map's drawers on the right: Layers and Legend, the whole height of the screen, sliding in from the right
// edge. Closed, only their tabs show on the edge ("Layers" above "Legend", written down them); one open at a time,
// its tabs riding on its edge, so the other is a click away. Neither opens by itself. Escape closes the open one.

import { useEffect, useState, type ReactNode } from 'react'

export type Drawer = 'layers' | 'legend'

type Props = {
  open: Drawer | null
  onOpen: (drawer: Drawer | null) => void
  layers: ReactNode // the Layers drawer's inside, its heading added here
  legend: (open: boolean) => ReactNode // the Legend's (MapLegend, its own heading)
}

export function MapDrawers({ open, onOpen, layers, legend }: Props) {
  const [last, setLast] = useState<Drawer>('layers') // the one sliding out stays drawn while it goes
  if (open && open !== last) setLast(open)
  const shown = open ?? last
  useEffect(() => {
    if (!open) return
    // Capture phase, so Escape closes the drawer and not what's behind it
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as Element | null)?.closest?.('input, textarea, select')) return
      onOpen(null)
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onOpen])
  const tab = (id: Drawer, label: string, controls: string) => (
    <button type="button" className={`legend-tab${open === id ? ' current' : ''}`} aria-expanded={open === id} aria-controls={controls}
      title={open === id ? `Hide the ${label.toLowerCase()}` : `Show the ${label.toLowerCase()}`} onClick={() => onOpen(open === id ? null : id)}>
      {label}
    </button>
  )
  return (
    <aside className={`map-legend${open ? ' open' : ''}`} aria-label="Map layers and legend">
      <div className="drawer-tabs">
        {tab('layers', 'Layers', 'map-layers')}
        {tab('legend', 'Legend', 'map-legend-key')}
      </div>
      {shown === 'layers' ? (
        <div id="map-layers" className="legend-key drawer-panel" role="region" aria-label="Layers" inert={!open}>
          <div className="legend-head">
            <span className="legend-title">Layers</span>
            <button type="button" className="close" aria-label="Close the layers" onClick={() => onOpen(null)}>×</button>
          </div>
          {layers}
        </div>
      ) : legend(open === 'legend')}
    </aside>
  )
}
