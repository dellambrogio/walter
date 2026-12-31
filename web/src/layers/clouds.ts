// Clouds: MeteoSwiss's ICON-CH1 and ICON-CH2 forecast of rain, snowfall, cloud cover and thunderstorms
// (data_providers/meteoswiss/clouds.ts) for the hiking day's hour, drawn on the map by a WebGL layer of our own
// (a MapLibre custom layer, no deck.gl). They stand still. Each ~2 km cell of the forecast draws its own weather:
// - clouds: soft shapes over the cells with cloud cover, fainter as you zoom in so the map stays readable;
// - rain and snow clouds: where it rains or snows, darker clouds in the same shapes, bigger and darker the harder it
//   falls (light rain a few small pale ones, heavy rain a wide dark mass), at any zoom;
// - thunderstorms: the cloud darker.
// The clouds come in three layers, as the forecast has them: low (with the rain clouds and storms), mid (lighter,
// bigger) and high (thin pale streaks, cirrus). Their shapes are ours; how much of each cell they cover, the model's.
// 2D (a flat or nearly flat map): the clouds lie on the ground. 3D (terrain, tilted past PITCH_3D): the
// low clouds float at the forecast's cloud base above the ground (LOW_BASE_M where it has none), the mid ones at MID_M,
// the high ones at HIGH_M. Each cloud layer is then a few thin slices through its depth (CLOUD_SLICES), not one flat
// sheet, faded where seen edge-on, so the three layers blend instead of standing out as planes. In 2D and 3D they end in
// an uneven line of their own before the grid's edges.

import { CLOUD_GREY, fogTone, type FogTone } from './fogTones'
import type * as maplibregl from 'maplibre-gl'
import type { CloudsGrid } from '../data_providers/meteoswiss/types'
import { addLayer } from '../ui/map/layerOrder'
import type { LayerContext } from './common'
import type { Overlay } from './overlays'

export const CLOUDS: Overlay = { id: 'clouds', label: 'Clouds', minzoom: 0, opacity: 1 }
export const CLOUDS_LAYER = 'clouds'

/** From this pitch (degrees) with the terrain on, the 3D look */
export const PITCH_3D = 30
/** 3D: the low clouds' base above the ground where the forecast has none (no layer covering half the sky), m */
export const LOW_BASE_M = 1500
/** 3D: the low clouds' highest base above the ground, m: the model's base is the lowest layer covering half the sky,
 *  so where the low ones cover less it's a higher layer's (the low ones stay in their band, up to ~2 km) */
const LOW_TOP_M = 2000
/** 3D: the mid and high clouds' height above the sea, m (above the ground by at least MID_ABOVE_M) */
const MID_M = 4000
const MID_ABOVE_M = 800
const HIGH_M = 9000
/** 3D: each cloud layer (low, mid, high) is this many thin slices through its depth, not one flat sheet, so it reads
 *  as a volume and the layers blend into each other. The low ones most: where a mountain rises through the clouds each
 *  slice meets it in a line, fainter the more slices there are */
export const CLOUD_SLICES = [8, 4, 3]
/** 3D: the layers' depth, m: the low ones from their base up, the mid and high ones around their height */
const LOW_DEPTH_M = 600
const MID_DEPTH_M = 900
const HIGH_DEPTH_M = 500
/** The clouds fade out over this many cells (~2 km each) towards the grid's edges, starting up to EDGE_FRAY cells further
 *  in, here more, there less: no straight line where the forecast ends. Not more: the grid ends ~6 cells past the border */
const EDGE_CELLS = 6
const EDGE_FRAY = 10
/** The cloud base's step in the layers texture, m (up to 254 steps) */
export const BASE_STEP = 50
/** The heaviest rain and snow (mm/h) drawn as such: heavier looks the same */
export const RAIN_FULL_MM = 4
export const SNOW_FULL_MM = 1.5

/** The grid as RGBA bytes for the GPU, row 0 north: R rain, G snow (as they are), B cloud cover (0-255), A storm (255) */
export function gridTexture(grid: CloudsGrid): Uint8Array {
  const n = grid.rain.length
  const out = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) {
    const b = grid.cloud[i]
    const storm = b >= grid.storm
    out[i * 4] = grid.rain[i]
    out[i * 4 + 1] = grid.snow[i]
    out[i * 4 + 2] = Math.round(Math.min(100, storm ? b - grid.storm : b) * 2.55)
    out[i * 4 + 3] = storm ? 255 : 0
  }
  return out
}

