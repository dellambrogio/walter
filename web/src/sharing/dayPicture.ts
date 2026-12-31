// The picture Plan's Share sends with the link: the hike's name and Plan's summary card with the
// day at a glance (ui/mobile/DayStrip), with what its Check warns of, the hike on the map, what the bar's colours are and the connections there and back. In the app's own
// colours, light or dark as it's shown

import { symbolIcon, temp } from '../data_providers/meteoswiss/weather'
import { hhmm } from '../data_providers/sbb/clock'
import { layStrip, TWILIGHT, type StripDay } from '../ui/trip/dayStrip'
import { formatHours } from '../ui/shared/format'
import { STOP_SYMBOLS } from '../layers/stops'
import { changes, hoursBetween, rideLines, time, type RideWith } from '../ui/trip/legs'
import { POST_BLACK, POST_RED, POST_YELLOW } from '../ui/trip/postMark'
import { SBB_ARROWS, SBB_RED } from '../ui/trip/sbbArrows'
import { dayMapImage, frameLine } from './dayMap'
import { wrap } from './shareCard'

export type DayPicture = StripDay & { title: string; date: string; times: string; figures: string; from: string | null; color: string; lines: [number, number][][]; what: string; winter: boolean; warning: { bad: boolean; text: string } | null }

const WIDTH = 1200
const EDGE = 60 // the name's, and the card's
const PAD = EDGE + 48 // inside the card
const MAP = { w: WIDTH - 2 * EDGE, h: 540 }
const MAP_MS = 2500 // to wait for the map at most: browsers open the share sheet only soon after the tap
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif" // the app's (index.css)
const BRAND = '"Helvetica Neue", Helvetica, Inter, Arial, sans-serif' // and its wordmark's
const STRIP = { dark: '#3b4a6b', light: '#ffe08a', ride: '#77756f' } // the bar's, in both looks (mobile.css)

/** The app's colours as they are now (index.css), light or dark */
function theme() {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return { back: v('--surface'), fg: v('--fg'), fg2: v('--fg-2'), accent: v('--accent'), card: v('--hover'), warn: v('--warn'), err: v('--err'), border: v('--border') }
}

const GLYPH: Partial<Record<RideWith, string>> = { bus: 'bus', lift: 'cablecar', boat: 'boat', tram: 'tram' }

/** What a ride is with, as on Travel's cards (RideIcons): h high, its left at x; how wide it is */
function drawRide(c: CanvasRenderingContext2D, kind: RideWith, x: number, y: number, h: number, ink: string): number {
  const symbol = STOP_SYMBOLS.find((s) => s.id === GLYPH[kind])
  const [w, box] = kind === 'SBB' ? [h * 1.6, 50] : kind === 'PostBus' ? [h, 56] : [h, 24]
  c.save()
  c.translate(x, y)
  if (!symbol) {
    c.beginPath()
    c.roundRect(0, 0, w, h, 6)
    c.fillStyle = kind === 'SBB' ? SBB_RED : POST_YELLOW
    c.fill()
  }
  c.scale(h / box, h / box)
  const fill = (d: string, color: string) => { c.fillStyle = color; c.fill(new Path2D(d)) }
  if (kind === 'SBB') fill(SBB_ARROWS, '#fff')
  else if (kind === 'PostBus') [[POST_RED, '#f00'], [POST_BLACK, '#000']].forEach(([d, color]) => fill(d, color))
  else if (symbol) {
    // on a canvas of its own: what's cut out shows the card behind
    const size = Math.ceil(h * 2)
    const own = document.createElement('canvas')
    own.width = own.height = size
    const g = own.getContext('2d')
    if (g) {
      g.scale(size / 24, size / 24)
      g.fillStyle = ink
      symbol.glyph.fill.forEach((d) => g.fill(new Path2D(d)))
      g.globalCompositeOperation = 'destination-out'
      symbol.glyph.cut?.forEach((d) => g.fill(new Path2D(d)))
      c.drawImage(own, 0, 0, 24, 24)
    }
  }
  c.restore()
  return w
}

