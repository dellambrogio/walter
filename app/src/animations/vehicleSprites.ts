// Miniature SimCity-style transit sprites drawn onto offscreen canvases at 4x pixelRatio for MapLibre symbol layers,
// so they stay crisp both at small zoomed-out icon sizes and when scaled up to natural real-world size at high zoom.
// Flat vehicles (trains, trams, buses, funiculars, boats) point north (-Y) so icon-rotate aligns them with their track;
// upright lift cabins hang downward (+Y) from their top pulley (used with icon-anchor: 'top').

import type { VehicleIcon } from './tripVehicles'

export const VEHICLE_PIXEL_RATIO = 4

const RED = '#eb0000'
const DARK = '#1d2a3a'
const POST_YELLOW = '#ffcc00'
const TRAM_BLUE = '#0072ce'
const WATER_BLUE = '#2471b8'

/** Draws in a 2x logical coordinate space onto a 4x backing canvas for crispness when zoomed in */
function sprite(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = w * 2
  canvas.height = h * 2
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  draw(c)
  return c.getImageData(0, 0, canvas.width, canvas.height)
}

function halo(c: CanvasRenderingContext2D, drawShape: () => void, width = 2.2) {
  c.save()
  c.shadowColor = 'rgba(0, 0, 0, 0.3)'
  c.shadowBlur = 2.5
  c.shadowOffsetY = 0.8
  c.strokeStyle = '#ffffff'
  c.lineWidth = width
  c.lineJoin = 'round'
  c.lineCap = 'round'
  drawShape()
  c.stroke()
  c.restore()
}

/** SBB-style train nose/locomotive pointing north (9 x 18 CSS px, body 4.4 x 15 CSS px) */
function trainHead(): ImageData {
  return sprite(18, 36, (c) => {
    const body = () => {
      c.beginPath()
      c.moveTo(9, 2.5)
      c.quadraticCurveTo(13.4, 3, 13.4, 9.5)
      c.lineTo(13.4, 31.5)
      c.quadraticCurveTo(13.4, 33, 12, 33)
      c.lineTo(6, 33)
      c.quadraticCurveTo(4.6, 33, 4.6, 31.5)
      c.lineTo(4.6, 9.5)
      c.quadraticCurveTo(4.6, 3, 9, 2.5)
      c.closePath()
    }
    halo(c, body, 2.2)
    c.save()
    body()
    c.clip()
    c.fillStyle = '#f4f6f8'
    c.fillRect(0, 0, 18, 36)
    c.fillStyle = RED
    c.fillRect(0, 0, 18, 9.5)
    c.fillRect(4.6, 9.5, 1.7, 23.5)
    c.fillRect(11.7, 9.5, 1.7, 23.5)
    // Dark cockpit windshield
    c.fillStyle = DARK
    c.beginPath()
    c.roundRect(5.6, 7.2, 6.8, 4.2, 1.6)
    c.fill()
    // Roof equipment strip + pantograph bar
    c.fillStyle = '#cfd7e0'
    c.fillRect(7.2, 14.5, 3.6, 15)
    c.strokeStyle = DARK
    c.lineWidth = 1
    c.beginPath()
    c.moveTo(6, 22)
    c.lineTo(12, 22)
    c.stroke()
    // Warm front headlights
    c.fillStyle = '#fff3a1'
    c.fillRect(5.6, 3.8, 2, 1.6)
    c.fillRect(10.4, 3.8, 2, 1.6)
    c.restore()
    c.strokeStyle = 'rgba(29, 42, 58, 0.35)'
    c.lineWidth = 0.9
    body()
    c.stroke()
  })
}

