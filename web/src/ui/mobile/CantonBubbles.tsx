// How many hikes each canton has, on the phone's map of the whole country: a tap goes there and lists them

import * as maplibregl from 'maplibre-gl'
import { useEffect } from 'react'
import { CANTONS } from '../search/cantons'
import { cantonAt, pushApart } from './cantonAreas'

type Props = { map: maplibregl.Map; counts: ReadonlyMap<string, number>; onPick: (canton: string) => void }

const radius = (n: number) => 12 + Math.sqrt(n) * 0.75

export function CantonBubbles({ map, counts, onPick }: Props) {
  useEffect(() => {
    const bubbles = [...counts].flatMap(([canton, n]) => {
      const at = cantonAt(canton)
      if (!at) return []
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'm-canton'
      el.textContent = String(n)
      el.setAttribute('aria-label', `${CANTONS[canton]}: ${n} ${n === 1 ? 'hike' : 'hikes'}`)
      el.style.setProperty('--r', `${radius(n)}px`)
      el.addEventListener('click', (e) => {
        e.stopPropagation() // not a tap on the map
        onPick(canton)
      })
      return [{ at, r: radius(n), marker: new maplibregl.Marker({ element: el }).setLngLat(at).addTo(map) }]
    })
    // The small cantons side by side, whatever the zoom
    const place = () => {
      const from = bubbles.map((b) => ({ ...map.project(b.at), r: b.r }))
      pushApart(from.map(({ x, y, r }) => ({ x, y, r }))).forEach((to, i) => bubbles[i].marker.setOffset([to.x - from[i].x, to.y - from[i].y]))
    }
    place()
    map.on('zoom', place)
    return () => {
      map.off('zoom', place)
      bubbles.forEach((b) => b.marker.remove())
    }
  }, [map, counts, onPick])
  return null
}
