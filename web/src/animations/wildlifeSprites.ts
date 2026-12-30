// Miniature SimCity-style Swiss alpine wildlife sprites (deer, ibex, chamois, marmot) drawn onto offscreen canvases
// at 4x pixelRatio with soft white halos and ground contact shadows so they read clearly over forests and meadows.

import type { AnimalIcon } from './wildlifeAnimals'

export const WILDLIFE_PIXEL_RATIO = 4

const DARK = '#1f2937'

function sprite(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = w * 2
  canvas.height = h * 2
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  draw(c)
  return c.getImageData(0, 0, canvas.width, canvas.height)
}

function halo(c: CanvasRenderingContext2D, drawShape: () => void, width = 2.6) {
  c.save()
  c.shadowColor = 'rgba(0, 0, 0, 0.28)'
  c.shadowBlur = 2.2
  c.shadowOffsetY = 0.7
  c.strokeStyle = '#ffffff'
  c.lineWidth = width
  c.lineJoin = 'round'
  c.lineCap = 'round'
  drawShape()
  c.stroke()
  c.restore()
}

function shadow(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number) {
  c.fillStyle = 'rgba(15, 23, 42, 0.22)'
  c.beginPath()
  c.ellipse(cx, cy, rx, 1.6, 0, 0, Math.PI * 2)
  c.fill()
}

/** Alpine red stag / deer facing right (flipped for left) */
function deer(facingLeft: boolean, step: 0 | 1): ImageData {
  return sprite(24, 24, (c) => {
    if (facingLeft) {
      c.translate(24, 0)
      c.scale(-1, 1)
    }
    const legSpread = step === 0 ? 2.2 : 0.7
    const drawAll = (outlineOnly: boolean) => {
      // Antlers
      c.beginPath()
      c.moveTo(16.8, 7.2)
      c.lineTo(15.2, 3.0)
      c.moveTo(15.9, 5.1)
      c.lineTo(18.0, 3.8)
      c.moveTo(18.2, 7.0)
      c.lineTo(19.6, 3.4)
      if (outlineOnly) c.stroke()
      else {
        c.strokeStyle = '#5c4033'
        c.lineWidth = 1.2
        c.lineCap = 'round'
        c.stroke()
      }
      // Legs
      c.beginPath()
      c.moveTo(8.5, 14.5)
      c.lineTo(8.5 - legSpread, 20.8)
      c.moveTo(14.5, 14.5)
      c.lineTo(14.5 + legSpread, 20.8)
      if (outlineOnly) c.stroke()
      else {
        c.strokeStyle = '#5c3317'
        c.lineWidth = 1.8
        c.lineCap = 'round'
        c.stroke()
      }
      // White tail
      c.beginPath()
      c.arc(5.8, 12.2, 1.5, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#f8fafc'
        c.fill()
      }
      // Body & neck
      c.beginPath()
      c.roundRect(6.5, 10.6, 9.8, 5.2, 2.6)
      c.moveTo(14.2, 12.2)
      c.lineTo(17.5, 7.8)
      c.lineTo(19.2, 9.0)
      c.lineTo(16.2, 13.8)
      c.closePath()
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#a0522d'
        c.fill()
      }
      // Head
      c.beginPath()
      c.ellipse(18.6, 7.8, 2.6, 1.6, 0.15, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#8b4513'
        c.fill()
        c.fillStyle = DARK
        c.beginPath()
        c.arc(19.6, 7.5, 0.55, 0, Math.PI * 2)
        c.fill()
      }
    }
    halo(c, () => drawAll(true), 2.6)
    shadow(c, 12, 21.2, 6.2)
    drawAll(false)
  })
}

