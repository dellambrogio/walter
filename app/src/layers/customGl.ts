// Shared WebGL2 helpers for native MapLibre 3D custom layers (fog sea, lift cables, 3D vehicles):
// replaces deck.gl/luma.gl with direct WebGL2 calls, using float64 origin-shifted Mercator matrices
// so geometry stays jitter-free up to zoom 20.

export type GlProgram = {
  program: WebGLProgram
  uniforms: Map<string, WebGLUniformLocation | null>
  uniform: (name: string) => WebGLUniformLocation | null
  destroy: () => void
}

const EARTH_RADIUS = 6378137

/** Web Mercator coordinates [0..1, 0..1] for [lon, lat] in degrees */
export function mercator(lon: number, lat: number): [number, number] {
  const sin = Math.sin((lat * Math.PI) / 180)
  return [(lon + 180) / 360, 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)]
}

/** Mercator units per metre at latitude `lat` (degrees) */
export function mercatorPerMetre(lat: number): number {
  return 1 / (2 * Math.PI * EARTH_RADIUS * Math.cos((lat * Math.PI) / 180))
}

/**
 * Returns `mainMatrix * translate(ox, oy, 0)` computed in float64 and cast to Float32Array,
 * so vertex positions stored as small offsets relative to `[ox, oy, 0]` don't lose precision at high zoom.
 */
export function shiftedMatrix(mainMatrix: ArrayLike<number>, ox: number, oy: number): Float32Array {
  const out = new Float32Array(16)
  for (let i = 0; i < 12; i++) out[i] = mainMatrix[i]
  for (let r = 0; r < 4; r++) {
    out[12 + r] = mainMatrix[r] * ox + mainMatrix[4 + r] * oy + mainMatrix[12 + r]
  }
  return out
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)!
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`Shader compile error: ${info}`)
  }
  return shader
}

/** Compiles and links a WebGL2 program with cached uniform lookup */
export function createProgram(gl: WebGL2RenderingContext, vsSource: string, fsSource: string): GlProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource)
  const program = gl.createProgram()!
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program)
    gl.deleteProgram(program)
    throw new Error(`Program link error: ${info}`)
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>()
  return {
    program,
    uniforms,
    uniform(name: string) {
      if (uniforms.has(name)) return uniforms.get(name)!
      const loc = gl.getUniformLocation(program, name)
      uniforms.set(name, loc)
      return loc
    },
    destroy() {
      gl.deleteProgram(program)
    },
  }
}

/** Converts an array of [dLon, dLat, zMetres] offsets relative to `origin` into float32 Mercator offsets [dMx, dMy, zMerc] */
export function toMercatorOffsets(
  positions: Float32Array,
  origin: readonly [number, number],
  vertexCount = Math.floor(positions.length / 3),
  target?: Float32Array,
): Float32Array {
  const out = target && target.length >= vertexCount * 3 ? target : new Float32Array(vertexCount * 3)
  const [ox, oy] = mercator(origin[0], origin[1])
  const meter = mercatorPerMetre(origin[1])
  for (let i = 0; i < vertexCount; i++) {
    const j = i * 3
    const [mx, my] = mercator(origin[0] + positions[j], origin[1] + positions[j + 1])
    out[j] = mx - ox
    out[j + 1] = my - oy
    out[j + 2] = positions[j + 2] * meter
  }
  return out
}
