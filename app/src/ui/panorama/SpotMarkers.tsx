// The other viewpoints in sight, marked in the panorama where they are; a click goes to one. Placed on each of the
// map's frames by setting the markers' styles directly, not through React, as the peaks' names (lookat/PeakLabels.tsx).

import type * as maplibregl from 'maplibre-gl'
import { useEffect, useRef } from 'react'
import type { LngLat } from '../lookat/geo'
import type { Seen } from '../lookat/visibility'
import { spread } from './view'

export type Spot = { at: LngLat; name: string }

const SIZE = 30 // px, as .panorama-spot (App.css)

/** `spots` nearest first: of two that would overlap, the nearer is shown */
export function SpotMarkers({ map, spots, onSpot }: { map: maplibregl.Map; spots: { spot: Spot; seen: Seen }[]; onSpot: (spot: Spot) => void }) {
  const layer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = layer.current
    if (!root) return
    const update = () => {
      const { clientWidth: w, clientHeight: h } = map.getContainer()
      const across = (map.getVerticalFieldOfView() * w) / h
      const facing = map.getBearing()
      const points = spots.map(({ spot, seen }) => {
        const off = Math.abs(((seen.bearing - facing + 540) % 360) - 180)
        if (off > across / 2 + 2) return null // behind or beside the view: map.project would put it anywhere
        const { x, y } = map.project(spot.at)
        return x < 0 || x > w || y < 0 || y > h ? null : { x, y }
      })
      const shown = spread(points, SIZE)
      points.forEach((p, i) => {
        const el = root.children[i] as HTMLElement
        el.hidden = !shown[i]
        if (p && shown[i]) el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`
      })
    }
    update()
    map.on('render', update)
    return () => void map.off('render', update)
  }, [map, spots])

  return (
    <div className="panorama-spots" ref={layer}>
      {spots.map(({ spot, seen }) => {
        const label = `${spot.name} · ${(seen.distance / 1000).toFixed(1)} km`
        return (
          <button key={seen.index} type="button" className="panorama-spot" hidden onClick={() => onSpot(spot)} aria-label={`Go to ${label}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M1.5 12s4-7 10.5-7 10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
              <circle className="cut" cx="12" cy="12" r="4" />
              <circle cx="12" cy="12" r="1.8" />
            </svg>
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
