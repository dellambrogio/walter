// The signs of the places on the map: a white pictogram on a round dot of its family's colour. A colour per family, not
// per kind: more can't be told apart, least of all with colour blindness (signs.test.ts); the pictogram says the kind.
// Square is for transport (stops.ts, carSharing.ts).

import type { ExpressionSpecification } from 'maplibre-gl'

/** The families' colours, apart from each other and from My Hikes' magenta, also with red-green colour blindness */
export const FAMILIES = {
  stay: '#7a3b1d', // sleeping and eating: huts, hotels, camping, restaurants
  water: '#1f8fd6',
  see: '#6a45c9', // viewpoints, sights, webcams
  rest: '#6a9a2a', // outdoors: picnic sites, shelters
  service: '#5d6b78', // toilets, rentals, cross-country centres
} as const

/** A white glyph in a 24×24 box: `fill` paths in white, `line` paths drawn as white lines (`width` wide), `cut` paths in
 *  the sign's colour, then `over` in white */
export type Glyph = { fill: string[]; line?: { d: string; width: number }[]; cut?: string[]; over?: string[] }

/** The signs' pixel ratio: drawn at 4 px a CSS px, sharp when they grow to twice their size on a 2x screen */
export const ICON_RATIO = 4
/** A sign's size on the map at icon-size 1, px */
export const SIGN_PX = 14

/** From this zoom on a sign is large enough to read its pictogram; before it, the minor places are a plain dot */
export const SIGNS_FROM = 12

const zooms = (stops: [zoom: number, px: number][]): ExpressionSpecification =>
  ['interpolate', ['linear'], ['zoom'], ...stops.flatMap(([zoom, px]) => [zoom, px / SIGN_PX])] as unknown as ExpressionSpecification

/** The signs' sizes by what they matter to a hike, px at each zoom */
export const SIGN_SIZE = {
  hut: zooms([[7, 13], [11, 16], [14, 21], [16, 25]]),
  place: zooms([[7, 13], [11, 16], [14, 18], [16, 25]]),
}

/** A minor place's image: its plain dot, then its sign */
export const dotThenSign = (dot: string, sign: string): ExpressionSpecification => ['step', ['zoom'], dot, SIGNS_FROM, sign]

function canvas28(): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIGN_PX * ICON_RATIO
  const c = canvas.getContext('2d')!
  c.scale(ICON_RATIO / 2, ICON_RATIO / 2) // drawn in a 28 px square
  return c
}

function disc(c: CanvasRenderingContext2D, color: string, radius: number) {
  c.fillStyle = color
  c.beginPath()
  c.arc(14, 14, radius, 0, Math.PI * 2)
  c.fill()
}

const pixels = (c: CanvasRenderingContext2D) => c.getImageData(0, 0, c.canvas.width, c.canvas.height)

/** Draws a glyph in a 24×24 box, in `ink`, its cuts in `paper` */
export function drawGlyph(c: CanvasRenderingContext2D, { fill, line, cut, over }: Glyph, ink: string, paper: string) {
  c.fillStyle = c.strokeStyle = ink
  c.lineCap = c.lineJoin = 'round'
  for (const d of fill) c.fill(new Path2D(d))
  for (const { d, width } of line ?? []) {
    c.lineWidth = width
    c.stroke(new Path2D(d))
  }
  c.fillStyle = paper
  for (const d of cut ?? []) c.fill(new Path2D(d))
  c.fillStyle = ink
  for (const d of over ?? []) c.fill(new Path2D(d))
}

/** The glyph in white on a dot of the colour with a white ring, 56 px for a 14 px icon. `outlined`: the other way round,
 *  in the colour on white, for a place that opens its own page elsewhere */
export function signImage(color: string, glyph: Glyph, outlined = false): ImageData {
  const c = canvas28()
  disc(c, '#ffffff', 13.8)
  disc(c, color, 12.6)
  if (outlined) disc(c, '#ffffff', 10.6)
  const scale = outlined ? 0.6 : 0.68
  c.translate(14 - 12 * scale, 14 - 12 * scale)
  c.scale(scale, scale)
  if (outlined) drawGlyph(c, glyph, color, '#ffffff')
  else drawGlyph(c, glyph, '#ffffff', color)
  return pixels(c)
}

/** A minor place from afar: a small dot of its colour, ringed in white. As large an image as the sign, so it's as easy to hit */
export function plainDotImage(color: string): ImageData {
  const c = canvas28()
  disc(c, '#ffffff', 7.6)
  disc(c, color, 5.8)
  return pixels(c)
}
