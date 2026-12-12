// The names of the peaks seen in Look at's view (spec R10, R11): "Eiger 3967 m · 28 km" on a thin line down to the
// summit as the map draws it, kept from overlapping (labels.ts), following the view as it turns. Placed on each of
// the map's frames by setting the labels' styles directly, not through React; a label is made the first time its
// peak comes into view.

import type * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { fetchPeaks, type Peak } from '../../data_providers/openstreetmap/api'
import { distance, type LngLat } from './geo'
import { byPriority, placeLabels, type LabelBox } from './labels'
import type { Seen } from './visibility'

/** The target's peak: the nearest seen within this of what you look at */
const TARGET_RADIUS = 500
const FONT = '600 12px system-ui, sans-serif' // as .lookat-label (App.css)
const PAD_X = 6
const LABEL_H = 20

type Props = { map: maplibregl.Map; seen: Seen[]; to?: LngLat } // to: what you look at (Look at), its peak marked

type Item = { peak: Peak; distance: number; bearing: number; text: string; width: number; target: boolean; el?: HTMLElement }

let measure: CanvasRenderingContext2D | null = null
function textWidth(text: string): number {
  measure ??= document.createElement('canvas').getContext('2d')
  if (!measure) return text.length * 7
  measure.font = FONT
  return measure.measureText(text).width
}

export function PeakLabels({ map, seen, to }: Props) {
  const layer = useRef<HTMLDivElement>(null)
  const [peaks, setPeaks] = useState<Peak[] | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchPeaks(controller.signal).then(setPeaks, () => {})
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const root = layer.current
    if (!root || !peaks) return
    // The target's peak first, then the higher, then the nearer
    let target: Seen | null = null
    if (to) for (const s of seen) {
      const d = distance(to, [peaks[s.index][0], peaks[s.index][1]])
      if (d <= TARGET_RADIUS && (!target || d < distance(to, [peaks[target.index][0], peaks[target.index][1]]))) target = s
    }
    const items: Item[] = seen
      .map((s) => {
        const peak = peaks[s.index]
        const text = `${peak[3]} ${peak[2]} m · ${Math.round(s.distance / 1000) || '<1'} km`
        return { peak, distance: s.distance, bearing: s.bearing, text, width: textWidth(text) + 2 * PAD_X, target: s === target }
      })
      .sort((a, b) => Number(b.target) - Number(a.target) || byPriority({ height: a.peak[2], distance: a.distance }, { height: b.peak[2], distance: b.distance }))

    const make = (item: Item) => {
      const el = document.createElement('div')
      el.className = `lookat-label${item.target ? ' target' : ''}`
      const name = document.createElement('span')
      name.textContent = item.text
      el.append(name)
      root.append(el)
      return el
    }
    const update = () => {
      const { clientWidth: w, clientHeight: h } = map.getContainer()
      const across = (map.getVerticalFieldOfView() * w) / h
      const facing = map.getBearing()
      const shown: Item[] = []
      const boxes: LabelBox[] = []
      for (const item of items) {
        const off = Math.abs(((item.bearing - facing + 540) % 360) - 180)
        if (off > across / 2 + 2) continue // behind or beside the view: map.project would put it anywhere
        const { x, y } = map.project([item.peak[0], item.peak[1]])
        shown.push(item)
        boxes.push({ x, y, width: item.width, height: LABEL_H })
      }
      const lifts = placeLabels(boxes, w, h)
      const visible = new Set<Item>()
      shown.forEach((item, i) => {
        const lift = lifts[i]
        if (lift === null) return
        visible.add(item)
        item.el ??= make(item)
        const { x, y } = boxes[i]
        item.el.style.transform = `translate(${Math.round(x - item.width / 2)}px, ${Math.round(y - lift - LABEL_H)}px)`
        item.el.style.setProperty('--lift', `${lift}px`)
        item.el.hidden = false
      })
      for (const item of items) if (item.el && !visible.has(item)) item.el.hidden = true
    }
    update()
    map.on('render', update)
    return () => {
      map.off('render', update)
      root.replaceChildren()
    }
  }, [map, peaks, seen, to])

  return <div className="lookat-labels" ref={layer} aria-hidden="true" />
}