/** SBB-style passenger carriage pointing north (9 x 17 CSS px, body 4.4 x 14 CSS px) */
function trainCar(): ImageData {
  return sprite(18, 34, (c) => {
    const body = () => {
      c.beginPath()
      c.roundRect(4.6, 3, 8.8, 28, 2)
    }
    halo(c, body, 2.1)
    c.save()
    body()
    c.clip()
    c.fillStyle = '#f4f6f8'
    c.fillRect(0, 0, 18, 34)
    c.fillStyle = RED
    c.fillRect(4.6, 3, 1.6, 28)
    c.fillRect(11.8, 3, 1.6, 28)
    c.fillStyle = DARK
    c.fillRect(6.2, 5.5, 0.9, 23)
    c.fillRect(10.9, 5.5, 0.9, 23)
    // Iconic SBB yellow first-class stripe
    c.fillStyle = POST_YELLOW
    c.fillRect(5.2, 4.2, 7.6, 1.0)
    c.fillStyle = '#cfd7e0'
    c.fillRect(7.6, 6.5, 2.8, 21)
    c.restore()
    c.strokeStyle = 'rgba(29, 42, 58, 0.35)'
    c.lineWidth = 0.9
    body()
    c.stroke()
  })
}

/** Blue-and-white Swiss city tram front car (9 x 15 CSS px, body 4.5 x 12 CSS px) */
function tramHead(): ImageData {
  return sprite(18, 30, (c) => {
    const body = () => {
      c.beginPath()
      c.roundRect(4.5, 3, 9, 24, [3.8, 3.8, 1.8, 1.8])
    }
    halo(c, body, 2.1)
    c.save()
    body()
    c.clip()
    c.fillStyle = '#f4f8fc'
    c.fillRect(0, 0, 18, 30)
    c.fillStyle = TRAM_BLUE
    c.fillRect(4.5, 3, 9, 6)
    c.fillRect(4.5, 9, 1.8, 18)
    c.fillRect(11.7, 9, 1.8, 18)
    c.fillStyle = DARK
    c.beginPath()
    c.roundRect(5.6, 5.8, 6.8, 3.6, 1.4)
    c.fill()
    // Warm front headlights
    c.fillStyle = '#fff3a1'
    c.fillRect(5.5, 3.6, 1.8, 1.2)
    c.fillRect(10.7, 3.6, 1.8, 1.2)
    c.restore()
    c.strokeStyle = 'rgba(29, 42, 58, 0.35)'
    c.lineWidth = 0.9
    body()
    c.stroke()
  })
}

/** Blue-and-white Swiss city tram trailer car (8 x 14 CSS px, body 4.4 x 11.5 CSS px) */
function tramCar(): ImageData {
  return sprite(16, 28, (c) => {
    const body = () => {
      c.beginPath()
      c.roundRect(3.6, 2.5, 8.8, 23, 1.8)
    }
    halo(c, body, 2)
    c.save()
    body()
    c.clip()
    c.fillStyle = '#f4f8fc'
    c.fillRect(0, 0, 16, 28)
    c.fillStyle = TRAM_BLUE
    c.fillRect(3.6, 2.5, 1.7, 23)
    c.fillRect(10.7, 2.5, 1.7, 23)
    c.fillStyle = '#c8ddf0'
    c.fillRect(6.2, 5.5, 3.6, 17)
    c.restore()
    c.strokeStyle = 'rgba(29, 42, 58, 0.35)'
    c.lineWidth = 0.9
    body()
    c.stroke()
  })
}

/** PostAuto yellow Swiss bus pointing north (9 x 17 CSS px, body 4.5 x 14 CSS px) */
function bus(): ImageData {
  return sprite(18, 34, (c) => {
    const body = () => {
      c.beginPath()
      c.roundRect(4.5, 3, 9, 28, [3.2, 3.2, 2, 2])
    }
    halo(c, body, 2.2)
    c.save()
    body()
    c.clip()
    c.fillStyle = POST_YELLOW
    c.fillRect(0, 0, 18, 34)
    c.fillStyle = '#d81e05'
    c.fillRect(4.5, 10.2, 9, 2.2)
    c.fillStyle = DARK
    c.beginPath()
    c.roundRect(5.5, 4.4, 7, 4.8, 1.4)
    c.fill()
    c.fillRect(5.7, 27.6, 6.6, 2)
    c.fillStyle = '#e6b200'
    c.beginPath()
    c.roundRect(6.3, 15, 5.4, 9.5, 1.2)
    c.fill()
    c.fillStyle = '#fff2a6'
    c.fillRect(7.3, 16.5, 3.4, 6.5)
    // Warm front headlights & red rear lights
    c.fillStyle = '#fff6b0'
    c.fillRect(5.2, 3.2, 1.9, 1.1)
    c.fillRect(10.9, 3.2, 1.9, 1.1)
    c.fillStyle = '#e11d48'
    c.fillRect(5.2, 29.8, 1.9, 1.0)
    c.fillRect(10.9, 29.8, 1.9, 1.0)
    c.restore()
    c.strokeStyle = '#6b4f00'
    c.lineWidth = 1
    body()
    c.stroke()
  })
}

