// Native MapLibre WebGL2 custom layer over the map for what moves by itself (wildlife, guardian dogs, hikers,
// soaring birds). Replacing the separate full-screen 2D <canvas> avoids CPU-bound full-viewport DOM repaints
// while the camera moves; sprites are uploaded once as WebGL textures and drawn inside MapLibre's own frame.
// What a mountain hides stays hidden (mapView.ts).

import type * as maplibregl from 'maplibre-gl'
import { alive } from '../layers/common'
import { createProgram, type GlProgram } from '../layers/customGl'
import { addLayer } from '../ui/map/layerOrder'
import { cameraOf, mapView, type MapView } from './mapView'

/** How often the ground under a thing, and whether a mountain hides it, is looked up again */
const LOOK_MS = 1000
/** Minimum gap between animator-driven redraws so overlapping loops coalesce (~22 fps) */
const MIN_DRAW_MS = 45
const LAYER_ID = 'map-sprites'

export type Spot = { ground: number; hidden: boolean }
export type Color = readonly [r: number, g: number, b: number, a: number]

export type Painter = (paint: {
  view: MapView
  width: number
  height: number
  /** Draws a pre-rendered sprite canvas at screen CSS pixel rect (x, y, w, h) with optional alpha */
  sprite: (image: HTMLCanvasElement, x: number, y: number, w: number, h: number, alpha?: number) => void
  /** Draws a filled flat-colour triangle in screen CSS pixels */
  tri: (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color: Color) => void
  /** Draws a thick line segment in screen CSS pixels (optional rounded-ish quad expansion) */
  seg: (x1: number, y1: number, x2: number, y2: number, width: number, color: Color) => void
  /** The ground's height at a thing and whether it's hidden `hover` metres over it, looked up a few times a second.
   *  `ground`: how high its ground is, when that isn't just the terrain there */
  spot: (thing: object, lon: number, lat: number, hover: number, ground?: () => number) => Spot
}) => boolean // whether it drew anything

export type MapCanvas = {
  /** Adds what draws; the first added is under the next */
  add: (painter: Painter) => void
  /** Schedules a map repaint after a step of any painter. The map moving draws by itself */
  draw: () => void
}

const spriteVs = `\
#version 300 es
uniform vec2 u_viewport;
in vec2 a_pos;
in vec2 a_uv;
out vec2 v_uv;
void main(void) {
  vec2 ndc = vec2(a_pos.x / u_viewport.x * 2.0 - 1.0, 1.0 - a_pos.y / u_viewport.y * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  v_uv = a_uv;
}
`

const spriteFs = `\
#version 300 es
precision mediump float;
uniform sampler2D u_tex;
uniform float u_alpha;
in vec2 v_uv;
out vec4 fragColor;
void main(void) {
  fragColor = texture(u_tex, v_uv) * u_alpha;
}
`

const shapeVs = `\
#version 300 es
uniform vec2 u_viewport;
in vec2 a_pos;
in vec4 a_color;
out vec4 v_color;
void main(void) {
  vec2 ndc = vec2(a_pos.x / u_viewport.x * 2.0 - 1.0, 1.0 - a_pos.y / u_viewport.y * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  v_color = a_color;
}
`

const shapeFs = `\
#version 300 es
precision mediump float;
in vec4 v_color;
out vec4 fragColor;
void main(void) {
  fragColor = vec4(v_color.rgb * v_color.a, v_color.a);
}
`

type SpriteCmd = { image: HTMLCanvasElement; x: number; y: number; w: number; h: number; alpha: number }

const canvases = new WeakMap<maplibregl.Map, MapCanvas>()

