// Native MapLibre 3D WebGL2 custom layer for the fog and cloud-deck surfaces (fogSea.ts): one triangle mesh
// with an opacity at each vertex, blended smoothly across each triangle with procedural value noise.
// Positions are converted to float32 Mercator offsets relative to the mesh origin so precision holds at high zoom.

import type * as maplibregl from 'maplibre-gl'
import { addLayer } from '../ui/map/layerOrder'
import { alive } from './common'
import { createProgram, mercator, shiftedMatrix, toMercatorOffsets, type GlProgram } from './customGl'
import type { SeaMesh } from './fogSea'

const vs = `\
#version 300 es
uniform mat4 u_matrix;
in vec3 a_pos;
in vec2 a_lonlat;
in float a_alpha;
out float v_alpha;
out vec2 v_lonlat;

void main(void) {
  gl_Position = u_matrix * vec4(a_pos, 1.0);
  v_alpha = a_alpha;
  v_lonlat = a_lonlat;
}
`

const fs = `\
#version 300 es
precision highp float;

uniform vec4 u_color;
in float v_alpha;
in vec2 v_lonlat;
out vec4 fragColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// value noise, 0–1, smooth between the points of a unit grid
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main(void) {
  // patches of ~25, 9 and 3 km (as the overcast's clouds in 2D), x shrunk to make them round at 47° N
  vec2 p = vec2(v_lonlat.x * 0.68, v_lonlat.y);
  float n = 0.5 * noise(p * 4.0) + 0.3 * noise(p * 11.0 + 5.3) + 0.2 * noise(p * 33.0 + 9.1);
  // the edge, wavy: the grid's 1 km steps hidden in the clouds' own shapes, eased so it has no visible start or end
  float a = u_color.a * smoothstep(0.2, 0.8, v_alpha + 0.7 * (n - 0.5));
  if (a < 0.004) discard;
  fragColor = vec4(u_color.rgb * a * (0.92 + 0.08 * n), a);
}
`

type SurfaceState = {
  gl: WebGL2RenderingContext | null
  program: GlProgram | null
  vao: WebGLVertexArrayObject | null
  posBuf: WebGLBuffer | null
  llBuf: WebGLBuffer | null
  alphaBuf: WebGLBuffer | null
  idxBuf: WebGLBuffer | null
  mesh: SeaMesh | null
  uploaded: SeaMesh | null
  ox: number
  oy: number
  count: number
  color: [number, number, number, number]
}

const layerStates = new WeakMap<maplibregl.Map, Map<string, SurfaceState>>()

function getStates(map: maplibregl.Map): Map<string, SurfaceState> {
  let mapStates = layerStates.get(map)
  if (!mapStates) {
    mapStates = new Map()
    layerStates.set(map, mapStates)
    map.on('remove', () => layerStates.delete(map))
  }
  return mapStates
}

function upload(state: SurfaceState, mesh: SeaMesh) {
  const gl = state.gl!
  const vertices = Math.floor(mesh.positions.length / 3)
  const merc = toMercatorOffsets(mesh.positions, mesh.origin, vertices)
  const lonlat = new Float32Array(vertices * 2)
  for (let i = 0; i < vertices; i++) {
    lonlat[i * 2] = mesh.positions[i * 3]
    lonlat[i * 2 + 1] = mesh.positions[i * 3 + 1]
  }
  const [ox, oy] = mercator(mesh.origin[0], mesh.origin[1])
  state.ox = ox
  state.oy = oy
  state.count = mesh.indices.length
  state.uploaded = mesh

  gl.bindVertexArray(state.vao)

  gl.bindBuffer(gl.ARRAY_BUFFER, state.posBuf)
  gl.bufferData(gl.ARRAY_BUFFER, merc, gl.STATIC_DRAW)

  gl.bindBuffer(gl.ARRAY_BUFFER, state.llBuf)
  gl.bufferData(gl.ARRAY_BUFFER, lonlat, gl.STATIC_DRAW)

  gl.bindBuffer(gl.ARRAY_BUFFER, state.alphaBuf)
  gl.bufferData(gl.ARRAY_BUFFER, mesh.alphas, gl.STATIC_DRAW)

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, state.idxBuf)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW)

  gl.bindVertexArray(null)
}