/** Classic red-and-white Swiss aerial tramway cabin hanging from its top pulley (14 x 18 CSS px, cabin 9 CSS px wide) */
function cableCar(): ImageData {
  return sprite(28, 36, (c) => {
    const silhouette = () => {
      c.beginPath()
      c.moveTo(10, 3)
      c.lineTo(18, 3)
      c.moveTo(14, 3)
      c.lineTo(14, 14)
      c.roundRect(5, 14, 18, 18, 3.5)
    }
    halo(c, silhouette, 2.4)
    c.strokeStyle = DARK
    c.lineWidth = 2.2
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(10, 3.5)
    c.lineTo(18, 3.5)
    c.moveTo(14, 3.5)
    c.lineTo(14, 14)
    c.stroke()
    c.save()
    c.beginPath()
    c.roundRect(5, 14, 18, 18, 3.5)
    c.clip()
    c.fillStyle = '#ffffff'
    c.fillRect(5, 14, 18, 18)
    c.fillStyle = '#d81e05'
    c.fillRect(5, 24.5, 18, 7.5)
    c.fillStyle = DARK
    c.fillRect(7, 16.5, 4, 6.5)
    c.fillRect(12, 16.5, 4, 6.5)
    c.fillRect(17, 16.5, 4, 6.5)
    // Subtle glass reflection glint
    c.fillStyle = 'rgba(255, 255, 255, 0.35)'
    c.fillRect(7.5, 17, 1.2, 5.2)
    c.fillRect(12.5, 17, 1.2, 5.2)
    c.fillRect(17.5, 17, 1.2, 5.2)
    c.restore()
    c.strokeStyle = DARK
    c.lineWidth = 1.2
    c.beginPath()
    c.roundRect(5, 14, 18, 18, 3.5)
    c.stroke()
  })
}

/** Compact egg-shaped circulating gondola cabin hanging from its top clamp (11 x 15 CSS px, cabin 6.5 CSS px wide) */
function gondola(): ImageData {
  return sprite(22, 30, (c) => {
    const silhouette = () => {
      c.beginPath()
      c.moveTo(11, 3)
      c.lineTo(11, 11)
      c.roundRect(4.5, 11, 13, 15, 6)
    }
    halo(c, silhouette, 2.2)
    c.strokeStyle = DARK
    c.lineWidth = 2
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(11, 3)
    c.lineTo(11, 11)
    c.stroke()
    c.save()
    c.beginPath()
    c.roundRect(4.5, 11, 13, 15, 6)
    c.clip()
    c.fillStyle = DARK
    c.fillRect(4.5, 11, 13, 15)
    c.fillStyle = RED
    c.fillRect(4.5, 19.5, 13, 7)
    c.fillStyle = 'rgba(255, 255, 255, 0.52)'
    c.fillRect(6.5, 13, 2.2, 4.8)
    c.restore()
    c.strokeStyle = DARK
    c.lineWidth = 1.1
    c.beginPath()
    c.roundRect(4.5, 11, 13, 15, 6)
    c.stroke()
  })
}

