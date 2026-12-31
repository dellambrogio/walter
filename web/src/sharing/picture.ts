// The picture Share sends with a link, the same for a hike, a ride, a ski trail and Plan's day: its name, it on the map, its figures
// and its profile. Plan's has the day too: what its Check warns of, its summary card with the day at a glance (ui/mobile/DayStrip)
// and the connections there and back. In the app's own colours, light or dark as it's shown

import { symbolIcon, temp } from '../data_providers/meteoswiss/weather'
import { hhmm } from '../data_providers/sbb/clock'
import { layStrip, TWILIGHT, type StripDay } from '../ui/trip/dayStrip'
import { formatHours } from '../ui/shared/format'
import { STOP_SYMBOLS } from '../layers/stops'
import { changes, hoursBetween, rideLines, time, type RideWith } from '../ui/trip/legs'
import { POST_BLACK, POST_RED, POST_YELLOW } from '../ui/trip/postMark'
import { SBB_ARROWS, SBB_RED } from '../ui/trip/sbbArrows'
import { frameLine, mapImage } from './pictureMap'

/** A planned day, with what its strip is drawn from */
type Day = StripDay & { date: string; times: string; from: string | null; what: string; warning: { bad: boolean; text: string } | null }

export type SharePicture = {
  title: string
  color: string // its line's
  lines: [number, number][][] // LV95, a ski network's branches
  winter: boolean // on the winter map
  figures: string // "1 h 50 · 4 km · ↑ 380 m"
  km: number
  climbs: string | null // "↑ 380 m · ↓ 400 m"
  elevations: number[] | null // at even steps along it
  range?: [low: number, top: number] // without a profile
  day?: Day
}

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

/** The profile's points in a box, start to end. A nearly flat one stays so (100 m at least) */
export function profilePoints(elevations: number[], low: number, top: number, box: { x: number; y: number; w: number; h: number }): [number, number][] {
  const range = Math.max(top - low, 100)
  return elevations.map((m, i) => [box.x + (i / (elevations.length - 1)) * box.w, box.y + box.h - ((m - low) / range) * box.h])
}

const PROFILE = 200 // its height

