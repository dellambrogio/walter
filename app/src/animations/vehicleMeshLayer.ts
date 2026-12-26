// Native MapLibre 3D WebGL2 custom layer for animated 3D miniature vehicles, lifts, and preview vehicles.
// Drawn inside MapLibre's WebGL context with depth testing so mountains occlude vehicles, directional + hemisphere
// lighting, float64 origin-shifted Mercator matrices for jitter-free placement up to zoom 20, and reusable GPU buffers
// that grow geometrically as vertex counts change.

import type * as maplibregl from 'maplibre-gl'
import { addLayer } from '../ui/map/layerOrder'
import { alive } from '../layers/common'
import { createProgram, mercator, mercatorPerMetre, shiftedMatrix, toMercatorOffsets, type GlProgram } from '../layers/customGl'
import { EMPTY_SCENE, type VehicleScene } from './vehicleMeshes'

const vs = `\
#version 300 es
uniform mat4 u_matrix;
uniform float u_meter;

in vec3 a_anchor;
in vec3 a_offset;
in vec3 a_normal;
in vec4 a_color;

out vec3 v_normal;
out vec4 v_color;

void main(void) {
  // offset is in local metres (east, north, up); Mercator y points south
  vec3 pos = a_anchor + vec3(a_offset.x * u_meter, -a_offset.y * u_meter, a_offset.z * u_meter);
  gl_Position = u_matrix * vec4(pos, 1.0);
  v_normal = a_normal;
  v_color = a_color;
}
`

const fs = `\
#version 300 es
precision highp float;

in vec3 v_normal;
in vec4 v_color;
out vec4 fragColor;

// Pre-normalized directional vectors (saves 4 normalize() calls per fragment)
const vec3 SUN_DIR = vec3(-0.42117, -0.52145, 0.74206);
const vec3 RIM_DIR = vec3(0.68041, 0.68041, 0.27217);
const vec3 HALF_VEC = vec3(-0.22274, -0.56217, 0.79647);

void main(void) {
  if (v_color.a < 0.01) discard;
  vec3 n = normalize(v_normal);
  float ndotl = max(dot(n, SUN_DIR), 0.0);
  float rim = max(dot(n, RIM_DIR), 0.0) * 0.14;
  float spec = pow(max(dot(n, HALF_VEC), 0.0), 22.0) * 0.16;
  float hemi = n.z * 0.5 + 0.5;
  vec3 ambient = mix(vec3(0.44, 0.48, 0.56), vec3(0.68, 0.74, 0.82), hemi);
  vec3 light = ambient + vec3(0.56, 0.54, 0.48) * ndotl + vec3(0.75, 0.85, 1.0) * rim;
  vec3 rgb = min(v_color.rgb * light + vec3(1.0, 0.98, 0.92) * spec, vec3(1.0));
  fragColor = vec4(rgb * v_color.a, v_color.a);
}
`

type VehicleLayerState = {
  gl: WebGL2RenderingContext | null
  program: GlProgram | null
  vao: WebGLVertexArrayObject | null
  anchorBuf: WebGLBuffer | null
  offsetBuf: WebGLBuffer | null
  normalBuf: WebGLBuffer | null
  colorBuf: WebGLBuffer | null
  capacity: number
  mercScratch: Float32Array
  scene: VehicleScene
  origin: [number, number]
  uploadedVersion: number
  ox: number
  oy: number
  meter: number
  count: number
}

const layerStates = new WeakMap<maplibregl.Map, Map<string, VehicleLayerState>>()

function getStates(map: maplibregl.Map): Map<string, VehicleLayerState> {
  let mapStates = layerStates.get(map)
  if (!mapStates) {
    mapStates = new Map()
    layerStates.set(map, mapStates)
    map.on('remove', () => layerStates.delete(map))
  }
  return mapStates
}

function upload(state: VehicleLayerState) {
  const gl = state.gl!
  const { scene, origin } = state
  const count = scene.vertexCount
  state.uploadedVersion = scene.version
  state.count = count
  if (count === 0) return

  const [ox, oy] = mercator(origin[0], origin[1])
  state.ox = ox
  state.oy = oy
  state.meter = mercatorPerMetre(origin[1])

  const needed = count > state.capacity
  if (needed) {
    state.capacity = Math.max(count, state.capacity * 2, 2048)
    state.mercScratch = new Float32Array(state.capacity * 3)
  }
  const merc = toMercatorOffsets(scene.anchors, origin, count, state.mercScratch)

  gl.bindBuffer(gl.ARRAY_BUFFER, state.anchorBuf)
  if (needed) gl.bufferData(gl.ARRAY_BUFFER, state.capacity * 3 * 4, gl.DYNAMIC_DRAW)
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, merc.subarray(0, count * 3))

  gl.bindBuffer(gl.ARRAY_BUFFER, state.offsetBuf)
  if (needed) gl.bufferData(gl.ARRAY_BUFFER, state.capacity * 3 * 4, gl.DYNAMIC_DRAW)
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, scene.offsets.subarray(0, count * 3))

  gl.bindBuffer(gl.ARRAY_BUFFER, state.normalBuf)
  if (needed) gl.bufferData(gl.ARRAY_BUFFER, state.capacity * 3 * 4, gl.DYNAMIC_DRAW)
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, scene.normals.subarray(0, count * 3))

  gl.bindBuffer(gl.ARRAY_BUFFER, state.colorBuf)
  if (needed) gl.bufferData(gl.ARRAY_BUFFER, state.capacity * 4 * 4, gl.DYNAMIC_DRAW)
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, scene.colors.subarray(0, count * 4))
}

