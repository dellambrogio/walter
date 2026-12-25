import { useEffect, useState } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { loadAnimation, onAnimationChange, saveAnimation } from '../../storage/store'
import { LayerRow } from '../dock/LayersDrawer'

/** The map's bearing, in the component that shows it, not in App: a rotation re-renders only that, not the whole app, each frame */
function useBearing(map: maplibregl.Map | null) {
  const [bearing, setBearing] = useState(0)
  useEffect(() => {
    if (!map) return
    const follow = () => setBearing(map.getBearing())
    follow()
    map.on('rotate', follow)
    return () => void map.off('rotate', follow)
  }, [map])
  return bearing
}

/** The compass, bottom right, only while the map is turned: where north is; a click puts it up again.
 *  Where the map buttons aren't (a phone, a tablet: map-controls.css) */
export function Compass({ map, onNorth }: { map: maplibregl.Map | null; onNorth: () => void }) {
  const bearing = useBearing(map)
  if (Math.abs(bearing) < 0.5) return null
  return (
    <button className="compass" aria-label="North up" title="North up, no tilt" onClick={onNorth}>
      <Needle bearing={bearing} />
    </button>
  )
}

/** The map buttons on a desktop, bottom right on the window's edge, as wide as the drawers' tabs: 3D, North up, zoom.
 *  Always drawn, shown by map-controls.css */
export function MapButtons({ terrain, onTerrain, map, onNorth, onZoom }: Omit<Props, 'onPicked'>) {
  const bearing = useBearing(map)
  return (
    <div className="map-buttons" role="group" aria-label="Map view">
      <button type="button" className="map-button-3d" aria-label="3D terrain" aria-pressed={terrain} title={terrain ? 'Flat map' : '3D terrain'} onClick={() => onTerrain(!terrain)}>3D</button>
      <button type="button" aria-label="North up" title="North up, no tilt" onClick={onNorth}><Needle bearing={bearing} size={18} /></button>
      <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => onZoom(1)}><ZoomIcon delta={1} size={16} /></button>
      <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => onZoom(-1)}><ZoomIcon delta={-1} size={16} /></button>
    </div>
  )
}

type Props = {
  terrain: boolean
  onTerrain: (terrain: boolean) => void
  map: maplibregl.Map | null // its rotation turns the needle
  onNorth: () => void
  onZoom: (delta: 1 | -1) => void
  onPicked: () => void // closes the popover: after every pick but the zoom, to go more than a step
}

/** The Map view popover, above its icon in the dock (LayerDock): 3D terrain, North up, zoom. */
export function MapViewMenu({ terrain, onTerrain, map, onNorth, onZoom, onPicked }: Props) {
  const bearing = useBearing(map)
  return (
    <div className="map-view-menu">
      <LayerRow label="3D terrain" on={terrain} onClick={() => { onTerrain(!terrain); onPicked() }}>
        {/* a mountain, its shaded side: the relief */}
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path d="M2 20 L11 4 L11 20 Z" fill="var(--muted)" />
          <path d="M11 4 L22 20 L11 20 Z" fill="var(--muted)" opacity="0.6" />
        </svg>
      </LayerRow>
      <button type="button" className="layer-row" title="North up, no tilt" onClick={() => { onNorth(); onPicked() }}>
        <span className="layer-row-icon" aria-hidden="true"><Needle bearing={bearing} /></span>
        <span className="layer-row-name">North up</span>
      </button>
      {/* not on a touch screen: two fingers zoom */}
      {([['Zoom in', 1], ['Zoom out', -1]] as const).map(([label, delta]) => (
        <button key={label} type="button" className="layer-row map-menu-zoom" onClick={() => onZoom(delta)}>
          <span className="layer-row-icon" aria-hidden="true">
            <ZoomIcon delta={delta} />
          </span>
          <span className="layer-row-name">{label}</span>
        </button>
      ))}
    </div>
  )
}

/** The Animate map setting (Settings) at hand in the dock's Layers popover (LayerDock), as readers want to stop what moves on the
 *  map (Harrower 2003, cartography skill, animations.md): the vehicles, hikers and lifts, the clouds drifting, the rain and snow.
 *  Its ▶ is a small sign on the map, never a ▶ / ⏸ button of its own, as the one Play is the time's (DayLight), which moves
 *  the clock. Not there with reduced motion */
export function AnimateMapRow() {
  const [animation, setAnimation] = useState(loadAnimation)
  useEffect(() => onAnimationChange(() => setAnimation(loadAnimation())), [])
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  return (
    <LayerRow label="Animate map" on={animation} onClick={() => saveAnimation(!animation)}>
      <AnimateMapIcon />
    </LayerRow>
  )
}

/** Animate map: a folded map with a small play sign */
export const AnimateMapIcon = () => (
  <svg className="motion" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path className="motion-map" d="M2 6l6-3v15l-6 3zM16 6l6-3v15l-6 3z" />
    <path className="motion-map motion-fold" d="M9 3l6 3v15l-6-3z" />
    <path className="motion-play" d="M12.5 10.5v11.5l9.5-5.75z" />
  </svg>
)

/** + or − */
const ZoomIcon = ({ delta, size = 22 }: { delta: 1 | -1; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="var(--muted)" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
    <path d={delta > 0 ? 'M12 5v14M5 12h14' : 'M5 12h14'} />
  </svg>
)

/** The compass's needle, red to the north */
function Needle({ bearing, size = 22 }: { bearing: number; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ transform: `rotate(${-bearing}deg)` }} aria-hidden="true">
      <path d="M12 2 L16 12 L8 12 Z" fill="var(--err)" />
      <path d="M12 22 L16 12 L8 12 Z" fill="var(--muted)" />
    </svg>
  )
}