/** Compact hanging chairlift seat (9 x 13 CSS px, seat 5 CSS px wide) */
function chairlift(): ImageData {
  return sprite(18, 26, (c) => {
    const silhouette = () => {
      c.beginPath()
      c.moveTo(9, 3)
      c.lineTo(9, 13)
      c.roundRect(4, 13, 10, 9, 2.5)
    }
    halo(c, silhouette, 2.2)
    c.strokeStyle = DARK
    c.lineWidth = 1.9
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(9, 3)
    c.lineTo(9, 13)
    c.stroke()
    c.fillStyle = DARK
    c.beginPath()
    c.roundRect(4, 13, 10, 9, 2.5)
    c.fill()
    // Tiny seated skier helmet dot
    c.fillStyle = RED
    c.beginPath()
    c.arc(9, 15.2, 1.7, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#e85d04'
    c.fillRect(5.2, 17.5, 7.6, 3)
  })
}

/** Steep alpine funicular carriage pointing along the track (9 x 16 CSS px, body 4.8 x 13 CSS px) */
function funicular(): ImageData {
  return sprite(18, 32, (c) => {
    const body = () => {
      c.beginPath()
      c.roundRect(4.2, 3, 9.6, 26, 3)
    }
    halo(c, body, 2.2)
    c.save()
    body()
    c.clip()
    c.fillStyle = '#c8102e'
    c.fillRect(0, 0, 18, 32)
    c.fillStyle = '#ffffff'
    c.fillRect(5.4, 5.5, 7.2, 21)
    c.fillStyle = DARK
    c.fillRect(6, 6.2, 6, 5)
    c.fillRect(6, 13.4, 6, 5)
    c.fillRect(6, 20.6, 6, 5)
    // Warm end lamps
    c.fillStyle = '#fff3a1'
    c.fillRect(6.2, 3.6, 1.6, 1.1)
    c.fillRect(10.2, 3.6, 1.6, 1.1)
    c.restore()
    c.strokeStyle = DARK
    c.lineWidth = 1
    body()
    c.stroke()
  })
}

/** Swiss lake boat / steamer pointing north with a gentle stern wake (11 x 19 CSS px, hull 13 CSS px long) */
function boat(): ImageData {
  return sprite(22, 38, (c) => {
    // Soft outer V-wake + crisp inner wake
    c.strokeStyle = 'rgba(255, 255, 255, 0.34)'
    c.lineWidth = 2.6
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(7.5, 27.5)
    c.lineTo(2, 36.5)
    c.moveTo(14.5, 27.5)
    c.lineTo(20, 36.5)
    c.stroke()
    c.strokeStyle = 'rgba(255, 255, 255, 0.78)'
    c.lineWidth = 1.6
    c.beginPath()
    c.moveTo(8, 28)
    c.lineTo(4, 36)
    c.moveTo(14, 28)
    c.lineTo(18, 36)
    c.stroke()

    const hull = () => {
      c.beginPath()
      c.moveTo(11, 3)
      c.quadraticCurveTo(16, 10.5, 15.5, 24.5)
      c.quadraticCurveTo(15.5, 28.5, 13.2, 29)
      c.lineTo(8.8, 29)
      c.quadraticCurveTo(6.5, 28.5, 6.5, 24.5)
      c.quadraticCurveTo(6, 10.5, 11, 3)
      c.closePath()
    }
    halo(c, hull, 2.2)
    c.fillStyle = '#ffffff'
    hull()
    c.fill()
    c.strokeStyle = '#1c4e80'
    c.lineWidth = 1.2
    hull()
    c.stroke()
    c.fillStyle = WATER_BLUE
    c.beginPath()
    c.roundRect(8.2, 11.5, 5.6, 13, 1.8)
    c.fill()
    c.fillStyle = '#d9edff'
    c.fillRect(9.3, 13, 3.4, 3.6)
    c.fillStyle = RED
    c.fillRect(9.5, 26, 3, 2)
  })
}

/** Alpine hiker with red backpack and trekking pole (12 x 16 CSS px, boots at bottom for icon-anchor: 'bottom') */
function hiker(facingLeft: boolean, step: 0 | 1): ImageData {
  return sprite(24, 32, (c) => {
    if (facingLeft) {
      c.translate(24, 0)
      c.scale(-1, 1)
    }
    const spread = step === 0 ? 4.2 : 1.5
    const poleTipX = step === 0 ? 19.5 : 16.5
    const drawAll = (outlineOnly: boolean) => {
      // Trekking pole
      c.beginPath()
      c.moveTo(14.5, 16)
      c.lineTo(poleTipX, 29.5)
      if (outlineOnly) {
        c.stroke()
      } else {
        c.strokeStyle = '#5c6b7a'
        c.lineWidth = 1.6
        c.lineCap = 'round'
        c.stroke()
      }
      // Legs
      c.beginPath()
      c.moveTo(12, 20.5)
      c.lineTo(12 - spread, 29.2)
      c.moveTo(12.5, 20.5)
      c.lineTo(12.5 + spread, 29.2)
      if (outlineOnly) {
        c.stroke()
      } else {
        c.strokeStyle = DARK
        c.lineWidth = 2.8
        c.lineCap = 'round'
        c.stroke()
      }
      // Red backpack
      c.beginPath()
      c.roundRect(5.2, 10.5, 5.2, 9.2, 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#d81e05'
        c.fill()
      }
      // Jacket torso
      c.beginPath()
      c.roundRect(9.5, 10.8, 5.6, 10, 2.2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#1b7f5c'
        c.fill()
      }
      // Head + cap
      c.beginPath()
      c.arc(12.5, 6.8, 3.2, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#f2c49b'
        c.fill()
        c.fillStyle = '#e87d1e'
        c.beginPath()
        c.arc(12.5, 6.2, 3.2, Math.PI, 0)
        c.lineTo(16.8, 6.5)
        c.closePath()
        c.fill()
      }
    }
    halo(c, () => drawAll(true), 2.8)
    // Soft ground contact shadow beneath boots
    c.fillStyle = 'rgba(15, 23, 42, 0.22)'
    c.beginPath()
    c.ellipse(12, 29.6, 6.2, 1.9, 0, 0, Math.PI * 2)
    c.fill()
    drawAll(false)
  })
}

/** Cross-country skier in diagonal stride (16 x 16 CSS px, skis at bottom for icon-anchor: 'bottom') */
function skier(facingLeft: boolean, step: 0 | 1): ImageData {
  return sprite(32, 32, (c) => {
    if (facingLeft) {
      c.translate(32, 0)
      c.scale(-1, 1)
    }
    const stride = step === 0 ? 4.8 : 1.8
    const drawAll = (outlineOnly: boolean) => {
      // Cross-country skis with curved front tips
      c.beginPath()
      c.moveTo(4, 29.2)
      c.lineTo(25.5, 29.2)
      c.quadraticCurveTo(28.5, 29, 29.2, 26.8)
      if (outlineOnly) {
        c.stroke()
      } else {
        c.strokeStyle = '#0c4a6e'
        c.lineWidth = 2.4
        c.lineCap = 'round'
        c.stroke()
        c.strokeStyle = '#38bdf8'
        c.lineWidth = 1.2
        c.stroke()
      }
      // Ski poles (diagonal push)
      c.beginPath()
      c.moveTo(18.5, 14.5)
      c.lineTo(step === 0 ? 25.5 : 10, 28.5)
      c.moveTo(14.5, 15)
      c.lineTo(step === 0 ? 7.5 : 22, 28.5)
      if (outlineOnly) {
        c.stroke()
      } else {
        c.strokeStyle = '#475569'
        c.lineWidth = 1.5
        c.lineCap = 'round'
        c.stroke()
      }
      // Striding legs
      c.beginPath()
      c.moveTo(15.5, 20.5)
      c.lineTo(15.5 - stride, 28.5)
      c.moveTo(16.5, 20.5)
      c.lineTo(16.5 + stride, 28.5)
      if (outlineOnly) {
        c.stroke()
      } else {
        c.strokeStyle = DARK
        c.lineWidth = 2.7
        c.lineCap = 'round'
        c.stroke()
      }
      // Forward-leaning blue/red Nordic jacket
      c.beginPath()
      c.moveTo(13, 19.8)
      c.lineTo(16.5, 11.2)
      c.lineTo(21.2, 13.2)
      c.lineTo(17.5, 21.2)
      c.closePath()
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#1565c0'
        c.fill()
        c.fillStyle = RED
        c.fillRect(15.5, 13.2, 4.2, 2.2)
      }
      // Head + red/white beanie
      c.beginPath()
      c.arc(20, 8.2, 3, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#f2c49b'
        c.fill()
        c.fillStyle = RED
        c.beginPath()
        c.arc(20, 7.6, 3.1, Math.PI * 0.95, Math.PI * 2.05)
        c.fill()
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.arc(17.6, 5.4, 1.3, 0, Math.PI * 2)
        c.fill()
      }
    }
    halo(c, () => drawAll(true), 2.8)
    // Soft ground contact shadow beneath skis
    c.fillStyle = 'rgba(15, 23, 42, 0.22)'
    c.beginPath()
    c.ellipse(16, 29.8, 10.5, 1.8, 0, 0, Math.PI * 2)
    c.fill()
    drawAll(false)
  })
}