function draw(p: SharePicture, map: HTMLImageElement | null): HTMLCanvasElement | null {
  const COLOR = theme()
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) return null
  const measure = (text: string) => c.measureText(text).width
  c.font = `700 62px ${FONT}`
  const title = wrap(p.title, WIDTH - 2 * EDGE - 260, 3, measure)
  const { day } = p
  const laid = day && layStrip(day)
  const under = 72 + title.length * 72 // below the title
  const mapAt = under + 24
  c.font = `600 38px ${FONT}`
  const warned = day?.warning ? wrap(day.warning.text.replace(/(\d|gusts) /g, '$1\u00a0'), WIDTH - 2 * EDGE - 130, 2, measure) : []
  const warnAt = mapAt + (map ? MAP.h + 24 : 0)
  const card = warnAt + (warned.length ? warned.length * 50 + 48 + 24 : 0)
  const strip = card + 196 // where the weather starts
  const bar = strip + (laid?.weather.length ? 152 : 0)
  canvas.width = WIDTH
  const legendAt = bar + (laid?.sun ? 206 : 152)
  const dayEnd = legendAt + 40 + 44
  // the profile's: under the day's, or with the figures in its place
  const profile = p.elevations && p.elevations.length > 1 ? p.elevations : null
  const [low, top] = profile ? [profile.reduce((a, b) => Math.min(a, b)), profile.reduce((a, b) => Math.max(a, b))] : (p.range ?? [])
  const heights = low === undefined || top === undefined ? null : `${Math.round(low).toLocaleString('de-CH')}–${Math.round(top).toLocaleString('de-CH')} m`
  const headed = !day || !!profile || !!heights // a planned day without either has all it needs above
  const profileAt = day ? dayEnd + 24 : card
  const chartAt = profileAt + (day ? 0 : 76) + 104
  const cardEnd = !headed ? dayEnd : profile ? chartAt + PROFILE + 80 : chartAt - 16
  // the connections there and back, their lines on as many rows as they need
  c.font = `600 34px ${FONT}`
  const ways = (['There', 'Back'] as const).flatMap((name, i) => {
    const trip = day?.rides[i]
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
  const panel = (from: number, to: number) => {
    c.fillStyle = COLOR.card
    c.beginPath()
    c.roundRect(EDGE, from, WIDTH - 2 * EDGE, to - from, 48)
    c.fill()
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
  if (day?.warning) {
    const [tone, h] = [day.warning.bad ? COLOR.err : COLOR.warn, warned.length * 50 + 48]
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

  if (day && laid) {
    const { trips, x, written, weather, sun } = laid
    const at = (minutes: number) => PAD + x(minutes) * inner
    const box = (start: number, end: number, y: number, h: number, r: number) => {
      c.beginPath()
      c.roundRect(at(start), y, at(end) - at(start), h, r)
    }
    panel(card, dayEnd)
    write(day.date, PAD, card + 84, '700 50px', COLOR.fg)
    write(day.times, right, card + 84, '700 50px', COLOR.fg, 'right')
    write(p.figures, PAD, card + 144, '400 38px', COLOR.fg2)
    if (day.from) write(day.from, right, card + 144, '400 38px', COLOR.fg2, 'right')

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
    part(day.hike.start, day.hike.end, p.color)
    const { lunch } = day.hike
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
    key(day.what, p.color)
    if (lunch.minutes) key('Lunch', p.color, true)
    if (trips.length) key('Journey', STRIP.ride)
  }

  if (headed) {
    panel(profileAt, cardEnd)
    if (!day) {
      c.font = `700 50px ${FONT}`
      const size = Math.floor(50 * Math.min(1, inner / measure(p.figures))) // smaller when it's long: all of it is said
      write(p.figures, PAD, profileAt + 84, `700 ${size}px`, COLOR.fg)
    }
    const line = chartAt - 40
    if (p.climbs) write(p.climbs, PAD, line, '400 38px', COLOR.fg2)
    if (heights) write(heights, p.climbs ? right : PAD, line, '400 38px', COLOR.fg2, p.climbs ? 'right' : 'left')
  }
  if (profile) {
    const points = profilePoints(profile, low!, top!, { x: PAD, y: chartAt, w: inner, h: PROFILE })
    const base = chartAt + PROFILE + 14
    c.save()
    c.beginPath()
    c.roundRect(PAD, chartAt - 10, inner, base - chartAt + 10, [0, 0, 12, 12])
    c.clip()
    c.beginPath()
    points.forEach(([x, y]) => c.lineTo(x, y))
    c.lineWidth = 7
    c.lineJoin = 'round'
    c.strokeStyle = p.color
    c.stroke()
    c.lineTo(right, base)
    c.lineTo(PAD, base)
    c.globalAlpha = 0.3
    c.fillStyle = p.color
    c.fill()
    c.restore()
    write('0 km', PAD, base + 42, '400 34px', COLOR.fg2)
    write(`${p.km} km`, right, base + 42, '400 34px', COLOR.fg2, 'right')
  }

  if (ways.length) {
    panel(waysAt, canvas.height - EDGE)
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
export const readyMap = ({ lines, winter }: Pick<SharePicture, 'lines' | 'winter'>) => (lines.some((l) => l.length) ? mapImage(lines.flat(), MAP.w, MAP.h, winter) : Promise.resolve(null))

/** The picture as a file for the share sheet; null when the browser can't draw it: the link then goes without */
export async function sharePicture(p: SharePicture): Promise<File | null> {
  try {
    // without the map when it takes too long
    const map = await Promise.race([readyMap(p), new Promise<null>((done) => setTimeout(() => done(null), MAP_MS))])
    const canvas = draw(p, map)
    const blob = canvas && (await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png')))
    return blob && new File([blob], `walter-${p.day ? 'day' : 'route'}.png`, { type: 'image/png' })
  } catch {
    return null
  }
}
