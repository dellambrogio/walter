// The picture sent with a shared hike's link, as a chat shows it above the link: its name on Walter's red, then its length, the
// day, its elevation profile between the times of the day's trains, and the warning. Drawn here, in the browser: a chat can't
// make a preview of its own, as the hike is in the link's hash, which no server gets.

import type { Trip } from '../../data_providers/sbb/api'
import { BORDER, onMinimap, SIZE } from '../panels/switzerland'
import { legName } from '../trip/legs'
import { changes, dayLabel, formatStats, time, type ShareInfo } from './share'

const WIDTH = 1200
const PAD = 48
const HEAD = 268
const FONT = '"Helvetica Neue", Helvetica, Inter, Roboto, Arial, sans-serif'
// the dark look's colours (index.css), whatever the visitor's: the picture is for someone else
const COLOR = { head: '#8a0f14', body: '#1a1a19', fg: '#f0efec', fg2: '#c3c2b7', fill: 'rgba(240, 239, 236, 0.14)', warn: '#f0a81e', train: '#1f6fc9', land: 'rgba(255, 255, 255, 0.28)' }
const ROW = 64 // a connection's

const cut = (text: string, width: number, measure: (text: string) => number): string => {
  if (measure(text) <= width) return text
  let chars = [...text]
  while (chars.length && measure(`${chars.join('')}…`) > width) chars = chars.slice(0, -1)
  return `${chars.join('').trimEnd()}…`
}

/** The text in at most `max` lines no wider than `width`, the last one cut with … when there's more */
export function wrap(text: string, width: number, max: number, measure: (text: string) => number): string[] {
  const lines: string[] = []
  let rest = text.split(/\s+/).filter(Boolean)
  while (rest.length && lines.length < max - 1) {
    let n = 1
    while (n < rest.length && measure(rest.slice(0, n + 1).join(' ')) <= width) n++
    lines.push(cut(rest.slice(0, n).join(' '), width, measure))
    rest = rest.slice(n)
  }
  if (rest.length) lines.push(cut(rest.join(' '), width, measure))
  return lines
}

/** The profile's points in a box, start to end; a flat line in its middle without one. A nearly flat hike stays so (100 m at least) */
export function profilePoints(elevations: number[] | undefined, box: { x: number; y: number; w: number; h: number }): [number, number][] {
  if (!elevations || elevations.length < 2) return [[box.x, box.y + box.h / 2], [box.x + box.w, box.y + box.h / 2]]
  const low = elevations.reduce((a, b) => Math.min(a, b))
  const high = elevations.reduce((a, b) => Math.max(a, b))
  const range = Math.max(high - low, 100)
  return elevations.map((m, i) => [box.x + (i / (elevations.length - 1)) * box.w, box.y + box.h - ((m - low) / range) * box.h])
}