/**
 * The layers as RGBA bytes for the GPU, row 0 north: R low, G mid, B high cover (0-255), A the cloud base above the
 * ground in BASE_STEP m (LOW_BASE_M where there's none, so the texture filters smoothly)
 */
export function layersTexture(grid: CloudsGrid): Uint8Array {
  const n = grid.low.length
  const out = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) {
    out[i * 4] = Math.round(Math.min(100, grid.low[i]) * 2.55)
    out[i * 4 + 1] = Math.round(Math.min(100, grid.mid[i]) * 2.55)
    out[i * 4 + 2] = Math.round(Math.min(100, grid.high[i]) * 2.55)
    const base = Number.isNaN(grid.base[i]) ? LOW_BASE_M : grid.base[i]
    out[i * 4 + 3] = Math.min(254, Math.max(0, Math.round(base / BASE_STEP)))
  }
  return out
}

/** The ground height (m) as bytes for the GPU, in GROUND_STEP m (an 8-bit texture is filtered on any GPU) */
export const GROUND_STEP = 20
export const groundTexture = (grid: CloudsGrid) => Uint8Array.from(grid.ground, (m) => Math.min(255, Math.round(m / GROUND_STEP)))

/** Web Mercator x and y (0-1, y down) of a point */
export const mercator = (lon: number, lat: number): [number, number] => [
  (lon + 180) / 360,
  (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2,
]

/**
 * The camera's position (Mercator, z up) from the view's matrix (column-major, world to clip): the one point with clip
 * x, y and w all 0, from the 3 × 3 minors of those rows; null for a matrix without one (no perspective)
 */
export function cameraFrom(m: ArrayLike<number>): { x: number; y: number; z: number } | null {
  const rows = [0, 1, 3].map((r) => [0, 1, 2, 3].map((c) => m[c * 4 + r]))
  const minor = (skip: number) => {
    const [a, b, c] = rows.map((row) => row.filter((_, i) => i !== skip))
    return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])
  }
  const [x, y, z, w] = [minor(0), -minor(1), minor(2), -minor(3)]
  return Math.abs(w) < 1e-30 ? null : { x: x / w, y: y / w, z: z / w }
}

/** Mercator units per metre at a latitude */
export const mercatorPerMetre = (lat: number) => 1 / (40075016.686 * Math.cos((lat * Math.PI) / 180))

/** Mercator units per metre for the clouds' shapes: at the grid's middle, the same wherever the map is dragged */
export const cloudsShapeMeter = (grid: Pick<CloudsGrid, 'box'>) => mercatorPerMetre((grid.box.north + grid.box.south) / 2)

// --- Shaders ---

/** The clouds' shapes, value noise, ~8 km across */
const CLOUD_SHAPES = `float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}
float cloudShape(vec2 m, float meter) {
  return fbm(m / meter / 8000.0); // the noise in 8 km steps
}
// How hard it rains (r) and snows (s) in a cell, 0 to 1 (the heaviest drawn as such); 0 under 0.1 mm/h
float rainOf(vec4 d) { float mm = d.r * 25.5; return mm < 0.1 ? 0.0 : clamp(mm / ${RAIN_FULL_MM.toFixed(1)}, 0.05, 1.0); }
float snowOf(vec4 d) { float mm = d.g * 25.5; return mm < 0.1 ? 0.0 : clamp(mm / ${SNOW_FULL_MM.toFixed(1)}, 0.05, 1.0); }
// Inside a rain (or snow) cloud: 0 outside, 1 inside, its edge soft. The heavier it falls the bigger the clouds
// (a lower cut through the same shapes), so light rain is a few small clouds and heavy rain a wide dark mass.
float rainCloud(float shape, float wet) {
  if (wet <= 0.0) return 0.0;
  float cut = mix(0.6, 0.44, wet);
  return smoothstep(cut, cut + 0.1, shape);
}`