/** Iconic Swiss ibex (Steinbock) with sweeping curved horns */
function ibex(facingLeft: boolean, step: 0 | 1): ImageData {
  return sprite(24, 24, (c) => {
    if (facingLeft) {
      c.translate(24, 0)
      c.scale(-1, 1)
    }
    const legSpread = step === 0 ? 1.9 : 0.6
    const drawAll = (outlineOnly: boolean) => {
      // Sweeping curved horns
      c.beginPath()
      c.moveTo(16.8, 8.2)
      c.quadraticCurveTo(13.5, 2.4, 8.8, 4.6)
      if (outlineOnly) c.stroke()
      else {
        c.strokeStyle = '#3f3f46'
        c.lineWidth = 1.9
        c.lineCap = 'round'
        c.stroke()
      }
      // Sturdy legs
      c.beginPath()
      c.moveTo(8.5, 14.8)
      c.lineTo(8.5 - legSpread, 20.8)
      c.moveTo(14.5, 14.8)
      c.lineTo(14.5 + legSpread, 20.8)
      if (outlineOnly) c.stroke()
      else {
        c.strokeStyle = '#44403c'
        c.lineWidth = 2.0
        c.lineCap = 'round'
        c.stroke()
      }
      // Stocky alpine body
      c.beginPath()
      c.roundRect(6.2, 10.6, 10.0, 5.5, 2.7)
      c.moveTo(14.5, 12.0)
      c.lineTo(17.6, 8.4)
      c.lineTo(19.0, 9.6)
      c.lineTo(16.0, 14.0)
      c.closePath()
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#6b655c'
        c.fill()
      }
      // Head
      c.beginPath()
      c.ellipse(18.2, 8.6, 2.4, 1.5, 0.2, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#57534e'
        c.fill()
        c.fillStyle = DARK
        c.beginPath()
        c.arc(19.2, 8.3, 0.55, 0, Math.PI * 2)
        c.fill()
      }
    }
    halo(c, () => drawAll(true), 2.6)
    shadow(c, 12, 21.2, 6.2)
    drawAll(false)
  })
}

/** Agile alpine chamois (Gämse) */
function chamois(facingLeft: boolean, step: 0 | 1): ImageData {
  return sprite(24, 24, (c) => {
    if (facingLeft) {
      c.translate(24, 0)
      c.scale(-1, 1)
    }
    const legSpread = step === 0 ? 2.1 : 0.7
    const drawAll = (outlineOnly: boolean) => {
      // Short hooked horns
      c.beginPath()
      c.moveTo(17.0, 7.6)
      c.lineTo(16.5, 4.6)
      c.quadraticCurveTo(16.3, 3.8, 15.4, 4.4)
      if (outlineOnly) c.stroke()
      else {
        c.strokeStyle = '#292524'
        c.lineWidth = 1.3
        c.lineCap = 'round'
        c.stroke()
      }
      // Legs
      c.beginPath()
      c.moveTo(8.8, 14.5)
      c.lineTo(8.8 - legSpread, 20.6)
      c.moveTo(14.5, 14.5)
      c.lineTo(14.5 + legSpread, 20.6)
      if (outlineOnly) c.stroke()
      else {
        c.strokeStyle = '#3b2f2f'
        c.lineWidth = 1.7
        c.lineCap = 'round'
        c.stroke()
      }
      // Tan body
      c.beginPath()
      c.roundRect(7.0, 10.8, 9.2, 4.8, 2.4)
      c.moveTo(14.2, 12.2)
      c.lineTo(17.4, 8.2)
      c.lineTo(18.8, 9.4)
      c.lineTo(16.0, 13.8)
      c.closePath()
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#8d6e4e'
        c.fill()
      }
      // Cream head with dark cheek stripe
      c.beginPath()
      c.ellipse(18.2, 8.4, 2.3, 1.5, 0.15, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#e7d7c1'
        c.fill()
        c.fillStyle = '#292524'
        c.fillRect(17.8, 8.0, 2.2, 0.9)
      }
    }
    halo(c, () => drawAll(true), 2.5)
    shadow(c, 12, 21.0, 5.8)
    drawAll(false)
  })
}

