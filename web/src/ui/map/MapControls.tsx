import { useEffect, useState } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { loadAnimation, onAnimationChange, saveAnimation } from '../../storage/store'
import { LayerRow } from '../dock/LayersDrawer'
import { MyLocationButton, useMyLocation } from './MyLocation'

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

/** The map buttons, bottom right on the window's edge, as wide as the drawers' tabs: My location, 3D, North up, and on a desktop the zoom.
 *  Always drawn, placed by map-controls.css */
export function MapButtons({ terrain, onTerrain, map, onNorth, onZoom, onHere }: Props) {
  const bearing = useBearing(map)
  const location = useMyLocation(map, onHere)
  return (
    <div className="map-buttons" role="group" aria-label="Map view">
      {'geolocation' in navigator && <MyLocationButton {...location} />}
      <p className="map-buttons-says" role="status">{location.says}</p>
      <button type="button" className="map-button-3d" aria-label="3D terrain" aria-pressed={terrain} title={terrain ? 'Flat map' : '3D terrain'} onClick={() => onTerrain(!terrain)}>3D</button>
      <button type="button" aria-label="North up" title="North up, no tilt" onClick={onNorth}><Needle bearing={bearing} size={18} /></button>
      <button type="button" className="map-button-zoom" aria-label="Zoom in" title="Zoom in" onClick={() => onZoom(1)}><ZoomIcon delta={1} size={16} /></button>
      <button type="button" className="map-button-zoom" aria-label="Zoom out" title="Zoom out" onClick={() => onZoom(-1)}><ZoomIcon delta={-1} size={16} /></button>
    </div>
  )
}

type Props = {
  terrain: boolean
  onTerrain: (terrain: boolean) => void
  map: maplibregl.Map | null // its rotation turns the needle
  onNorth: () => void
  onZoom: (delta: 1 | -1) => void
  onHere: () => void // My location found, or gone back to
}

/** The Animate map switch in the dock's Layers popover (LayerDock), as readers want to stop what moves on the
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

/** The North up needle, red to the north */
function Needle({ bearing, size = 22 }: { bearing: number; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ transform: `rotate(${-bearing}deg)` }} aria-hidden="true">
      <path d="M12 2 L16 12 L8 12 Z" fill="var(--err)" />
      <path d="M12 22 L16 12 L8 12 Z" fill="var(--muted)" />
    </svg>
  )
}
