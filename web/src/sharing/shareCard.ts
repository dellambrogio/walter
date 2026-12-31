// The picture sent with a shared hike's link, as a chat shows it above the link: its name on Walter's red, then its length, the
// day, the connection there, its elevation profile with when it starts and ends, the weather by the hour under it, the connection back, and the warning; a cycling, mountain bike or skating route's surface and traffic under its profile. Drawn here, in the browser: a chat can't
// make a preview of its own, as the hike is in the link's hash, which no server gets.

import type { Trip } from '../data_providers/sbb/api'
import { hhmm } from '../data_providers/sbb/clock'
import { BORDER, onMinimap, SIZE } from '../ui/panels/switzerland'
import { dayWord } from '../ui/trip/calendar'
import { legName } from '../ui/trip/legs'
import { SBB_ARROWS, SBB_RED } from '../ui/trip/sbbArrows'
import { changes, dayLabel, formatStats, time, type ShareInfo } from './share'
import { weatherStrip } from './weatherStrip'

const WIDTH = 1200
const PAD = 48
const HEAD = 268
const FONT = '"Helvetica Neue", Helvetica, Inter, Roboto, Arial, sans-serif'
// the dark look's colours (index.css), whatever the visitor's: the picture is for someone else
const COLOR = { head: '#8a0f14', body: '#1a1a19', fg: '#f0efec', fg2: '#c3c2b7', fill: 'rgba(240, 239, 236, 0.14)', warn: '#f0a81e', land: 'rgba(255, 255, 255, 0.28)' }
const SIDE = 280 // a connection's column, there and back: at most this wide
const GAP = 48 // between the hike and the text on either side

const cut = (text: string, width: number, measure: (text: string) => number): string => {
  if (measure(text) <= width) return text
  let chars = [...text]
  while (chars.length && measure(`${chars.join('')}…`) > width) chars = chars.slice(0, -1)
  return `${chars.join('').trimEnd()}…`
}

