// Native MapLibre 3D WebGL2 custom layer for hanging lift cables (lifts.ts):
// renders each cable segment as a billboarded screen-space quad at its real 3D height (scaled by terrain exaggeration)
// with a white 5px casing (no depth write) and a black 2.5px core, occluded by mountains in front.

import type * as maplibregl from 'maplibre-gl'
import type { LiftCollection } from '../data_providers/swisstopo/api'
import { addLayer } from '../ui/map/layerOrder'
import { alive } from './common'
import { createProgram, mercator, mercatorPerMetre, shiftedMatrix, type GlProgram } from './customGl'

export const LIFTS_3D_LAYER = 'lifts-3d'
const ORIGIN_LON = 8.2
const ORIGIN_LAT = 46.8

const vs = `\
#version 300 es
uniform mat4 u_matrix;
uniform vec2 u_viewport;
uniform float u_halfWidth;

in vec3 a_start;
in vec3 a_end;
in vec2 a_corner; // x: 0=start, 1=end; y: -1..+1 across line

void main(void) {
  vec4 c0 = u_matrix * vec4(a_start, 1.0);
  vec4 c1 = u_matrix * vec4(a_end, 1.0);
  // Clip segments entirely behind the camera
  if (c0.w <= 0.0 && c1.w <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 s0 = c0.xy / max(c0.w, 1e-4);
  vec2 s1 = c1.xy / max(c1.w, 1e-4);
  vec2 dir = (s1 - s0) * u_viewport;
  float len = length(dir);
  vec2 normal = len > 1e-4 ? vec2(-dir.y, dir.x) / len : vec2(0.0, 1.0);
  vec4 base = mix(c0, c1, a_corner.x);
  vec2 offsetNdc = normal * (a_corner.y * u_halfWidth * 2.0 / u_viewport);
  gl_Position = vec4(base.xy + offsetNdc * base.w, base.z, base.w);
}
`

const fs = `\
#version 300 es
precision highp float;
uniform vec4 u_color;
out vec4 fragColor;

void main(void) {
  fragColor = vec4(u_color.rgb * u_color.a, u_color.a);
}
`

type LiftState = {
  gl: WebGL2RenderingContext | null
  program: GlProgram | null
  vao: WebGLVertexArrayObject | null
  startBuf: WebGLBuffer | null
  endBuf: WebGLBuffer | null
  cornerBuf: WebGLBuffer | null
  lifts: LiftCollection | null
  exaggeration: number
  uploaded: LiftCollection | null
  uploadedExag: number
  vertexCount: number
  ox: number
  oy: number
}

const states = new WeakMap<maplibregl.Map, LiftState>()

function upload(state: LiftState, lifts: LiftCollection, exaggeration: number) {
  const gl = state.gl!
  let segs = 0
  for (const f of lifts.features) {
    const len = f.geometry.coordinates.length
    if (len >= 2) segs += len - 1
  }
  state.uploaded = lifts
  state.uploadedExag = exaggeration
  state.vertexCount = segs * 6
  if (!segs) return

  const [ox, oy] = mercator(ORIGIN_LON, ORIGIN_LAT)
  const meter = mercatorPerMetre(ORIGIN_LAT)
  state.ox = ox
  state.oy = oy

  const starts = new Float32Array(segs * 6 * 3)
  const ends = new Float32Array(segs * 6 * 3)
  const corners = new Float32Array(segs * 6 * 2)
  const quad = [0, -1, 1, -1, 1, 1, 0, -1, 1, 1, 0, 1]

  let s = 0
  for (const f of lifts.features) {
    const coords = f.geometry.coordinates
    for (let i = 0; i < coords.length - 1; i++) {
      const [lon0, lat0, z0] = coords[i]
      const [lon1, lat1, z1] = coords[i + 1]
      const [mx0, my0] = mercator(lon0, lat0)
      const [mx1, my1] = mercator(lon1, lat1)
      const x0 = mx0 - ox
      const y0 = my0 - oy
      const zz0 = z0 * exaggeration * meter
      const x1 = mx1 - ox
      const y1 = my1 - oy
      const zz1 = z1 * exaggeration * meter
      for (let v = 0; v < 6; v++) {
        const k3 = (s * 6 + v) * 3
        starts[k3] = x0
        starts[k3 + 1] = y0
        starts[k3 + 2] = zz0
        ends[k3] = x1
        ends[k3 + 1] = y1
        ends[k3 + 2] = zz1
      }
      corners.set(quad, s * 12)
      s++
    }
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, state.startBuf)
  gl.bufferData(gl.ARRAY_BUFFER, starts, gl.STATIC_DRAW)

  gl.bindBuffer(gl.ARRAY_BUFFER, state.endBuf)
  gl.bufferData(gl.ARRAY_BUFFER, ends, gl.STATIC_DRAW)

  gl.bindBuffer(gl.ARRAY_BUFFER, state.cornerBuf)
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW)
}