function draw(p: DayPicture, map: HTMLImageElement | null): HTMLCanvasElement | null {
  const COLOR = theme()
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) return null
  const measure = (text: string) => c.measureText(text).width
  c.font = `700 62px ${FONT}`
  const title = wrap(p.title, WIDTH - 2 * EDGE - 260, 3, measure)
  const { trips, x, written, weather, sun } = layStrip(p)
  const under = 72 + title.length * 72 // below the title
  const mapAt = under + 24
  c.font = `600 38px ${FONT}`
  const warned = p.warning ? wrap(p.warning.text.replace(/(\d|gusts) /g, '$1\u00a0'), WIDTH - 2 * EDGE - 130, 2, measure) : []
  const warnAt = mapAt + (map ? MAP.h + 24 : 0)
  const card = warnAt + (warned.length ? warned.length * 50 + 48 + 24 : 0)
  const strip = card + 196 // where the weather starts
  const bar = strip + (weather.length ? 152 : 0)
  canvas.width = WIDTH
  const legendAt = bar + (sun ? 206 : 152)
  const cardEnd = legendAt + 40 + 44
  // the connections there and back, their lines on as many rows as they need
  c.font = `600 34px ${FONT}`
  const ways = (['There', 'Back'] as const).flatMap((name, i) => {
    const trip = p.rides[i]
    if (!trip?.legs.length) return []
    let [x, row] = [0, 0]
    const lines = rideLines(trip).map((l, n) => {
      const w = (l.kind === 'SBB' ? 61 : 38) + (l.line ? 12 + measure(l.line) : 0)
      const gap = n ? 48 : 0 // the › before it
      if (x + gap + w > WIDTH - 2 * PAD) [x, row] = [0, row + 1]
      else x += gap
      const place = { ...l, x, row, after: n > 0 }
      x += w
      return place
    })
    return [{ name, trip, lines, h: 190 + row * 56 }]
  })
  const waysAt = cardEnd + 24
  canvas.height = (ways.length ? waysAt + ways.reduce((sum, w) => sum + w.h, 0) + 16 : cardEnd) + EDGE // after measuring: it clears the canvas
  const write = (text: string, at: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') => {
    c.font = `${font} ${FONT}`
    c.fillStyle = color
    c.textAlign = align
    c.fillText(text, at, y)
  }
  const inner = WIDTH - 2 * PAD
  const at = (minutes: number) => PAD + x(minutes) * inner
  const box = (start: number, end: number, y: number, h: number, r: number) => {
    c.beginPath()
    c.roundRect(at(start), y, at(end) - at(start), h, r)
  }

  c.fillStyle = COLOR.back
  c.fillRect(0, 0, WIDTH, canvas.height)
  title.forEach((line, i) => write(line, EDGE, 118 + i * 72, '700 62px', COLOR.fg))
  if (map) {
    const { points } = frameLine(p.lines.flat(), MAP.w, MAP.h)
    let from = 0
    const pieces = p.lines.map((line) => points.slice(from, (from += line.length)))
    c.save()
    c.beginPath()
    c.roundRect(EDGE, mapAt, MAP.w, MAP.h, 36)
    c.clip()
    c.drawImage(map, EDGE, mapAt, MAP.w, MAP.h)
    c.translate(EDGE, mapAt)
    c.lineCap = c.lineJoin = 'round'
    for (const [width, color] of [[17, '#fff'], [10, p.color]] as const) {
      c.beginPath()
      for (const piece of pieces) piece.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke()
    }
    const [first, last] = [points[0], points[points.length - 1]]
    const round = Math.hypot(first[0] - last[0], first[1] - last[1]) < 30 // back at the start: one mark
    for (const [[x, y], letter] of (pieces.length > 1 ? [] : round ? [[first, 'S']] : [[last, 'E'], [first, 'S']]) as [[number, number], string][]) {
      c.beginPath()
      c.arc(x, y, 21, 0, 2 * Math.PI)
      c.fillStyle = '#0b0b0b'
      c.fill()
      c.lineWidth = 4
      c.strokeStyle = '#fff'
      c.stroke()
      write(letter, x, y + 9, '700 26px', '#fff', 'center')
    }
    // the map's terms ask for its source wherever it's shown
    c.font = `400 22px ${FONT}`
    const credit = '© swisstopo'
    const w = measure(credit) + 20
    c.fillStyle = 'rgba(255, 255, 255, 0.8)'
    c.fillRect(MAP.w - w - 16, MAP.h - 34, w + 16, 34)
    write(credit, MAP.w - 26, MAP.h - 10, '400 22px', '#333', 'right')
    c.restore()
  }
  if (p.warning) {
    const [tone, h] = [p.warning.bad ? COLOR.err : COLOR.warn, warned.length * 50 + 48]
    c.beginPath()
    c.roundRect(EDGE, warnAt, WIDTH - 2 * EDGE, h, 28)
    c.globalAlpha = 0.12
    c.fillStyle = tone
    c.fill()
    c.globalAlpha = 1
    c.lineWidth = 3
    c.strokeStyle = tone
    c.stroke()
    c.save()
    c.translate(EDGE + 28, warnAt + 25)
    c.scale(48 / 24, 48 / 24)
    c.lineWidth = 2
    c.lineCap = c.lineJoin = 'round'
    c.stroke(new Path2D('M12 3.5L22 20.5H2zM12 10v5M12 17.6v.2')) // the app's sign (DayWarning)
    c.restore()
    warned.forEach((line, i) => write(line, EDGE + 96, warnAt + 62 + i * 50, '600 38px', COLOR.fg))
  }
  // Walter's wordmark
  const right = WIDTH - PAD
  const edge = WIDTH - EDGE
  c.font = `700 56px ${BRAND}`
  c.fillStyle = COLOR.fg
  c.textAlign = 'right'
  c.fillText('Walter', edge - 24, 116)
  c.strokeStyle = COLOR.accent
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(edge - 10, 66)
  c.lineTo(edge - 10, 86)
  c.moveTo(edge - 20, 76)
  c.lineTo(edge, 76)
  c.stroke()

  c.fillStyle = COLOR.card
  c.beginPath()
  c.roundRect(EDGE, card, WIDTH - 2 * EDGE, cardEnd - card, 48)
  c.fill()
  write(p.date, PAD, card + 84, '700 50px', COLOR.fg)
  write(p.times, right, card + 84, '700 50px', COLOR.fg, 'right')
  write(p.figures, PAD, card + 144, '400 38px', COLOR.fg2)
  if (p.from) write(p.from, right, card + 144, '400 38px', COLOR.fg2, 'right')

  for (const w of weather) {
    const middle = at((w.start + w.end) / 2)
    c.globalAlpha = w.away ? 0.4 : 1
    write(symbolIcon(w.symbol), middle, strip + 66, '400 66px', COLOR.fg, 'center')
    if (w.temp !== null) write(`${temp(w.temp)}°`, middle, strip + 124, '700 40px', COLOR.fg, 'center')
  }
  c.globalAlpha = 1

  // light and dark, the trains and the hike over them
  const sky = c.createLinearGradient(PAD, 0, right, 0)
  if (sun) {
    const shade = (m: number) => { // the colour at a minute, as a gradient's stops are only from its start to its end
      const light = Math.min(1, Math.max(0, Math.min((m - sun.rise + TWILIGHT) / TWILIGHT, (sun.set + TWILIGHT - m) / TWILIGHT)))
      const [a, b] = [STRIP.dark, STRIP.light].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
      return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * light)).join(', ')})`
    }
    const [from, to] = [written[0] * 60, written[0] * 60 + 60 / (x(60) - x(0))]
    const stops = [from, sun.rise - TWILIGHT, sun.rise, sun.set, sun.set + TWILIGHT, to].filter((m) => m >= from && m <= to)
    for (const m of stops) sky.addColorStop(Math.min(1, Math.max(0, x(m))), shade(m))
  }
  c.fillStyle = sun ? sky : STRIP.light
  c.beginPath()
  c.roundRect(PAD, bar, inner, 66, 33)
  c.fill()
  const part = (start: number, end: number, color: string) => {
    box(start, end, bar + 18, 30, 15)
    c.fillStyle = color
    c.fill()
  }
  for (const t of trips) part(t.start, t.end, STRIP.ride)
  part(p.hike.start, p.hike.end, p.color)
  const { lunch } = p.hike
  if (lunch.minutes) {
    box(lunch.start, lunch.start + lunch.minutes, bar + 18, 30, 0)
    c.fillStyle = 'rgba(255, 255, 255, 0.65)'
    c.fill()
  }
  for (const h of written) {
    const share = x(h * 60)
    write(String(h), at(h * 60), bar + 112, '400 34px', COLOR.fg2, share < 0.01 ? 'left' : share > 0.99 ? 'right' : 'center')
  }
  if (sun) {
    write(`Sunrise ${hhmm(sun.rise)}`, PAD, bar + 172, '400 36px', COLOR.fg2)
    write(`Sunset ${hhmm(sun.set)}`, right, bar + 172, '400 36px', COLOR.fg2, 'right')
  }
  // what the bar's colours are
  let from = PAD
  const key = (label: string, color: string, lunchOver = false) => {
    c.beginPath()
    c.roundRect(from, legendAt + 6, 44, 26, 13)
    c.fillStyle = color
    c.fill()
    if (lunchOver) {
      c.fillStyle = 'rgba(255, 255, 255, 0.65)'
      c.fill()
    }
    write(label, from + 58, legendAt + 31, '400 34px', COLOR.fg2)
    from += 58 + measure(label) + 40
  }
  key(p.what, p.color)
  if (lunch.minutes) key('Lunch', p.color, true)
  if (trips.length) {
    key('Journey', STRIP.ride)
  }

  if (ways.length) {
    c.fillStyle = COLOR.card
    c.beginPath()
    c.roundRect(EDGE, waysAt, WIDTH - 2 * EDGE, canvas.height - EDGE - waysAt, 48)
    c.fill()
    let top = waysAt
    ways.forEach(({ name, trip, lines, h }, i) => {
      if (i) {
        c.fillStyle = COLOR.border
        c.fillRect(PAD, top + 6, inner, 2)
      }
      write(name, PAD, top + 66, '400 38px', COLOR.fg2)
      write(`${time(trip.depart)} → ${time(trip.arrive)}`, PAD + 120, top + 66, '700 42px', COLOR.fg)
      write(`${formatHours(hoursBetween(trip.depart, trip.arrive))} · ${changes(trip.transfers)}`, right, top + 66, '400 36px', COLOR.fg2, 'right')
      c.font = `400 36px ${FONT}`
      const [ends] = wrap(`${trip.legs[0].from} → ${trip.legs[trip.legs.length - 1].to}`, inner, 1, measure)
      write(ends, PAD, top + 116, '400 36px', COLOR.fg)
      for (const l of lines) {
        const [x, y] = [PAD + l.x, top + 138 + l.row * 56]
        if (l.after && l.x) write('›', x - 24, y + 30, '400 38px', COLOR.fg2, 'center')
        const w = drawRide(c, l.kind, x, y, 38, COLOR.fg2)
        if (l.line) write(l.line, x + w + 12, y + 31, '600 34px', COLOR.fg)
      }
      top += h
    })
  }
  return canvas
}

/** Asks for the picture's map ahead, so that it's there when Share is tapped */
export const readyDayMap = (lines: DayPicture['lines'], winter: boolean) => dayMapImage(lines.flat(), MAP.w, MAP.h, winter)

/** The picture as a file for the share sheet; null when the browser can't draw it: the link then goes without */
export async function dayPicture(p: DayPicture): Promise<File | null> {
  try {
    // without the map when it takes too long
    const map = await Promise.race([readyDayMap(p.lines, p.winter), new Promise<null>((done) => setTimeout(() => done(null), MAP_MS))])
    const canvas = draw(p, map)
    const blob = canvas && (await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png')))
    return blob && new File([blob], 'walter-day.png', { type: 'image/png' })
  } catch {
    return null
  }
}
