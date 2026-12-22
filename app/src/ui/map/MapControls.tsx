import { useEffect, useRef, useState } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { loadAnimation, onAnimationChange, saveAnimation } from '../../storage/store'
import { LayerRow } from '../dock/LayersDrawer'

type Props = {
  terrain: boolean
  onTerrain: (terrain: boolean) => void
  map: maplibregl.Map | null // its rotation turns the compass
  onNorth: () => void
  onZoom: (delta: 1 | -1) => void
}

/** Map navigation, bottom right: a round button popping up the map's view above it (3D terrain, Animate map, North
 *  up, zoom), as the activity switch does. While the map is turned, a compass beside it (on a
 *  phone above it) shows where north is: a click puts it up again. */
export function MapControls({ terrain, onTerrain, map, onNorth, onZoom }: Props) {
  // the bearing here, not in App: a rotation re-renders only these buttons, not the whole app, each frame
  const [bearing, setBearing] = useState(0)
  useEffect(() => {
    if (!map) return
    const follow = () => setBearing(map.getBearing())
    follow()
    map.on('rotate', follow)
    return () => void map.off('rotate', follow)
  }, [map])
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => menu.current?.contains(e.target as Node) || setOpen(false)
    // Capture phase, so Escape closes the menu and not a panel
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      e.stopImmediatePropagation()
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])
  // Animate: the Animate map setting (Settings) at hand, as readers want to stop what moves on the map (Harrower 2003,
  // cartography skill, animations.md): the vehicles, hikers and lifts, the clouds drifting, the rain and snow.
  // Its ▶ is a small sign on the map, never a ▶ / ⏸ button of its own, as the one Play is the time's (DayLight),
  // which moves the clock
  const [animation, setAnimation] = useState(loadAnimation)
  useEffect(() => onAnimationChange(() => setAnimation(loadAnimation())), [])
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <div className="map-controls" role="toolbar" aria-label="Map navigation">
      {Math.abs(bearing) >= 0.5 && (
        <button className="compass" aria-label="North up" title="North up, no tilt" onClick={onNorth}>
          <Needle bearing={bearing} />
        </button>
      )}
      <div className="map-menu" ref={menu}>
        {open && (
          <div className="map-menu-pop" role="group" aria-label="Map view">
            {/* a pick closes it, but for the zoom, to go more than a step */}
            <LayerRow label="3D terrain" on={terrain} onClick={() => { onTerrain(!terrain); setOpen(false) }}>
              {/* a mountain, its shaded side: the relief */}
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path d="M2 20 L11 4 L11 20 Z" fill="var(--muted)" />
                <path d="M11 4 L22 20 L11 20 Z" fill="var(--muted)" opacity="0.6" />
              </svg>
            </LayerRow>
            {!reduced && (
              <LayerRow label="Animate map" on={animation} onClick={() => { saveAnimation(!animation); setOpen(false) }}>
                {/* a folded map with a small play sign */}
                <svg className="motion" viewBox="0 0 24 24" width="22" height="22">
                  <path className="motion-map" d="M2 6l6-3v15l-6 3zM16 6l6-3v15l-6 3z" />
                  <path className="motion-map motion-fold" d="M9 3l6 3v15l-6-3z" />
                  <path className="motion-play" d="M12.5 10.5v11.5l9.5-5.75z" />
                </svg>
              </LayerRow>
            )}
            <button type="button" className="layer-row" title="North up, no tilt" onClick={() => { onNorth(); setOpen(false) }}>
              <span className="layer-row-icon" aria-hidden="true"><Needle bearing={bearing} /></span>
              <span className="layer-row-name">North up</span>
            </button>
            {/* not on a touch screen: two fingers zoom */}
            {([['Zoom in', 1], ['Zoom out', -1]] as const).map(([label, delta]) => (
              <button key={label} type="button" className="layer-row map-menu-zoom" onClick={() => onZoom(delta)}>
                <span className="layer-row-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--muted)" strokeWidth="3" strokeLinecap="round">
                    <path d={delta > 0 ? 'M12 5v14M5 12h14' : 'M5 12h14'} />
                  </svg>
                </span>
                <span className="layer-row-name">{label}</span>
              </button>
            ))}
          </div>
        )}
        <button className="map-menu-button" aria-label="Map view" title="Map view: 3D, animation, north, zoom" aria-expanded={open} onClick={() => setOpen(!open)}>
          {/* four arrows: moving the map */}
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
          </svg>
        </button>
      </div>
    </div>
  )
}

/** The compass's needle, red to the north */
function Needle({ bearing }: { bearing: number }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" style={{ transform: `rotate(${-bearing}deg)` }} aria-hidden="true">
      <path d="M12 2 L16 12 L8 12 Z" fill="var(--err)" />
      <path d="M12 22 L16 12 L8 12 Z" fill="var(--muted)" />
    </svg>
  )
}