function ensureLayer(map: maplibregl.Map): LiftState {
  const existing = states.get(map)
  if (existing && map.getLayer(LIFTS_3D_LAYER)) return existing

  const state: LiftState = {
    gl: null,
    program: null,
    vao: null,
    startBuf: null,
    endBuf: null,
    cornerBuf: null,
    lifts: null,
    exaggeration: 1,
    uploaded: null,
    uploadedExag: 0,
    vertexCount: 0,
    ox: 0,
    oy: 0,
  }
  states.set(map, state)

  const bindAttr = (gl: WebGL2RenderingContext, program: WebGLProgram, name: string, buf: WebGLBuffer, size: number) => {
    const loc = gl.getAttribLocation(program, name)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0)
  }

  const layer: maplibregl.CustomLayerInterface = {
    id: LIFTS_3D_LAYER,
    type: 'custom',
    renderingMode: '3d',
    onAdd(_map, gl) {
      if (!(gl instanceof WebGL2RenderingContext)) return
      try {
        const program = createProgram(gl, vs, fs)
        const vao = gl.createVertexArray()!
        const startBuf = gl.createBuffer()!
        const endBuf = gl.createBuffer()!
        const cornerBuf = gl.createBuffer()!

        gl.bindVertexArray(vao)
        bindAttr(gl, program.program, 'a_start', startBuf, 3)
        bindAttr(gl, program.program, 'a_end', endBuf, 3)
        bindAttr(gl, program.program, 'a_corner', cornerBuf, 2)
        gl.bindVertexArray(null)

        state.gl = gl
        state.program = program
        state.vao = vao
        state.startBuf = startBuf
        state.endBuf = endBuf
        state.cornerBuf = cornerBuf
        state.uploaded = null
      } catch (e) {
        console.warn(e)
        state.gl = null
      }
    },
    render(gl, options) {
      if (!state.gl || !state.program || !state.lifts) return
      if (state.uploaded !== state.lifts || state.uploadedExag !== state.exaggeration) {
        upload(state, state.lifts, state.exaggeration)
      }
      if (!state.vertexCount) return

      const mat = shiftedMatrix(options.defaultProjectionData.mainMatrix, state.ox, state.oy)
      gl.useProgram(state.program.program)
      gl.uniformMatrix4fv(state.program.uniform('u_matrix'), false, mat)
      gl.uniform2f(state.program.uniform('u_viewport'), gl.drawingBufferWidth, gl.drawingBufferHeight)

      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      gl.disable(gl.CULL_FACE)

      gl.bindVertexArray(state.vao)

      // White casing: no depth write so the black cable draws cleanly on top
      gl.depthMask(false)
      gl.uniform1f(state.program.uniform('u_halfWidth'), 3.2 * Math.min(window.devicePixelRatio || 1, 2))
      gl.uniform4f(state.program.uniform('u_color'), 1, 1, 1, 220 / 255)
      gl.drawArrays(gl.TRIANGLES, 0, state.vertexCount)

      // Black cable core
      gl.depthMask(true)
      gl.uniform1f(state.program.uniform('u_halfWidth'), 1.6 * Math.min(window.devicePixelRatio || 1, 2))
      gl.uniform4f(state.program.uniform('u_color'), 11 / 255, 11 / 255, 11 / 255, 1)
      gl.drawArrays(gl.TRIANGLES, 0, state.vertexCount)

      gl.bindVertexArray(null)
    },
    onRemove() {
      const gl = state.gl
      if (gl) {
        state.program?.destroy()
        if (state.vao) gl.deleteVertexArray(state.vao)
        if (state.startBuf) gl.deleteBuffer(state.startBuf)
        if (state.endBuf) gl.deleteBuffer(state.endBuf)
        if (state.cornerBuf) gl.deleteBuffer(state.cornerBuf)
      }
      state.gl = null
      state.program = null
      state.vao = null
      state.uploaded = null
    },
  }

  addLayer(map, layer)
  return state
}

/** Shows the 3D hanging lift cables on `map` */
export function setLifts3d(map: maplibregl.Map, lifts: LiftCollection, exaggeration: number): void {
  if (!alive(map)) return
  const state = ensureLayer(map)
  state.lifts = lifts
  state.exaggeration = exaggeration
  map.triggerRepaint()
}

/** Removes the 3D hanging lift cables from `map` */
export function clearLifts3d(map: maplibregl.Map): void {
  if (!alive(map)) return
  states.delete(map)
  if (map.getLayer(LIFTS_3D_LAYER)) map.removeLayer(LIFTS_3D_LAYER)
  map.triggerRepaint()
}