const COMMON = `#version 300 es
precision highp float;
uniform mat4 u_matrix;
uniform vec4 u_box;       // the grid's north-west and south-east corners, Mercator
uniform sampler2D u_data; // R rain, G snow (0.1 mm/h steps / 255), B cloud, A storm
uniform sampler2D u_ground;
uniform sampler2D u_layers; // R low, G mid, B high cover, A the cloud base (BASE_STEP m / 255)
uniform float u_meter;    // Mercator units per metre
uniform float u_shapeMeter; // the same at the grid's middle: the clouds' shapes, fixed to the map (not the view's)
uniform float u_exag;     // the terrain's exaggeration; 0: flat
uniform float u_mode;     // 0: 2D, 1: 3D
vec2 gridUv(vec2 m) { return (m - u_box.xy) / (u_box.zw - u_box.xy); }
float inGrid(vec2 uv) { return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0); }
float ground(vec2 uv) { return texture(u_ground, uv).r * 255.0 * ${GROUND_STEP.toFixed(1)}; }
float cloudBase(vec2 uv) { return texture(u_layers, uv).a * 255.0 * ${BASE_STEP.toFixed(1)}; } // m above the ground
`

/** A cloud layer (u_layer: 0 low, 1 mid, 2 high): a mesh over the grid (a vertex per cell corner), on the ground (2D);
 *  in 3D the low one at the cloud base above the ground, the mid and high ones at MID_M and HIGH_M */
const CLOUD_VS = `${COMMON}
${CLOUD_SHAPES}
uniform float u_layer;
uniform float u_slice;  // 3D: the slice's place through the layer's depth, 0 bottom to 1 top
uniform float u_slices;
uniform vec2 u_cells;   // the grid's size in cells
uniform vec3 u_camera;  // 3D: the camera, Mercator (z up)
in vec2 a_uv;
out vec2 v_uv;
out vec2 v_m;
out float v_facing;     // 1 the sheet seen from straight above or below, 0 edge-on
void main() {
  vec2 m = u_box.xy + a_uv * (u_box.zw - u_box.xy);
  float g = ground(a_uv) * u_exag;
  float e = max(u_exag, 1.0);
  // each slice undulates by up to ±0.7 of the gap to the next, on a noise of its own (~6 km): flat parallel slices
  // seen at a slant show a cloud's edge once per slice, as stripes; these cross each other instead
  float wave = u_slices > 1.0 ? (noise(a_uv * u_cells / 3.0 + u_slice * 17.3) - 0.5) * 1.4 / (u_slices - 1.0) : 0.0;
  float s = clamp(u_slice + wave, -0.2, 1.2);
  float z = u_mode < 0.5 ? g
    : u_layer < 0.5 ? g + min(cloudBase(a_uv), ${LOW_TOP_M.toFixed(1)}) * e + max(s, 0.0) * ${LOW_DEPTH_M.toFixed(1)} * e
    : u_layer < 1.5 ? max(${MID_M.toFixed(1)} * e, g + ${MID_ABOVE_M.toFixed(1)} * e) + (s - 0.5) * ${MID_DEPTH_M.toFixed(1)} * e
    : ${HIGH_M.toFixed(1)} * e + (s - 0.5) * ${HIGH_DEPTH_M.toFixed(1)} * e;
  v_uv = a_uv;
  v_m = m;
  vec3 toCamera = u_camera - vec3(m, z * u_meter);
  v_facing = u_mode < 0.5 ? 1.0 : abs(toCamera.z) / max(length(toCamera), 1e-12);
  gl_Position = u_matrix * vec4(m, z * u_meter, 1.0);
}`