type Rider = { jersey: string; helmet: string; frame: string; tyre: number; backpack: boolean }
const CYCLIST: Rider = { jersey: '#0a78e6', helmet: '#ffffff', frame: RED, tyre: 2.4, backpack: false }
const BIKER: Rider = { jersey: '#cc6600', helmet: '#facc15', frame: '#15803d', tyre: 4, backpack: true } // fat tyres

/** Cyclist or mountain biker from above, pedalling, the front wheel at the top (12 x 19 CSS px, the bike 17 long) */
function bike(rider: Rider, step: 0 | 1): ImageData {
  return sprite(24, 38, (c) => {
    const drawAll = (outlineOnly: boolean) => {
      const line = (points: [number, number][], color: string, width: number) => {
        c.beginPath()
        points.forEach(([x, y]) => c.lineTo(x, y))
        if (!outlineOnly) {
          c.strokeStyle = color
          c.lineWidth = width
          c.lineCap = 'round'
          c.lineJoin = 'round'
        }
        c.stroke()
      }
      const oval = (x: number, y: number, rx: number, ry: number, color: string) => {
        c.beginPath()
        c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
        if (outlineOnly) return c.stroke()
        c.fillStyle = color
        c.fill()
      }
      line([[12, 4], [12, 11]], DARK, rider.tyre)
      line([[12, 27], [12, 34]], DARK, rider.tyre)
      line([[12, 9], [12, 29]], rider.frame, 2.4)
      line([[5.4, 11.4], [8, 10.2], [16, 10.2], [18.6, 11.4]], DARK, 1.8) // the handlebar
      const push = step === 0 ? 2.6 : -2.6 // one knee ahead, then the other
      oval(8.2, 24 - push, 1.9, 3.4, '#334155')
      oval(15.8, 24 + push, 1.9, 3.4, '#334155')
      line([[7.6, 18.6], [5.8, 12]], rider.jersey, 2.6)
      line([[16.4, 18.6], [18.2, 12]], rider.jersey, 2.6)
      oval(12, 21.6, 5.4, 6.4, rider.jersey)
      if (rider.backpack) oval(12, 23.4, 3.4, 4.4, '#4b5563')
      else if (!outlineOnly) line([[12, 21], [12, 26]], '#ffffff', 1.6)
      oval(12, 15.6, 3.7, 4.5, rider.helmet)
      if (outlineOnly) return
      c.strokeStyle = DARK
      c.lineWidth = 0.8
      c.stroke()
      line([[12, 13.4], [12, 17.6]], '#94a3b8', 1)
    }
    halo(c, () => drawAll(true), 3)
    drawAll(false)
  })
}

