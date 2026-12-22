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

/** Map navigation, just buttons, top to bottom: compass, Animate, 2D/3D, zoom in, zoom out. The compass says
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
  // Animate: the Animate map setting (Settings) at hand, as readers want to stop what moves on the map (Harrower 2003,
  // cartography skill, animations.md): the vehicles, hikers and lifts, the clouds drifting, the rain and snow. A
  // switch that lights up when on: its ▶ is a small sign on the map, never a ▶ / ⏸ button of its own, as the
  // one Play is the time's (DayLight), which moves the clock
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
        <button className="motion" aria-pressed={animation} aria-label="Animate map" title={`Animate map: hikers, trains and weather (${animation ? 'on' : 'off'})`} onClick={() => saveAnimation(!animation)}>
          {/* a folded map, flat and solid like the compass, with a small play sign: the same on and off, the button lights up */}
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path className="motion-map" d="M2 6l6-3v15l-6 3zM16 6l6-3v15l-6 3z" />
            <path className="motion-map motion-fold" d="M9 3l6 3v15l-6-3z" />
            <path className="motion-play" d="M12.5 10.5v11.5l9.5-5.75z" />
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
