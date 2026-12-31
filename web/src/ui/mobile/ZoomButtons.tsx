import { Minus, Plus } from 'lucide-react'
import type * as maplibregl from 'maplibre-gl'

/** + and −, for a mouse: at the bottom right of a wide window's map */
export const ZoomButtons = ({ map }: { map: maplibregl.Map | null }) => (
  <div className="m-zoom" role="group" aria-label="Zoom">
    <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => map?.zoomIn()}><Plus size={20} aria-hidden="true" /></button>
    <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => map?.zoomOut()}><Minus size={20} aria-hidden="true" /></button>
  </div>
)