export function mapCanvas(map: maplibregl.Map): MapCanvas {
  const made = canvases.get(map)
  if (made) return made

  const painters: Painter[] = []
  let spots = new WeakMap<object, Spot & { at: number }>()
  let lastPaint = 0
  let drawTimer = 0
  let drawRaf = 0

  let glState: {
    gl: WebGL2RenderingContext
    spriteProg: GlProgram
    spriteVao: WebGLVertexArrayObject
    spriteBuf: WebGLBuffer
    shapeProg: GlProgram
    shapeVao: WebGLVertexArrayObject
    shapeBuf: WebGLBuffer
    textures: WeakMap<HTMLCanvasElement, WebGLTexture>
    shapeVerts: Float32Array
    spriteVerts: Float32Array
  } | null = null

  const getTexture = (image: HTMLCanvasElement): WebGLTexture | null => {
    if (!glState) return null
    const existing = glState.textures.get(image)
    if (existing) return existing
    const { gl } = glState
    const tex = gl.createTexture()
    if (!tex) return null
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    glState.textures.set(image, tex)
    return tex
  }

  const shapeList: number[] = []
  const spriteList: SpriteCmd[] = []

  const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: Color) => {
    shapeList.push(ax, ay, c[0], c[1], c[2], c[3], bx, by, c[0], c[1], c[2], c[3], cx, cy, c[0], c[1], c[2], c[3])
  }

  const seg = (x1: number, y1: number, x2: number, y2: number, width: number, c: Color) => {
    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.hypot(dx, dy)
    if (len < 1e-3) return
    const nx = (-dy / len) * (width * 0.5)
    const ny = (dx / len) * (width * 0.5)
    tri(x1 + nx, y1 + ny, x2 + nx, y2 + ny, x2 - nx, y2 - ny, c)
    tri(x1 + nx, y1 + ny, x2 - nx, y2 - ny, x1 - nx, y1 - ny, c)
  }

  const sprite = (image: HTMLCanvasElement, x: number, y: number, w: number, h: number, alpha = 1) => {
    if (alpha <= 0.004 || w <= 0 || h <= 0) return
    spriteList.push({ image, x, y, w, h, alpha })
  }

  const layer: maplibregl.CustomLayerInterface = {
    id: LAYER_ID,
    type: 'custom',
    renderingMode: '2d',
    onAdd(_map, gl) {
      if (!(gl instanceof WebGL2RenderingContext)) return
      try {
        const spriteProg = createProgram(gl, spriteVs, spriteFs)
        const spriteVao = gl.createVertexArray()!
        const spriteBuf = gl.createBuffer()!
        gl.bindVertexArray(spriteVao)
        gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf)
        gl.bufferData(gl.ARRAY_BUFFER, 24 * 4, gl.DYNAMIC_DRAW)
        const sPos = gl.getAttribLocation(spriteProg.program, 'a_pos')
        const sUv = gl.getAttribLocation(spriteProg.program, 'a_uv')
        gl.enableVertexAttribArray(sPos)
        gl.vertexAttribPointer(sPos, 2, gl.FLOAT, false, 16, 0)
        gl.enableVertexAttribArray(sUv)
        gl.vertexAttribPointer(sUv, 2, gl.FLOAT, false, 16, 8)
        gl.bindVertexArray(null)

        const shapeProg = createProgram(gl, shapeVs, shapeFs)
        const shapeVao = gl.createVertexArray()!
        const shapeBuf = gl.createBuffer()!
        gl.bindVertexArray(shapeVao)
        gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuf)
        const cPos = gl.getAttribLocation(shapeProg.program, 'a_pos')
        const cCol = gl.getAttribLocation(shapeProg.program, 'a_color')
        gl.enableVertexAttribArray(cPos)
        gl.vertexAttribPointer(cPos, 2, gl.FLOAT, false, 24, 0)
        gl.enableVertexAttribArray(cCol)
        gl.vertexAttribPointer(cCol, 4, gl.FLOAT, false, 24, 8)
        gl.bindVertexArray(null)

        glState = {
          gl,
          spriteProg,
          spriteVao,
          spriteBuf,
          shapeProg,
          shapeVao,
          shapeBuf,
          textures: new WeakMap(),
          shapeVerts: new Float32Array(0),
          spriteVerts: new Float32Array(24),
        }
      } catch (e) {
        console.warn(e)
        glState = null
      }
    },
    render(gl) {
      if (!glState || !alive(map) || !painters.length) return
      const box = map.getCanvas()
      const width = box.clientWidth
      const height = box.clientHeight
      if (!width || !height) return

      lastPaint = performance.now()
      const view = mapView(cameraOf(map, width, height))
      const now = lastPaint
      const terrain = !!map.getTerrain()
      const groundAt = (lon: number, lat: number) => map.queryTerrainElevation([lon, lat])
      const spot = (thing: object, lon: number, lat: number, hover: number, ground?: () => number): Spot => {
        if (!terrain) return { ground: 0, hidden: false }
        const known = spots.get(thing)
        if (known && now - known.at < LOOK_MS) return known
        const h = ground ? ground() : (groundAt(lon, lat) ?? 0)
        const found = { ground: h, hidden: view.hidden(lon, lat, h + hover, groundAt), at: now }
        spots.set(thing, found)
        return found
      }

      shapeList.length = 0
      spriteList.length = 0
      for (const painter of painters) {
        painter({ view, width, height, sprite, tri, seg, spot })
      }
      if (!shapeList.length && !spriteList.length) return

      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.CULL_FACE)

      if (shapeList.length) {
        if (glState.shapeVerts.length < shapeList.length) {
          glState.shapeVerts = new Float32Array(Math.max(shapeList.length, glState.shapeVerts.length * 2, 1024))
        }
        glState.shapeVerts.set(shapeList)
        gl.useProgram(glState.shapeProg.program)
        gl.uniform2f(glState.shapeProg.uniform('u_viewport'), width, height)
        gl.bindVertexArray(glState.shapeVao)
        gl.bindBuffer(gl.ARRAY_BUFFER, glState.shapeBuf)
        gl.bufferData(gl.ARRAY_BUFFER, glState.shapeVerts.subarray(0, shapeList.length), gl.DYNAMIC_DRAW)
        gl.drawArrays(gl.TRIANGLES, 0, shapeList.length / 6)
        gl.bindVertexArray(null)
      }

      if (spriteList.length) {
        gl.useProgram(glState.spriteProg.program)
        gl.uniform2f(glState.spriteProg.uniform('u_viewport'), width, height)
        gl.uniform1i(glState.spriteProg.uniform('u_tex'), 0)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindVertexArray(glState.spriteVao)
        gl.bindBuffer(gl.ARRAY_BUFFER, glState.spriteBuf)
        const v = glState.spriteVerts
        for (const cmd of spriteList) {
          const tex = getTexture(cmd.image)
          if (!tex) continue
          const x0 = cmd.x
          const y0 = cmd.y
          const x1 = cmd.x + cmd.w
          const y1 = cmd.y + cmd.h
          v[0] = x0; v[1] = y0; v[2] = 0; v[3] = 0
          v[4] = x1; v[5] = y0; v[6] = 1; v[7] = 0
          v[8] = x1; v[9] = y1; v[10] = 1; v[11] = 1
          v[12] = x0; v[13] = y0; v[14] = 0; v[15] = 0
          v[16] = x1; v[17] = y1; v[18] = 1; v[19] = 1
          v[20] = x0; v[21] = y1; v[22] = 0; v[23] = 1
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, v)
          gl.bindTexture(gl.TEXTURE_2D, tex)
          gl.uniform1f(glState.spriteProg.uniform('u_alpha'), cmd.alpha)
          gl.drawArrays(gl.TRIANGLES, 0, 6)
        }
        gl.bindVertexArray(null)
      }
    },
    onRemove() {
      if (glState) {
        const { gl } = glState
        glState.spriteProg.destroy()
        glState.shapeProg.destroy()
        gl.deleteVertexArray(glState.spriteVao)
        gl.deleteVertexArray(glState.shapeVao)
        gl.deleteBuffer(glState.spriteBuf)
        gl.deleteBuffer(glState.shapeBuf)
      }
      glState = null
    },
  }

  const repaint = () => {
    if (!alive(map)) return
    lastPaint = performance.now()
    map.triggerRepaint()
  }

  const draw = () => {
    if (!alive(map) || drawRaf || drawTimer) return
    if (!map.getLayer(LAYER_ID)) addLayer(map, layer)
    const wait = MIN_DRAW_MS - (performance.now() - lastPaint)
    if (wait > 0) {
      drawTimer = window.setTimeout(() => {
        drawTimer = 0
        if (!alive(map) || drawRaf) return
        drawRaf = requestAnimationFrame(() => {
          drawRaf = 0
          repaint()
        })
      }, wait)
      return
    }
    drawRaf = requestAnimationFrame(() => {
      drawRaf = 0
      repaint()
    })
  }

  map.on('terrain', () => {
    spots = new WeakMap()
    if (map.getLayer(LAYER_ID)) map.triggerRepaint()
  })
  map.on('remove', () => {
    if (drawTimer) clearTimeout(drawTimer)
    if (drawRaf) cancelAnimationFrame(drawRaf)
    canvases.delete(map)
  })

  const own: MapCanvas = {
    add: (painter) => {
      painters.push(painter)
      if (!map.getLayer(LAYER_ID) && alive(map)) addLayer(map, layer)
    },
    draw,
  }
  canvases.set(map, own)
  return own
}
