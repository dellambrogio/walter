import { useEffect, useState } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { loadAnimation, onAnimationChange, saveAnimation } from '../../storage/store'

type Props = {
  terrain: boolean
  onTerrain: (terrain: boolean) => void
  map: maplibregl.Map | null // its rotation turns the compass
  onNorth: () => void
  onZoom: (delta: 1 | -1) => void
}

/** Map navigation, just buttons, top to bottom: compass, Motion, 2D/3D, zoom in, zoom out. The compass says
 *  when north is up (data-north): on a phone it shows only once the map is turned. */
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
  // Motion: the Motion setting (Settings) at hand, as readers want to stop what moves on the map (Harrower 2003,
  // cartography skill, animations.md): the vehicles, hikers and lifts, the clouds drifting, the rain and snow. A
  // switch that lights up when on, never ▶ / ⏸: the one Play is the time's (DayLight), which moves the clock
  const [animation, setAnimation] = useState(loadAnimation)
  useEffect(() => onAnimationChange(() => setAnimation(loadAnimation())), [])
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <div className="map-controls" role="toolbar" aria-label="Map navigation">
      <button className="compass" aria-label="Reset rotation" title="North up, no tilt" data-north={Math.abs(bearing) < 0.5 || undefined} onClick={onNorth}>
        <svg viewBox="0 0 24 24" width="22" height="22" style={{ transform: `rotate(${-bearing}deg)` }} aria-hidden="true">
          <path d="M12 2 L16 12 L8 12 Z" fill="var(--err)" />
          <path d="M12 22 L16 12 L8 12 Z" fill="var(--muted)" />
        </svg>
      </button>
      {!reduced && (
        <button className="motion" aria-pressed={animation} aria-label="Motion" title={animation ? 'Motion on: vehicles and hikers move along the route, clouds drift, rain falls' : 'Motion off: the map stands still'} onClick={() => saveAnimation(!animation)}>
          {/* a walker with speed lines behind: things on the map on the move */}
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle cx="14" cy="4" r="2" fill="currentColor" />
            <path d="M13 8.5l-2 9M13 8.5l3 4 2.5 1M13 8.5l-3 2.5-.5 3M11.8 13.8l3 3 .7 5M11 17.5l-2 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M2 9h4M1.5 13h4M2 17h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      )}
      <button
        className="mode"
        aria-pressed={terrain}
        title={terrain ? 'Back to the flat map' : '3D terrain (tilt: right-drag or Ctrl+drag)'}
        onClick={() => onTerrain(!terrain)}
      >
        {terrain ? '2D' : '3D'}
      </button>
      <div className="zoom">
        <button aria-label="Zoom in" onClick={() => onZoom(1)}>+</button>
        <button aria-label="Zoom out" onClick={() => onZoom(-1)}>−</button>
      </div>
    </div>
  )
}