/** Inline skater pushing off one leg, then the other (16 x 16 CSS px, wheels at bottom for icon-anchor: 'bottom') */
function skater(facingLeft: boolean, step: 0 | 1): ImageData {
  return sprite(32, 32, (c) => {
    if (facingLeft) {
      c.translate(32, 0)
      c.scale(-1, 1)
    }
    const hip: [number, number] = [13.6, 17.4]
    // the leg pushing off stretched behind, or both under the body, gliding
    const [push, glide]: [[number, number], [number, number]] = step === 0 ? [[5.6, 25.6], [18, 27]] : [[11.4, 27], [18.4, 27]]
    const swing = step === 0 ? 1 : -1
    const drawAll = (outlineOnly: boolean) => {
      const line = (points: [number, number][], color: string, width: number) => {
        c.beginPath()
        points.forEach(([x, y]) => c.lineTo(x, y))
        if (!outlineOnly) {
          c.strokeStyle = color
          c.lineWidth = width
          c.lineCap = 'round'
          c.lineJoin = 'round'
        }
        c.stroke()
      }
      const skate = ([x, y]: [number, number]) => {
        line([[x - 1.6, y], [x + 2.4, y]], '#e5e7eb', 2.6)
        for (const dx of [-2, 0.4, 2.8]) {
          c.beginPath()
          c.arc(x + dx, y + 2.3, 1.1, 0, Math.PI * 2)
          if (outlineOnly) c.stroke()
          else {
            c.fillStyle = DARK
            c.fill()
          }
        }
      }
      line([[18.4, 11.6], [18.4 - 6 * swing, 15.4]], '#6b21a8', 2.2) // the far arm
      line([hip, [step === 0 ? 10.4 : 15.6, 21.6], push], '#475569', 2.8)
      skate(push)
      line([hip, [19.4, 21.4], glide], DARK, 2.8)
      skate(glide)
      line([hip, [18.2, 11]], '#8a1fe0', 5.4)
      line([[18.2, 11.6], [18.2 + 5.4 * swing, 15.2]], '#a855f7', 2.2)
      c.beginPath()
      c.arc(20.6, 7, 3, 0, Math.PI * 2)
      if (outlineOnly) c.stroke()
      else {
        c.fillStyle = '#f2c49b'
        c.fill()
        c.fillStyle = POST_YELLOW
        c.strokeStyle = DARK
        c.lineWidth = 0.6
        c.beginPath()
        c.arc(20.4, 6.4, 3.4, Math.PI, 0.1)
        c.closePath()
        c.fill()
        c.stroke()
      }
    }
    halo(c, () => drawAll(true), 3)
    c.fillStyle = 'rgba(15, 23, 42, 0.22)'
    c.beginPath()
    c.ellipse(14, 30.4, 9, 1.4, 0, 0, Math.PI * 2)
    c.fill()
    drawAll(false)
  })
}

