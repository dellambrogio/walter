// The map's drawers on the right: Layers, Legend and My Hikes, the whole height of the screen, sliding in from the
// right edge. Closed, only their tabs show on the edge (in that order, written down them); one open at a time, its
// header (its name and ×) staying put while the rest scrolls, its
// tabs riding on its edge, so the others are a click away. None opens by itself. Escape closes the open one. On a
// desktop always there, an open panel beside them; elsewhere the open one steps aside for a panel and is back when it
// closes (a hike opened from My Hikes, back to the list); on a phone the tabs stay above its sheet, to open one over it (layers.css).
// Filters is a fourth, without a tab: the filter chip beside the search opens it (search/PresetChip.tsx).

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CloseIcon } from '../shared/CloseIcon'
import { isPhone } from '../shared/phone'

export type Drawer = 'layers' | 'legend' | 'my-hikes' | 'filters'

const TAP_PX = 6 // moved further than this, a press isn't a tap

type Props = {
  open: Drawer | null
  over?: boolean // shown over an open panel, not hidden by it
  onOpen: (drawer: Drawer | null) => void
  layers: ReactNode // the Layers drawer's inside (its search, and what scrolls), its heading added here
  legend: (open: boolean) => ReactNode // the Legend's (MapLegend, its own heading)
  filters?: ReactNode // the Filters drawer's inside (FiltersDrawer); none in an activity that lists nothing to filter
  myHikes?: ReactNode // My Hikes' list; no tab without it (an activity without My Hikes)
}

export function MapDrawers({ open: picked, over, onOpen, layers, legend, filters, myHikes }: Props) {
  const ref = useRef<HTMLElement>(null)
  const missing = (d: Drawer | null) => (d === 'my-hikes' && !myHikes) || (d === 'filters' && !filters)
  const open = missing(picked) ? null : picked
  const [last, setLast] = useState<Drawer>('layers') // the one sliding out stays drawn while it goes
  if (open && open !== last) setLast(open)
  const shown = open ?? (missing(last) ? 'layers' : last)
  useEffect(() => {
    if (!open) return
    // Capture phase, so Escape closes the drawer and not what's behind it; on the document, so after what's on top of it (menus,
    // popovers, photos: the window's capture phase), whichever opened first
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as Element | null)?.closest?.('input:not([type=range]), textarea, select')) return
      // Hidden behind a panel, or under a dialog (Settings, from My Hikes): the key is theirs
      if (!ref.current?.getClientRects().length || document.querySelector('[aria-modal="true"], dialog[open]')) return
      onOpen(null)
      e.stopImmediatePropagation()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [open, onOpen])
  // On a phone, where the drawer leaves only a strip of the map, a tap there closes it and does nothing else: no hike or webcam
  // opens under it. Moving the map keeps it open
  useEffect(() => {
    if (!open) return
    let from: { x: number; y: number } | null = null
    const onDown = (e: PointerEvent) => {
      from = { x: e.clientX, y: e.clientY }
    }
    const onClick = (e: MouseEvent) => {
      if (!isPhone() || !(e.target as Element | null)?.closest?.('.map .maplibregl-canvas-container')) return
      if (!ref.current?.getClientRects().length) return // hidden: nothing to close
      if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > TAP_PX) return
      e.stopPropagation()
      e.preventDefault()
      onOpen(null)
    }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('click', onClick, true)
    }
  }, [open, onOpen])
  const tab = (id: Drawer, label: string, controls: string, name = `the ${label.toLowerCase()}`) => (
    <button type="button" className={`legend-tab${open === id ? ' current' : ''}`} aria-expanded={open === id} aria-controls={controls}
      title={`${open === id ? 'Hide' : 'Show'} ${name}`} onClick={() => onOpen(open === id ? null : id)}>
      {label}
    </button>
  )
  return (
    <aside ref={ref} className={`map-legend${open ? ' open' : ''}${over ? ' over' : ''}`} aria-label={`Map layers${myHikes ? ', legend and My Hikes' : ' and legend'}`}>
      <div className="drawer-tabs">
        {tab('layers', 'Layers', 'map-layers')}
        {tab('legend', 'Legend', 'map-legend-key')}
        {myHikes && tab('my-hikes', 'My Hikes', 'map-my-hikes', 'My Hikes')}
      </div>
      {shown === 'layers' ? (
        <div id="map-layers" className="legend-key drawer-panel" role="region" aria-label="Layers" inert={!open}>
          <div className="legend-head">
            <span className="legend-title">Layers</span>
            <button type="button" className="close pill" aria-label="Close the layers" onClick={() => onOpen(null)}><CloseIcon /></button>
          </div>
          {layers}
        </div>
      ) : shown === 'my-hikes' ? (
        <div id="map-my-hikes" className="legend-key drawer-panel" role="region" aria-label="My Hikes" inert={!open}>
          <div className="legend-head">
            <span className="legend-title">My Hikes</span>
            <button type="button" className="close pill" aria-label="Close My Hikes" onClick={() => onOpen(null)}><CloseIcon /></button>
          </div>
          <div className="drawer-scroll">{myHikes}</div>
        </div>
      ) : shown === 'filters' ? (
        <div id="map-filters" className="legend-key drawer-panel" role="region" aria-label="Filters" inert={!open}>
          <div className="legend-head">
            <span className="legend-title">Filters</span>
            <button type="button" className="close pill" aria-label="Close the filters" onClick={() => onOpen(null)}><CloseIcon /></button>
          </div>
          {filters}
        </div>
      ) : legend(open === 'legend')}
    </aside>
  )
}