const CLOUD_FS = `#version 300 es
precision highp float;
uniform sampler2D u_data;
uniform sampler2D u_layers;
uniform float u_layer;    // 0 low, 1 mid, 2 high
uniform float u_meter;
uniform float u_shapeMeter;
uniform float u_zoomFade; // 1 zoomed out, down to a faint wash zoomed in
uniform vec3 u_tint;      // the base map's tone (fogTones.ts): the clouds' greys times this,
uniform float u_density;  // and their opacity times this; the rain's and storms' clouds stay as they are
uniform float u_mode;     // 0: 2D, 1: 3D
uniform vec2 u_cells;     // the grid's size in cells
uniform float u_slice;    // 3D: the slice, 0 bottom to 1 top
uniform float u_slices;   // 3D: CLOUD_SLICES; 2D: 1
in vec2 v_uv;
in vec2 v_m;
in float v_facing;
out vec4 color;
${CLOUD_SHAPES}
// 3D: each slice frays the shapes' edges with a finer noise of its own (so the slices' edges don't line up into one
// hard sheet, nor into parallel copies) and cuts them a little thinner towards the layer's faces (the low ones towards
// their top), so a cloud is denser inside
float sliceFray(vec2 km) { return u_slices > 1.0 ? 0.16 * (noise(km * 3.1 + u_slice * 23.7) - 0.5) : 0.0; }
float sliceThin(float face) { return u_slices > 1.0 ? 0.12 * face : 0.0; }
// The slice's share of the layer: the slices together as opaque as one sheet; in 3D faded
// where the sheet is seen edge-on (towards the horizon a flat sheet looks like a solid band). Each layer frays at the
// grid's edges in its own line
vec4 finish(vec4 c) {
  if (c.a <= 0.0) return c;
  vec2 cells = min(v_uv, 1.0 - v_uv) * u_cells;
  float fray = smoothstep(0.25, 0.75, fbm(v_uv * u_cells / 9.0 + u_layer * 31.0)) * ${EDGE_FRAY.toFixed(1)};
  float edge = smoothstep(fray, fray + ${EDGE_CELLS.toFixed(1)}, min(cells.x, cells.y));
  if (u_slices <= 1.0) return c * edge;
  float a = 1.0 - pow(1.0 - min(c.a, 0.999), 1.0 / u_slices);
  float facing = smoothstep(0.04, 0.3, v_facing);
  return c * (a / c.a) * edge * facing;
}
const vec3 GREY = vec3(${CLOUD_GREY.map((v) => v.toFixed(2)).join(', ')});
vec3 toned(vec3 c) { return min(c * u_tint, 1.0); }
// The mid clouds: bigger, lighter shapes of their own; the high ones: thin streaks, stretched east-west, faster
vec4 upper(vec4 layers) {
  vec2 km = v_m / u_shapeMeter / 8000.0;
  float face = abs(u_slice - 0.5) * 2.0;
  if (u_layer < 1.5) {
    float cover = layers.g;
    float shape = fbm(km / 1.7 + vec2(41.0, 13.0)) + sliceFray(km / 1.7);
    float cloud = smoothstep(1.0 - cover + sliceThin(face), 1.0 - cover + 0.4 + sliceThin(face), shape + 0.15 * cover) * cover;
    float a = cloud * 0.42 * u_density * u_zoomFade;
    return vec4(toned(mix(GREY, vec3(0.74, 0.77, 0.82), cloud * 0.7)) * a, a);
  }
  float cover = layers.b;
  float shape = fbm(vec2(km.x * 0.35, km.y * 1.8) + vec2(97.0, 5.0)) + sliceFray(km);
  float cloud = smoothstep(1.0 - cover * 0.9 + sliceThin(face), 1.0 - cover * 0.9 + 0.3 + sliceThin(face), shape + 0.1 * cover) * cover;
  float a = cloud * 0.26 * u_density * u_zoomFade;
  return vec4(toned(vec3(0.82, 0.84, 0.87)) * a, a);
}
void main() {
  vec4 d = texture(u_data, v_uv);
  vec4 layers = texture(u_layers, v_uv);
  if (u_layer > 0.5) { color = finish(upper(layers)); return; }
  float cover = layers.r;
  float storm = d.a;
  float shape = cloudShape(v_m, u_shapeMeter);
  float frayed = shape + sliceFray(v_m / u_shapeMeter / 8000.0);
  float cloud = smoothstep(1.0 - cover + sliceThin(u_slice), 1.0 - cover + 0.35 + sliceThin(u_slice), frayed + 0.15 * cover) * cover;
  vec3 grey = toned(mix(GREY, vec3(0.58, 0.62, 0.68), cloud * 0.8));
  float a = cloud * 0.55 * u_density * u_zoomFade;
  // the rain (and snow) clouds over the wash: the rain falls only under these; darker and denser the harder it
  // falls, and kept at any zoom (fainter zoomed in) so the rain is always under a cloud you can see
  float wet = max(rainOf(d), snowOf(d));
  float inside = rainCloud(shape, wet);
  float ra = inside * (0.32 + 0.4 * wet) * max(u_zoomFade, 0.55) * (u_mode < 0.5 ? 1.0 : 0.75); // 3D: the rain shows beneath
  vec3 rc = mix(vec3(0.6, 0.64, 0.71), vec3(0.27, 0.31, 0.4), wet);
  vec3 pre = grey * a * (1.0 - ra) + rc * ra;
  a = a * (1.0 - ra) + ra;
  // a storm: darker
  float sa = storm * 0.35 * max(u_zoomFade, 0.55);
  pre = pre * (1.0 - sa) + vec3(0.38, 0.40, 0.48) * sa;
  a = a * (1.0 - sa) + sa;
  color = finish(vec4(pre, a));
}`