/** Each vehicle's sprite by its MapLibre image id, drawn when first needed (layers/lazyImages.ts) */
export const VEHICLE_SPRITES: Record<VehicleIcon, () => ImageData> = {
  'vehicle-train-head': () => trainHead(),
  'vehicle-train-car': () => trainCar(),
  'vehicle-tram-head': () => tramHead(),
  'vehicle-tram-car': () => tramCar(),
  'vehicle-bus': () => bus(),
  'vehicle-cable-car': () => cableCar(),
  'vehicle-gondola': () => gondola(),
  'vehicle-chairlift': () => chairlift(),
  'vehicle-funicular': () => funicular(),
  'vehicle-boat': () => boat(),
  'vehicle-hiker-r0': () => hiker(false, 0),
  'vehicle-hiker-r1': () => hiker(false, 1),
  'vehicle-hiker-l0': () => hiker(true, 0),
  'vehicle-hiker-l1': () => hiker(true, 1),
  'vehicle-skier-r0': () => skier(false, 0),
  'vehicle-skier-r1': () => skier(false, 1),
  'vehicle-skier-l0': () => skier(true, 0),
  'vehicle-skier-l1': () => skier(true, 1),
  'vehicle-cyclist-0': () => bike(CYCLIST, 0),
  'vehicle-cyclist-1': () => bike(CYCLIST, 1),
  'vehicle-biker-0': () => bike(BIKER, 0),
  'vehicle-biker-1': () => bike(BIKER, 1),
  'vehicle-skater-r0': () => skater(false, 0),
  'vehicle-skater-r1': () => skater(false, 1),
  'vehicle-skater-l0': () => skater(true, 0),
  'vehicle-skater-l1': () => skater(true, 1),
}