function ensureLayer(map: maplibregl.Map, id: string): VehicleLayerState {
  const states = getStates(map)
  const existing = states.get(id)
  if (existing && map.getLayer(id)) return existing

  const state: VehicleLayerState = {
    gl: null,
    program: null,
    vao: null,
    anchorBuf: null,
    offsetBuf: null,
    normalBuf: null,
    colorBuf: null,
    capacity: 0,
    mercScratch: new Float32Array(0),
    scene: EMPTY_SCENE,
    origin: [0, 0],
    uploadedVersion: -1,
    ox: 0,
    oy: 0,
    meter: 0,
    count: 0,
  }
  states.set(id, state)

  const bindAttr = (gl: WebGL2RenderingContext, program: WebGLProgram, name: string, buf: WebGLBuffer, size: number) => {
    const loc = gl.getAttribLocation(program, name)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0)
  }

  const layer: maplibregl.CustomLayerInterface = {
    id,
    type: 'custom',
    renderingMode: '3d',
    onAdd(_map, gl) {
      if (!(gl instanceof WebGL2RenderingContext)) return
      try {
        const program = createProgram(gl, vs, fs)
        const vao = gl.createVertexArray()!
        const anchorBuf = gl.createBuffer()!
        const offsetBuf = gl.createBuffer()!
        const normalBuf = gl.createBuffer()!
        const colorBuf = gl.createBuffer()!

        gl.bindVertexArray(vao)
        bindAttr(gl, program.program, 'a_anchor', anchorBuf, 3)
        bindAttr(gl, program.program, 'a_offset', offsetBuf, 3)
        bindAttr(gl, program.program, 'a_normal', normalBuf, 3)
        bindAttr(gl, program.program, 'a_color', colorBuf, 4)
        gl.bindVertexArray(null)

        state.gl = gl
        state.program = program
        state.vao = vao
        state.anchorBuf = anchorBuf
        state.offsetBuf = offsetBuf
        state.normalBuf = normalBuf
        state.colorBuf = colorBuf
        state.uploadedVersion = -1
      } catch (e) {
        console.warn(e)
        state.gl = null
      }
    },
    render(gl, options) {
      if (!state.gl || !state.program) return
      if (state.uploadedVersion !== state.scene.version) upload(state)
      if (!state.count) return

      const mat = shiftedMatrix(options.defaultProjectionData.mainMatrix, state.ox, state.oy)
      gl.useProgram(state.program.program)
      gl.uniformMatrix4fv(state.program.uniform('u_matrix'), false, mat)
      gl.uniform1f(state.program.uniform('u_meter'), state.meter)

      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      gl.depthMask(true)
      gl.disable(gl.CULL_FACE)

      gl.bindVertexArray(state.vao)
      gl.drawArrays(gl.TRIANGLES, 0, state.count)
      gl.bindVertexArray(null)
    },
    onRemove() {
      const gl = state.gl
      if (gl) {
        state.program?.destroy()
        if (state.vao) gl.deleteVertexArray(state.vao)
        if (state.anchorBuf) gl.deleteBuffer(state.anchorBuf)
        if (state.offsetBuf) gl.deleteBuffer(state.offsetBuf)
        if (state.normalBuf) gl.deleteBuffer(state.normalBuf)
        if (state.colorBuf) gl.deleteBuffer(state.colorBuf)
      }
      state.gl = null
      state.program = null
      state.vao = null
      state.capacity = 0
      state.uploadedVersion = -1
    },
  }

  addLayer(map, layer)
  return state
}

/** Shows or updates a 3D vehicle mesh scene on `map` */
export function setVehicleScene(
  map: maplibregl.Map,
  id: string,
  scene: VehicleScene,
  origin: readonly [number, number],
): void {
  if (!alive(map)) return
  if (!scene.vertexCount) {
    clearVehicleScene(map, id)
    return
  }
  const state = ensureLayer(map, id)
  state.scene = scene
  state.origin = [origin[0], origin[1]]
  state.uploadedVersion = -1
  map.triggerRepaint()
}

/** Removes a 3D vehicle mesh scene layer from `map` */
export function clearVehicleScene(map: maplibregl.Map, id: string): void {
  if (!alive(map)) return
  getStates(map).delete(id)
  if (map.getLayer(id)) map.removeLayer(id)
  map.triggerRepaint()
}
