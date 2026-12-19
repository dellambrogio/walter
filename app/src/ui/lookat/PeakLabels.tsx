// The names of the peaks seen in the Panorama's view (spec R10, R11): "Eiger 3967 m · 28 km" on a thin line down to the
// summit as the map draws it, kept from overlapping (labels.ts), following the view as it turns. Placed on each of
// the map's frames by setting the labels' styles directly, not through React; a label is made the first time its
// peak comes into view.

import type * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { fetchPeaks, type Peak } from '../../data_providers/openstreetmap/api'
import { byPriority, placeLabels, type LabelBox } from './labels'
import type { Seen } from './visibility'

const FONT = '600 12px system-ui, sans-serif' // as .lookat-label (App.css)
const PAD_X = 6
const LABEL_H = 20

type Props = { map: maplibregl.Map; seen: Seen[] }

type Item = { peak: Peak; distance: number; bearing: number; text: string; width: number; el?: HTMLElement }

let measure: CanvasRenderingContext2D | null = null
function textWidth(text: string): number {
  measure ??= document.createElement('canvas').getContext('2d')
  if (!measure) return text.length * 7
  measure.font = FONT
  return measure.measureText(text).width
}

export function PeakLabels({ map, seen }: Props) {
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
    // The higher first, then the nearer
    const items: Item[] = seen
      .map((s) => {
        const peak = peaks[s.index]
        const text = `${peak[3]} ${peak[2]} m · ${Math.round(s.distance / 1000) || '<1'} km`
        return { peak, distance: s.distance, bearing: s.bearing, text, width: textWidth(text) + 2 * PAD_X }
      })
      .sort((a, b) => byPriority({ height: a.peak[2], distance: a.distance }, { height: b.peak[2], distance: b.distance }))

    const make = (item: Item) => {
      const el = document.createElement('div')
      el.className = 'lookat-label'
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
  }, [map, peaks, seen])

  return <div className="lookat-labels" ref={layer} aria-hidden="true" />
}
