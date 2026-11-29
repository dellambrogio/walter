type Props = {
  terrain: boolean
  onTerrain: (terrain: boolean) => void
  bearing: number // map rotation in degrees, for the compass
  onNorth: () => void
  drawing: boolean // drawing a planned hike
  onDraw?: () => void // no draw button without it
  onZoom: (delta: 1 | -1) => void
}

/** Map navigation, just buttons, top to bottom: compass, 2D/3D, zoom in, zoom out. */
export function MapControls({ terrain, onTerrain, bearing, onNorth, drawing, onDraw, onZoom }: Props) {
  return (
    <div className="map-controls" role="toolbar" aria-label="Map navigation">
      <button className="compass" aria-label="Reset rotation" title="North up, no tilt" onClick={onNorth}>
        <svg viewBox="0 0 24 24" width="22" height="22" style={{ transform: `rotate(${-bearing}deg)` }} aria-hidden="true">
          <path d="M12 2 L16 12 L8 12 Z" fill="var(--err)" />
          <path d="M12 22 L16 12 L8 12 Z" fill="var(--muted)" />
        </svg>
      </button>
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
      {onDraw && (
        <button className="draw" aria-pressed={drawing} aria-label="Draw a hike" title="Draw a hike on the trails" onClick={onDraw}>
          ✎
        </button>
      )}
    </div>
  )
}
