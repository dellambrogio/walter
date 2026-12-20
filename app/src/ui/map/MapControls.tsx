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
          {/* a runner and a train, each with speed lines behind: what moves on the map. While on, they take turns
              (App.css, a cross-fade); off, the runner stands alone */}
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <g className="motion-runner">
              <path d="M14.5 6.2a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8zM11.4 19.6l.9-4 1.9 1.8V23h1.8v-6.8l-1.9-1.8.6-2.8a7 7 0 0 0 5 2.3v-1.8c-1.7 0-3.2-.9-3.9-2.2l-.9-1.5a1.9 1.9 0 0 0-2.3-.8l-4.7 2V14h1.8v-3l1.6-.6-1.4 7.3-4.4-.9-.4 1.8z" fill="currentColor" />
              <path d="M1.5 9h3.5M1 12.5h3M1.5 16h2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </g>
            <g className="motion-train">
              <rect x="9" y="4" width="12" height="13" rx="3" fill="currentColor" />
              <rect className="motion-cut" x="11" y="6.5" width="8" height="4" rx="1" />
              <circle className="motion-cut" cx="12.5" cy="14" r="1.1" />
              <circle className="motion-cut" cx="17.5" cy="14" r="1.1" />
              <path d="M11 20l-1.5 2M19 20l1.5 2M2 8h4.5M1 11.5h5M2 15h4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </g>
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