// --- The layer ---

type Program = { program: WebGLProgram; uniforms: Map<string, WebGLUniformLocation | null>; vao: WebGLVertexArrayObject; count: number }

type State = {
  gl: WebGL2RenderingContext | null
  cloud: Program | null
  data: WebGLTexture | null
  ground: WebGLTexture | null
  layers: WebGLTexture | null
  grid: CloudsGrid | null
  tone: FogTone // the clouds' colours, by base map
  uploaded: CloudsGrid | null
}

const states = new WeakMap<maplibregl.Map, State>()

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`clouds shader: ${gl.getShaderInfoLog(shader)}`)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`clouds program: ${gl.getProgramInfoLog(program)}`)
  return program
}

function makeProgram(gl: WebGL2RenderingContext, vs: string, fs: string, attributes: Record<string, [Float32Array, number]>, count: number, indices?: Uint32Array): Program {
  const program = compile(gl, vs, fs)
  const vao = gl.createVertexArray()!
  gl.bindVertexArray(vao)
  for (const [name, [values, size]] of Object.entries(attributes)) {
    const at = gl.getAttribLocation(program, name)
    if (at < 0) continue
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0)
  }
  if (indices) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  }
  gl.bindVertexArray(null)
  const uniforms = new Map<string, WebGLUniformLocation | null>()
  const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(program, i)!.name
    uniforms.set(name, gl.getUniformLocation(program, name))
  }
  return { program, uniforms, vao, count }
}

/** The cloud mesh: a vertex per cell corner (uv 0-1), two triangles per cell */
function cloudProgram(gl: WebGL2RenderingContext, width: number, height: number): Program {
  const uv = new Float32Array((width + 1) * (height + 1) * 2)
  for (let y = 0; y <= height; y++) for (let x = 0; x <= width; x++) uv.set([x / width, y / height], (y * (width + 1) + x) * 2)
  const indices = new Uint32Array(width * height * 6)
  let k = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = y * (width + 1) + x
      const b = a + width + 1
      indices.set([a, b, a + 1, a + 1, b, b + 1], k)
      k += 6
    }
  }
  return makeProgram(gl, CLOUD_VS, CLOUD_FS, { a_uv: [uv, 2] }, indices.length, indices)
}

function texture(gl: WebGL2RenderingContext): WebGLTexture {
  const t = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return t
}

function upload(state: State, grid: CloudsGrid) {
  const gl = state.gl!
  const { width, height } = grid.box
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.bindTexture(gl.TEXTURE_2D, state.data)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, gridTexture(grid))
  gl.bindTexture(gl.TEXTURE_2D, state.ground)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, width, height, 0, gl.RED, gl.UNSIGNED_BYTE, groundTexture(grid))
  gl.bindTexture(gl.TEXTURE_2D, state.layers)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, layersTexture(grid))
  if (!state.cloud || state.uploaded?.box.width !== width || state.uploaded?.box.height !== height) state.cloud = cloudProgram(gl, width, height)
  state.uploaded = grid
}