/** Plump golden-brown alpine marmot (Murmeltier) */
function marmot(facingLeft: boolean, step: 0 | 1): ImageData {
  return sprite(22, 20, (c) => {
    if (facingLeft) {
      c.translate(22, 0)
      c.scale(-1, 1)
    }
    const hop = step === 0 ? 0 : -1.0
    const drawAll = (outlineOnly: boolean) => {
      // Fluffy tail
      c.beginPath()
      c.ellipse(6.0, 13.2 + hop, 2.4, 1.4, -0.25, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#785020'
        c.fill()
      }
      // Plump body
      c.beginPath()
      c.ellipse(11.4, 13.0 + hop, 5.0, 3.6, 0, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#c48a3a'
        c.fill()
      }
      // Head
      c.beginPath()
      c.arc(16.0, 10.6 + hop, 2.6, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#b4782e'
        c.fill()
        c.fillStyle = DARK
        c.beginPath()
        c.arc(17.1, 10.2 + hop, 0.55, 0, Math.PI * 2)
        c.fill()
      }
    }
    halo(c, () => drawAll(true), 2.4)
    shadow(c, 11.5, 17.0, 5.4)
    drawAll(false)
  })
}

/** Alert, protective brown Swiss herd guardian dog patrolling in guard stance */
function dog(facingLeft: boolean, step: 0 | 1): ImageData {
  return sprite(26, 24, (c) => {
    if (facingLeft) {
      c.translate(26, 0)
      c.scale(-1, 1)
    }
    const legSpread = step === 0 ? 2.4 : 0.9
    const tailLift = step === 0 ? -1.2 : 0.4
    const mouthOpen = step === 0 ? 1.4 : 0.4
    const drawAll = (outlineOnly: boolean) => {
      // Thick upright bushy tail
      c.beginPath()
      c.moveTo(6.2, 12.6)
      c.quadraticCurveTo(2.4, 7.6 + tailLift, 5.2, 5.4 + tailLift)
      if (outlineOnly) c.stroke()
      else {
        c.strokeStyle = '#3b2416'
        c.lineWidth = 3.2
        c.lineCap = 'round'
        c.stroke()
        c.strokeStyle = '#8d5524'
        c.lineWidth = 2.0
        c.stroke()
      }
      // Strong muscular legs
      c.beginPath()
      c.moveTo(8.2, 15.0)
      c.lineTo(8.2 - legSpread, 21.0)
      c.moveTo(11.0, 15.2)
      c.lineTo(10.6 + legSpread * 0.4, 21.0)
      c.moveTo(14.8, 15.0)
      c.lineTo(15.2 - legSpread * 0.4, 21.0)
      c.moveTo(17.2, 14.8)
      c.lineTo(17.2 + legSpread, 21.0)
      if (outlineOnly) c.stroke()
      else {
        c.strokeStyle = '#3b2416'
        c.lineWidth = 2.4
        c.lineCap = 'round'
        c.stroke()
        c.strokeStyle = '#9c6230'
        c.lineWidth = 1.4
        c.stroke()
      }
      // Broad muscular brown body
      c.beginPath()
      c.moveTo(5.8, 12.2)
      c.quadraticCurveTo(6.0, 9.6, 11.4, 9.6)
      c.quadraticCurveTo(15.6, 8.6, 18.2, 9.8)
      c.lineTo(18.6, 15.4)
      c.quadraticCurveTo(12.2, 16.4, 6.4, 15.0)
      c.closePath()
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#8d5524'
        c.fill()
        c.strokeStyle = '#3b2416'
        c.lineWidth = 1.1
        c.stroke()
        // Thick shaggy warm-tan chest ruff
        c.fillStyle = '#b07239'
        c.beginPath()
        c.ellipse(16.8, 12.6, 2.2, 2.8, 0.25, 0, Math.PI * 2)
        c.fill()
      }
      // Bold red guard collar
      if (!outlineOnly) {
        c.strokeStyle = '#dc2626'
        c.lineWidth = 2.0
        c.beginPath()
        c.moveTo(16.4, 10.6)
        c.lineTo(19.0, 12.4)
        c.stroke()
      }
      // Forward-set alert head & strong muzzle
      c.beginPath()
      c.moveTo(16.6, 10.2)
      c.lineTo(17.8, 6.8)
      c.lineTo(20.6, 6.6)
      c.lineTo(23.6, 8.2)
      c.lineTo(23.2, 9.6)
      c.lineTo(22.8, 9.8 + mouthOpen)
      c.lineTo(19.6, 10.8)
      c.lineTo(17.6, 11.8)
      c.closePath()
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#9c6230'
        c.fill()
        c.strokeStyle = '#3b2416'
        c.lineWidth = 1.0
        c.stroke()
        // Dark brown pointed forward ear
        c.fillStyle = '#4a2c1a'
        c.beginPath()
        c.moveTo(17.6, 7.6)
        c.lineTo(16.2, 4.4)
        c.lineTo(19.0, 6.8)
        c.closePath()
        c.fill()
        // Open barking mouth + sharp white fang
        if (mouthOpen > 0.6) {
          c.fillStyle = '#991b1b'
          c.beginPath()
          c.moveTo(20.4, 9.5)
          c.lineTo(23.2, 9.3)
          c.lineTo(22.6, 9.6 + mouthOpen)
          c.lineTo(20.4, 10.2)
          c.closePath()
          c.fill()
          c.fillStyle = '#ffffff'
          c.beginPath()
          c.moveTo(22.2, 9.4)
          c.lineTo(22.6, 10.3)
          c.lineTo(23.0, 9.4)
          c.closePath()
          c.fill()
        }
        // Dark nose
        c.fillStyle = '#0f172a'
        c.beginPath()
        c.arc(23.3, 8.4, 0.9, 0, Math.PI * 2)
        c.fill()
        // Fierce angled eye + dark brow
        c.fillStyle = '#0f172a'
        c.beginPath()
        c.arc(19.8, 7.9, 0.65, 0, Math.PI * 2)
        c.fill()
        c.strokeStyle = '#0f172a'
        c.lineWidth = 1.1
        c.beginPath()
        c.moveTo(18.6, 6.9)
        c.lineTo(20.7, 7.5)
        c.stroke()
      }
    }
    halo(c, () => drawAll(true), 2.8)
    shadow(c, 13, 21.4, 7.0)
    drawAll(false)
  })
}

