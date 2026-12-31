// The picture Plan's Share sends with the link: the hike's name and Plan's summary card with the
// day at a glance (ui/mobile/DayStrip), always in the light look, as it's for someone else

import { symbolIcon, temp } from '../data_providers/meteoswiss/weather'
import { hhmm } from '../data_providers/sbb/clock'
import { layStrip, TWILIGHT, type StripDay } from '../ui/trip/dayStrip'
import { wrap } from './shareCard'

export type DayPicture = StripDay & { title: string; date: string; times: string; figures: string; from: string | null; color: string }

const WIDTH = 1200
const EDGE = 60 // the name's, and the card's
const PAD = EDGE + 48 // inside the card
const FONT = '"Helvetica Neue", Helvetica, Inter, Roboto, Arial, sans-serif'
const COLOR = { back: '#fdfdfb', fg: '#0b0b0b', fg2: '#52514c', red: '#e5322d', card: '#f0efeb', dark: '#3b4a6b', light: '#ffe08a', ride: '#77756f' }

function draw(p: DayPicture): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) return null
  const measure = (text: string) => c.measureText(text).width
  c.font = `700 62px ${FONT}`
  const title = wrap(p.title, WIDTH - 2 * EDGE - 260, 3, measure)
  const { trips, x, written, weather, sun } = layStrip(p)
  const under = 72 + title.length * 72 // below the title
  const card = under + 24
  const strip = card + 196 // where the weather starts
  const bar = strip + (weather.length ? 152 : 0)
  canvas.width = WIDTH
  canvas.height = bar + 232 + EDGE - (sun ? 0 : 54) // after measuring: it clears the canvas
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
  // Walter's wordmark
  const right = WIDTH - PAD
  const edge = WIDTH - EDGE
  write('Walter', edge - 24, 116, '700 56px', COLOR.fg, 'right')
  c.strokeStyle = COLOR.red
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(edge - 10, 66)
  c.lineTo(edge - 10, 86)
  c.moveTo(edge - 20, 76)
  c.lineTo(edge, 76)
  c.stroke()

  c.fillStyle = COLOR.card
  c.beginPath()
  c.roundRect(EDGE, card, WIDTH - 2 * EDGE, canvas.height - EDGE - card, 48)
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
      const [a, b] = [COLOR.dark, COLOR.light].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
      return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * light)).join(', ')})`
    }
    const [from, to] = [written[0] * 60, written[0] * 60 + 60 / (x(60) - x(0))]
    const stops = [from, sun.rise - TWILIGHT, sun.rise, sun.set, sun.set + TWILIGHT, to].filter((m) => m >= from && m <= to)
    for (const m of stops) sky.addColorStop(Math.min(1, Math.max(0, x(m))), shade(m))
  }
  c.fillStyle = sun ? sky : COLOR.light
  c.beginPath()
  c.roundRect(PAD, bar, inner, 66, 33)
  c.fill()
  const part = (start: number, end: number, color: string) => {
    box(start, end, bar + 18, 30, 15)
    c.fillStyle = color
    c.fill()
  }
  for (const t of trips) part(t.start, t.end, COLOR.ride)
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
  return canvas
}

/** The picture as a file for the share sheet; null when the browser can't draw it: the link then goes without */
export async function dayPicture(p: DayPicture): Promise<File | null> {
  try {
    const canvas = draw(p)
    const blob = canvas && (await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png')))
    return blob && new File([blob], 'walter-hike.png', { type: 'image/png' })
  } catch {
    return null
  }
}
