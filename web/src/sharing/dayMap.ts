// The map on the shared picture (dayPicture.ts): swisstopo's National Map around the hike, its line on top

import { loadImage } from './loadImage'

type XY = [number, number] // LV95, as the hike's line

/** Metres across, at least: closer the map has little to tell */
const LEAST_M = 3000
const ROOM = 1.3 // around the line

/** The box of a picture w wide and h high around the line, and where its points are in it, in pixels */
export function frameLine(line: XY[], w: number, h: number) {
  const xs = line.map((p) => p[0])
  const ys = line.map((p) => p[1])
  const low = (v: number[]) => v.reduce((a, b) => Math.min(a, b))
  const high = (v: number[]) => v.reduce((a, b) => Math.max(a, b))
  const [x0, x1, y0, y1] = [low(xs), high(xs), low(ys), high(ys)]
  const m = Math.max((x1 - x0) * ROOM, ((y1 - y0) * ROOM * w) / h, LEAST_M) / w // metres a pixel
  const [left, top] = [(x0 + x1) / 2 - (m * w) / 2, (y0 + y1) / 2 + (m * h) / 2]
  return {
    box: [left, top - m * h, left + m * w, top].map(Math.round),
    points: line.map(([x, y]): XY => [(x - left) / m, (top - y) / m]),
  }
}

/** The map's picture, asked for at two thirds of its size: its names stay large enough to be read in a chat. Kept, so
 *  that it's there when Share is tapped; null when it can't be had */
export function dayMapImage(line: XY[], w: number, h: number, winter: boolean): Promise<HTMLImageElement | null> {
  const { box } = frameLine(line, w, h)
  const layer = winter ? 'ch.swisstopo.pixelkarte-farbe-winter' : 'ch.swisstopo.pixelkarte-farbe'
  return loadImage(`https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:2056&BBOX=${box.join(',')}&WIDTH=${Math.round((w * 2) / 3)}&HEIGHT=${Math.round((h * 2) / 3)}&FORMAT=image/jpeg`)
}