function ensureLayer(map: maplibregl.Map, id: string): SurfaceState {
  const states = getStates(map)
  const existing = states.get(id)
  if (existing && map.getLayer(id)) return existing

  const state: SurfaceState = {
    gl: null,
    program: null,
    vao: null,
    posBuf: null,
    llBuf: null,
    alphaBuf: null,
    idxBuf: null,
    mesh: null,
    uploaded: null,
    ox: 0,
    oy: 0,
    count: 0,
    color: [1, 1, 1, 1],
  }
  states.set(id, state)

  const layer: maplibregl.CustomLayerInterface = {
    id,
    type: 'custom',
    renderingMode: '3d',
    onAdd(_map, gl) {
      if (!(gl instanceof WebGL2RenderingContext)) return
      try {
        const program = createProgram(gl, vs, fs)
        const vao = gl.createVertexArray()!
        const posBuf = gl.createBuffer()!
        const llBuf = gl.createBuffer()!
        const alphaBuf = gl.createBuffer()!
        const idxBuf = gl.createBuffer()!

        gl.bindVertexArray(vao)
        const posLoc = gl.getAttribLocation(program.program, 'a_pos')
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf)
        gl.enableVertexAttribArray(posLoc)
        gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0)

        const llLoc = gl.getAttribLocation(program.program, 'a_lonlat')
        gl.bindBuffer(gl.ARRAY_BUFFER, llBuf)
        gl.enableVertexAttribArray(llLoc)
        gl.vertexAttribPointer(llLoc, 2, gl.FLOAT, false, 0, 0)

        const alphaLoc = gl.getAttribLocation(program.program, 'a_alpha')
        gl.bindBuffer(gl.ARRAY_BUFFER, alphaBuf)
        gl.enableVertexAttribArray(alphaLoc)
        gl.vertexAttribPointer(alphaLoc, 1, gl.FLOAT, false, 0, 0)

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
        gl.bindVertexArray(null)

        state.gl = gl
        state.program = program
        state.vao = vao
        state.posBuf = posBuf
        state.llBuf = llBuf
        state.alphaBuf = alphaBuf
        state.idxBuf = idxBuf
      } catch (e) {
        console.warn(e)
        state.gl = null
      }
    },
    render(gl, options) {
      if (!state.gl || !state.program || !state.mesh || !state.mesh.indices.length) return
      if (state.uploaded !== state.mesh) upload(state, state.mesh)
      if (!state.count) return

      const mat = shiftedMatrix(options.defaultProjectionData.mainMatrix, state.ox, state.oy)
      gl.useProgram(state.program.program)
      gl.uniformMatrix4fv(state.program.uniform('u_matrix'), false, mat)
      gl.uniform4f(state.program.uniform('u_color'), state.color[0], state.color[1], state.color[2], state.color[3])

      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      gl.depthMask(false)
      gl.disable(gl.CULL_FACE)

      gl.bindVertexArray(state.vao)
      gl.drawElements(gl.TRIANGLES, state.count, gl.UNSIGNED_INT, 0)
      gl.bindVertexArray(null)
    },
    onRemove() {
      const gl = state.gl
      if (gl) {
        state.program?.destroy()
        if (state.vao) gl.deleteVertexArray(state.vao)
        if (state.posBuf) gl.deleteBuffer(state.posBuf)
        if (state.llBuf) gl.deleteBuffer(state.llBuf)
        if (state.alphaBuf) gl.deleteBuffer(state.alphaBuf)
        if (state.idxBuf) gl.deleteBuffer(state.idxBuf)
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

/** Shows or updates a 3D fog/cloud-deck surface layer */
export function setFogSurface(
  map: maplibregl.Map,
  id: string,
  mesh: SeaMesh,
  color: readonly [number, number, number],
  alpha: number,
): void {
  if (!alive(map)) return
  const state = ensureLayer(map, id)
  state.mesh = mesh
  state.color = [color[0] / 255, color[1] / 255, color[2] / 255, alpha]
  map.triggerRepaint()
}

/** Removes a 3D fog/cloud-deck surface layer */
export function clearFogSurface(map: maplibregl.Map, id: string): void {
  if (!alive(map)) return
  getStates(map).delete(id)
  if (map.getLayer(id)) map.removeLayer(id)
  map.triggerRepaint()
}