function render(map: maplibregl.Map, state: State, matrix: ArrayLike<number>) {
  const { gl, grid } = state
  if (!gl || !grid ) return
  if (state.uploaded !== grid) upload(state, grid)
  const cloud = state.cloud!

  const zoom = map.getZoom()
  const centre = map.getCenter()
  const [cx, cy] = mercator(centre.lng, centre.lat)
  const meter = mercatorPerMetre(centre.lat)
  const terrain = map.getTerrain()
  const exag = terrain ? (terrain.exaggeration ?? 1) : 0
  const mode = terrain && map.getPitch() >= PITCH_3D ? 1 : 0
  const { west, south, east, north } = grid.box
  const box = [...mercator(west, north), ...mercator(east, south)]
  // the clouds' shapes are noise over metres: measured at the grid's middle, not the view's centre, else a drag
  // north or south rescales the noise and the clouds change shape under the finger
  const shapeMeter = cloudsShapeMeter(grid)
  const camera = cameraFrom(matrix) ?? { x: cx, y: cy, z: 1 }

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.depthMask(false)
  if (mode) {
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
  } else gl.disable(gl.DEPTH_TEST)
  gl.disable(gl.CULL_FACE)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, state.data)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, state.ground)
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D, state.layers)

  const set = (p: Program) => {
    gl.useProgram(p.program)
    const u = (name: string) => p.uniforms.get(name) ?? null
    gl.uniformMatrix4fv(u('u_matrix'), false, Float32Array.from(matrix))
    gl.uniform4f(u('u_box'), box[0], box[1], box[2], box[3])
    gl.uniform1i(u('u_data'), 0)
    gl.uniform1i(u('u_ground'), 1)
    gl.uniform1i(u('u_layers'), 2)
    gl.uniform3f(u('u_tint'), ...state.tone.cloudTint)
    gl.uniform1f(u('u_density'), state.tone.cloudDensity)
    gl.uniform1f(u('u_meter'), meter)
    gl.uniform1f(u('u_shapeMeter'), shapeMeter)
    gl.uniform1f(u('u_exag'), exag)
    gl.uniform1f(u('u_mode'), mode)
    gl.uniform1f(u('u_zoomFade'), 1 - 0.7 * Math.min(1, Math.max(0, (zoom - 10) / 4)))
    gl.uniform2f(u('u_cells'), grid.box.width, grid.box.height)
    gl.uniform3f(u('u_camera'), camera.x, camera.y, camera.z)
    gl.bindVertexArray(p.vao)
  }

  // the cloud layers, low (0), mid (1) and high (2): the low ones (and storms) first, the others over them
  // in 3D each layer as CLOUD_SLICES slices through its depth, bottom first; in 2D one sheet on the ground
  const layer = (n: number) => {
    const slices = mode ? CLOUD_SLICES[n] : 1
    set(cloud)
    const u = (name: string) => cloud.uniforms.get(name) ?? null
    gl.uniform1f(u('u_layer'), n)
    gl.uniform1f(u('u_slices'), slices)
    for (let i = 0; i < slices; i++) {
      gl.uniform1f(u('u_slice'), slices > 1 ? i / (slices - 1) : 0)
      gl.drawElements(gl.TRIANGLES, cloud.count, gl.UNSIGNED_INT, 0)
    }
  }
  layer(0)

  layer(1)
  layer(2)
  gl.bindVertexArray(null)
}

export function addClouds(ctx: LayerContext) {
  const { map } = ctx
  const state: State = { gl: null, cloud: null, data: null, ground: null, layers: null, grid: null, tone: fogTone(''), uploaded: null }
  states.set(map, state)
  const layer: maplibregl.CustomLayerInterface = {
    id: CLOUDS_LAYER,
    type: 'custom',
    renderingMode: '3d',
    onAdd(_map, gl) {
      if (!(gl instanceof WebGL2RenderingContext)) return // MapLibre draws with WebGL 2; else no clouds
      try {
        state.gl = gl
        state.data = texture(gl)
        state.ground = texture(gl)
        state.layers = texture(gl)
      } catch (e) {
        console.warn(e)
        state.gl = null
      }
    },
    render(gl, options) {
      render(map, state, options.defaultProjectionData.mainMatrix)
      gl.bindVertexArray(null)
    },
  }
  cloudLayers.set(map, layer)
}

const cloudLayers = new WeakMap<maplibregl.Map, maplibregl.CustomLayerInterface>()

/** The hour's weather (null: none), shown or not, in the base map's tone */
export function setClouds(map: maplibregl.Map, grid: CloudsGrid | null, visible: boolean, tone: FogTone) {
  const state = states.get(map)
  if (!state) return
  state.grid = grid
  state.tone = tone
  const show = visible && !!grid
  if (!map.getLayer(CLOUDS_LAYER)) {
    if (!show) return
    const layer = cloudLayers.get(map)
    if (!layer) return
    addLayer(map, layer)
  }
  map.setLayoutProperty(CLOUDS_LAYER, 'visibility', show ? 'visible' : 'none')
}