/** The text in at most `max` lines no wider than `width`, the last one cut with … when there's more */
export function wrap(text: string, width: number, max: number, measure: (text: string) => number): string[] {
  const lines: string[] = []
  let rest = text.split(/[^\S\u00a0]+/).filter(Boolean) // not at a no-break space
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

const STRIP = { font: `400 28px ${FONT}`, bold: `700 28px ${FONT}`, bar: 22, row: 42, swatch: 22 }

/** A strip's title and parts as lines of the width: each part's place from the left and its line */
export function flow(title: string, parts: string[], width: number, measure: (text: string, bold: boolean) => number): { x: number; line: number }[] {
  const start = measure(title, true) + 32
  let [x, line] = [start, 0]
  return parts.map((text) => {
    const w = STRIP.swatch + 10 + measure(text, false)
    if (x > start && x + w > width) [x, line] = [start, line + 1]
    const place = { x, line }
    x += w + 32
    return place
  })
}

function draw(info: ShareInfo): HTMLCanvasElement | null {
  const { plan } = info
  const [known, warning] = info.day ?? []
  const dayLine = known ?? (plan && dayLabel(plan.day))
  const day = HEAD + 160 // the day's three columns: there, the hike, back
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) return null
  const weatherDay = plan?.day ?? info.hikingDay
  const weather = weatherDay && info.hoursOn && info.time_h ? weatherStrip(info.hoursOn(weatherDay), plan, info.time_h) : null
  const strips = [...(weather ? [weather] : []), ...(info.strips ?? [])].map((strip) => {
    const places = flow(strip.title, strip.parts.map((p) => p.text), WIDTH - 2 * PAD, (text, bold) => {
      c.font = bold ? STRIP.bold : STRIP.font
      return c.measureText(text).width
    })
    return { ...strip, places, height: STRIP.bar + 14 + (Math.max(0, ...places.map((p) => p.line)) + 1) * STRIP.row + 22 }
  })
  const bare = HEAD + 344 + (plan ? 188 : 0) // without the strips and the warning
  const height = bare + strips.reduce((sum, s) => sum + s.height, 0) + (warning ? 60 : 0)
  canvas.width = WIDTH
  canvas.height = height // after measuring: it clears the canvas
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

  // the hike alone, between the connections, over when it starts and ends
  // each column as wide as its text, so the hike is as far from the one as from the other
  const widest = (font: string, texts: string[]) => {
    c.font = `${font} ${FONT}`
    return Math.max(0, ...texts.map(measure))
  }
  const names = (name: string) => {
    c.font = `400 28px ${FONT}`
    return wrap(name, SIDE, 2, measure)
  }
  const ride = (trip: Trip) => {
    const leg = trip.legs.find((l) => l.mode !== 'WALK')
    c.font = `700 30px ${FONT}`
    return leg ? cut(legName(leg), SIDE - 80, measure) : ''
  }
  const columnWidth = (trip: Trip, from: string, to: string) =>
    Math.max(80 + widest('700 30px', [ride(trip)]), widest('700 40px', [time(trip.depart), time(trip.arrive)]), widest('400 28px', [changes(trip.transfers), ...names(from), ...names(to)]))
  c.font = `400 32px ${FONT}`
  const noBack = wrap(`No way back after the ${dayWord(plan ?? {})}`, SIDE, 3, measure)
  const there = plan?.out ? columnWidth(plan.out, plan.origin, plan.startStop) + GAP : 0
  const home = !plan?.out ? 0 : GAP + (plan.back ? columnWidth(plan.back, plan.endStop, plan.origin) : widest('400 32px', noBack))
  // 12: the dots at its ends
  const box = { x: PAD + there + 12, y: plan ? day + 16 : day, w: WIDTH - 2 * PAD - there - home - 24, h: plan ? 234 : 130 }
  const points = profilePoints(info.elevations, box)
  const [first, last] = [points[0], points[points.length - 1]]
  if (plan) {
    const under = box.y + box.h + 62
    write(hhmm(plan.hike.start), first[0] - 12, under, '700 40px', COLOR.fg)
    write(hhmm(plan.hike.end), last[0] + 12, under, '700 40px', COLOR.fg, 'right')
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

  // its weather by the hour, what it runs on and how busy its roads are, below the profile on its scale, each part named under the bar
  let y = bare - 16
  for (const { title, runs, parts, places, height: h } of strips) {
    const steps = runs.reduce((sum, [, n]) => sum + n, 0)
    let at = 0
    for (const [color, n] of runs) {
      const [from, to] = [at / steps, (at + n) / steps].map((f) => Math.round(box.x + f * box.w))
      c.fillStyle = color
      c.fillRect(from, y, to - from, STRIP.bar)
      at += n
    }
    const base = y + STRIP.bar + 14 + 28
    write(title, PAD, base, '700 28px', COLOR.fg)
    parts.forEach(({ color, text }, i) => {
      const [x, line] = [PAD + places[i].x, base + places[i].line * STRIP.row]
      c.fillStyle = color
      c.fillRect(x, line - 20, STRIP.swatch, STRIP.swatch)
      write(text, x + STRIP.swatch + 10, line, '400 28px', COLOR.fg2)
    })
    y += h
  }

  // a connection: the SBB logo, its first train or bus and the changes, then from where and to where
  const column = (trip: Trip, from: string, to: string, x: number) => {
    c.save()
    c.translate(x, day + 2)
    c.scale(0.8, 0.8) // 64 × 40
    c.fillStyle = SBB_RED
    c.fillRect(0, 0, 80, 50)
    c.fillStyle = '#fff'
    c.fill(new Path2D(SBB_ARROWS))
    c.restore()
    write(ride(trip), x + 80, day + 32, '700 30px', COLOR.fg)
    write(changes(trip.transfers), x, day + 80, '400 28px', COLOR.fg2, 'left', SIDE)
    const stop = (at: string, name: string, y: number) => {
      write(time(at), x, y, '700 40px', COLOR.fg)
      names(name).forEach((text, i) => write(text, x, y + 36 + i * 32, '400 28px', COLOR.fg2, 'left', SIDE))
    }
    stop(trip.depart, from, day + 140)
    stop(trip.arrive, to, day + 258)
  }
  if (plan?.out) {
    const x = right - home + GAP
    column(plan.out, plan.origin, plan.startStop, PAD)
    if (plan.back) column(plan.back, plan.endStop, plan.origin, x)
    else noBack.forEach((text, i) => write(text, x, day + 32 + i * 42, '400 32px', COLOR.fg2))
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