export const WILDLIFE_SPRITES: Record<AnimalIcon, () => ImageData> = {
  'wildlife-deer-r0': () => deer(false, 0),
  'wildlife-deer-r1': () => deer(false, 1),
  'wildlife-deer-l0': () => deer(true, 0),
  'wildlife-deer-l1': () => deer(true, 1),
  'wildlife-ibex-r0': () => ibex(false, 0),
  'wildlife-ibex-r1': () => ibex(false, 1),
  'wildlife-ibex-l0': () => ibex(true, 0),
  'wildlife-ibex-l1': () => ibex(true, 1),
  'wildlife-chamois-r0': () => chamois(false, 0),
  'wildlife-chamois-r1': () => chamois(false, 1),
  'wildlife-chamois-l0': () => chamois(true, 0),
  'wildlife-chamois-l1': () => chamois(true, 1),
  'wildlife-marmot-r0': () => marmot(false, 0),
  'wildlife-marmot-r1': () => marmot(false, 1),
  'wildlife-marmot-l0': () => marmot(true, 0),
  'wildlife-marmot-l1': () => marmot(true, 1),
  'wildlife-dog-r0': () => dog(false, 0),
  'wildlife-dog-r1': () => dog(false, 1),
  'wildlife-dog-l0': () => dog(true, 0),
  'wildlife-dog-l1': () => dog(true, 1),
}