function draw(info: ShareInfo): HTMLCanvasElement | null {
  const { plan } = info
  const [known, warning] = info.day ?? []
  const dayLine = known ?? (plan && dayLabel(plan.day))
  const trains = HEAD + 330
  const height = HEAD + 344 + (plan ? 2 * ROW + 16 : 0) + (warning ? 60 : 0)
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = height
  const c = canvas.getContext('2d')
  if (!c) return null
  const measure = (text: string) => c.measureText(text).width
  const write = (text: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left', width = WIDTH - 2 * PAD) => {
    c.font = `${font} ${FONT}`
    c.fillStyle = color
    c.textAlign = align
    c.fillText(cut(text, width, measure), x, y)
  }

  c.fillStyle = COLOR.body
  c.fillRect(0, 0, WIDTH, height)
  c.fillStyle = COLOR.head
  c.fillRect(0, 0, WIDTH, HEAD)

  // Walter's wordmark (doc/typography), white on red
  const right = WIDTH - PAD
  write('Walter', right - 26, 92, '700 60px', '#fff', 'right')
  c.strokeStyle = '#fff'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(right - 9, 42)
  c.lineTo(right - 9, 62)
  c.moveTo(right - 19, 52)
  c.lineTo(right + 1, 52)
  c.stroke()

  // where in Switzerland it is, under the wordmark
  if (info.at) {
    const scale = 0.66
    const [x, y] = onMinimap(info.at)
    c.save()
    c.translate(right - SIZE.width * scale, 112)
    c.scale(scale, scale)
    c.fillStyle = COLOR.land
    c.fill(new Path2D(BORDER))
    c.fillStyle = '#fff'
    c.beginPath()
    c.arc(x, y, 15, 0, 2 * Math.PI)
    c.fill()
    c.restore()
  }

  c.font = `400 50px ${FONT}`
  const title = wrap(info.title, WIDTH - 2 * PAD - 270, 3, measure)
  const top = HEAD / 2 - (title.length * 62) / 2 + 48
  title.forEach((line, i) => write(line, PAD, top + i * 62, '400 50px', '#fff'))

  write(formatStats(info), PAD, HEAD + 64, '700 42px', COLOR.fg)
  if (dayLine) write(dayLine, PAD, HEAD + 118, '400 34px', COLOR.fg2)

  // the hike between its trains: leaving the station, and back there
  const side = plan ? 136 : 12
  const box = { x: PAD + side, y: HEAD + 160, w: WIDTH - 2 * (PAD + side), h: 130 }
  const points = profilePoints(info.elevations, box)
  const [first, last] = [points[0], points[points.length - 1]]
  if (plan) {
    write(time(plan.out.depart), PAD, first[1] + 14, '700 40px', COLOR.fg)
    if (plan.back) write(time(plan.back.arrive), right, last[1] + 14, '700 40px', COLOR.fg, 'right')
  }
  const line = () => {
    c.beginPath()
    points.forEach(([x, y]) => c.lineTo(x, y))
  }
  if (info.elevations && info.elevations.length > 1) {
    line()
    c.lineTo(last[0], box.y + box.h + 14)
    c.lineTo(first[0], box.y + box.h + 14)
    c.fillStyle = COLOR.fill
    c.fill()
  }
  line()
  c.strokeStyle = COLOR.fg
  c.lineWidth = 6
  c.lineJoin = 'round'
  c.stroke()
  c.fillStyle = COLOR.fg
  for (const [x, y] of [first, last]) {
    c.beginPath()
    c.arc(x, y, 12, 0, 2 * Math.PI)
    c.fill()
  }

  // the connections there and back: the first train or bus, from where to where, the changes
  const row = (trip: Trip, from: string, to: string, y: number) => {
    const ride = trip.legs.find((leg) => leg.mode !== 'WALK')
    if (ride) {
      c.fillStyle = COLOR.train
      c.fillRect(PAD, y, 136, 44)
      write(legName(ride), PAD + 68, y + 32, '700 28px', '#fff', 'center', 124)
    }
    // each name cut on its own, so both times stay
    c.font = `400 32px ${FONT}`
    const start = cut(`${time(trip.depart)} ${from}`, 370, measure)
    const end = cut(`${time(trip.arrive)} ${to}`, 730 - measure(start), measure)
    write(`${start} → ${end}`, PAD + 160, y + 33, '400 32px', COLOR.fg)
    write(changes(trip.transfers), right, y + 33, '400 28px', COLOR.fg2, 'right', 150)
  }
  if (plan) {
    row(plan.out, plan.origin, plan.startStop, trains)
    if (plan.back) row(plan.back, plan.endStop, plan.origin, trains + ROW)
    else write('No way back after the hike', PAD, trains + ROW + 33, '400 32px', COLOR.fg2)
  }

  if (warning) write(`⚠ ${warning}`, PAD, height - 36, '700 34px', COLOR.warn)
  return canvas
}

/** The picture as a file for the share sheet; null when the browser can't draw it: the link then goes without */
export async function shareCard(info: ShareInfo): Promise<File | null> {
  try {
    const canvas = draw(info)
    const blob = canvas && (await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png')))
    return blob && new File([blob], 'walter-hike.png', { type: 'image/png' })
  } catch {
    return null
  }
}
