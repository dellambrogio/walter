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

/** Map navigation, just buttons, top to bottom: compass, Play / Pause, 2D/3D, zoom in, zoom out. The compass says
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
  // Play / Pause: the Animation setting (Settings) at hand, as readers want to stop what moves on the map (Harrower
  // 2003, cartography skill, animations.md): the vehicles, hikers and lifts, the clouds drifting, the rain and snow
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
        <button className="animation" aria-pressed={animation} aria-label={animation ? 'Pause the animation' : 'Animate the map'} title={animation ? 'Pause: vehicles, hikers, clouds and rain stand still' : 'Animate: vehicles and hikers move along the routes, clouds drift, rain falls'} onClick={() => saveAnimation(!animation)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            {animation ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /> : <path d="M8 5v14l11-7z" fill="currentColor" />}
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
