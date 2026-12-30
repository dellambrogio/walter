import { expect, test } from 'vitest'
import { DANGER_COLORS } from './avalanches'
import { MY_HIKES_COLOR } from './myHikes'
import { FAMILIES } from './signs'
import { SNOW_CLASSES } from './snow'
import { GUST_BANDS } from './wind'

// How far apart two colours look (CIE76 in Lab; about 2 is just seen), as seen with full colour vision, and without the red
// or the green cones (Machado, Oliveira, Fernandes 2009)
type Rgb = number[]
const VISION: Record<string, number[][]> = {
  full: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
}
const linear = (hex: string): Rgb =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
const times = (m: number[][], v: number[]) => m.map((row) => row.reduce((sum, a, i) => sum + a * v[i], 0))
const lab = (rgb: Rgb) => {
  const [x, y, z] = times([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]], rgb.map((v) => Math.min(1, Math.max(0, v))))
    .map((v, i) => v / [0.95047, 1, 1.08883][i])
    .map((t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116))
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
const apart = (a: string, b: string, vision = 'full') => {
  const [p, q] = [a, b].map((c) => lab(times(VISION[vision], linear(c))))
  return Math.hypot(...p.map((v, i) => v - q[i]))
}

test.each(Object.keys(VISION))('the families are told apart, and from My Hikes: %s', (vision) => {
  const colors = Object.values(FAMILIES)
  colors.forEach((a, i) => colors.slice(i + 1).forEach((b) => expect(apart(a, b, vision), `${a} ${b}`).toBeGreaterThan(15)))
  for (const c of colors) expect(apart(c, MY_HIKES_COLOR, vision), c).toBeGreaterThan(10)
})

test('white pictograms are readable on every family (3:1, WCAG for graphics)', () => {
  for (const c of Object.values(FAMILIES)) {
    const [r, g, b] = linear(c)
    expect(1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05), c).toBeGreaterThan(3)
  }
})

test('the gusts look like neither the avalanche danger nor the snow depth, and get darker', () => {
  const gusts = GUST_BANDS.flatMap(([, c]) => (c ? [c] : []))
  for (const g of gusts) for (const other of DANGER_COLORS.slice(1)) expect(apart(g, other), `${g} ${other}`).toBeGreaterThan(30)
  for (const g of gusts) for (const [, other] of SNOW_CLASSES.slice(1)) expect(apart(g, other), `${g} ${other}`).toBeGreaterThan(10)
  const light = gusts.map((c) => lab(linear(c))[0])
  expect(light).toEqual([...light].sort((a, b) => b - a))
})
