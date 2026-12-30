// A see-through surface in the Flyover's air (the fog's top, the clouds) as Cesium draws it: a mesh with shaders of ours.

import { BoundingSphere, Cartesian3, ComponentDatatype, Geometry, GeometryAttribute, GeometryInstance, PrimitiveType } from '@cesium/core'
import { Appearance, Material, Primitive } from '@cesium/engine'

/** Vertices as lon, lat (degrees) and height (m); what the shader needs of each (`look`: km east, km north, two more) */
export type SheetMesh = { points: Float64Array; look: Float32Array; indices: Uint32Array }
export type Glow = { beat: number; strength: number }
export type Sheet = { primitive: Primitive; set: (opacity: number, drift?: number, glow?: Glow) => void }

const vertexShaderSource = `
in vec3 position3DHigh;
in vec3 position3DLow;
in vec4 look;
in float batchId;
out vec4 v_look;
out vec3 v_eye;
void main() {
  vec4 p = czm_translateRelativeToEye(position3DHigh, position3DLow);
  v_eye = (czm_modelViewRelativeToEye * p).xyz;
  v_look = look;
  gl_Position = czm_modelViewProjectionRelativeToEye * p;
}`

const NOISE = `
in vec4 v_look;
in vec3 v_eye;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`

/** Blended over what's behind, hidden by the ground in front, hiding nothing itself */
export const SEE_THROUGH = { depthMask: false, cull: { enabled: false }, blending: { enabled: true, equationRgb: 0x8006, equationAlpha: 0x8006, functionSourceRgb: 0x0302, functionSourceAlpha: 0x0302, functionDestinationRgb: 0x0303, functionDestinationAlpha: 0x0303 } }

/** The uniforms of a shader of ours, through Cesium's material. It renames them, so they're read by get_<name>() */
export const plainMaterial = (uniforms: Record<string, number | Cartesian3>) =>
  new Material({ translucent: true, fabric: { uniforms, source: `${Object.entries(uniforms).map(([name, v]) => `${typeof v === 'number' ? 'float' : 'vec3'} get_${name}() { return ${name}; }`).join('\n')}
czm_material czm_getMaterial(czm_materialInput materialInput) { return czm_getDefaultMaterial(materialInput); }` } })

/** `colour`: GLSL that returns the colour and opacity (vec4) from v_look, v_eye, noise(), tone and `moved` (km the clouds have drifted);
 *  get_glow() and get_beat() are what `set` was given */
export function sheet({ points, look, indices }: SheetMesh, rgb: readonly number[], colour: string): Sheet | null {
  if (!indices.length) return null
  const positions = new Float64Array(points.length)
  const at = new Cartesian3()
  for (let i = 0; i < points.length; i += 3) {
    Cartesian3.fromDegrees(points[i], points[i + 1], points[i + 2], undefined, at)
    positions.set([at.x, at.y, at.z], i)
  }
  const material = plainMaterial({ tone: new Cartesian3(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255), opacity: 0, drift: 0, glow: 0, beat: 0 })
  const geometry = new Geometry({
    attributes: {
      position: new GeometryAttribute({ componentDatatype: ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: positions }),
      look: new GeometryAttribute({ componentDatatype: ComponentDatatype.FLOAT, componentsPerAttribute: 4, values: look }),
    } as never, // `look` is ours, which its type doesn't know
    indices,
    primitiveType: PrimitiveType.TRIANGLES,
    boundingSphere: BoundingSphere.fromVertices(positions as unknown as number[]),
  })
  const primitive = new Primitive({
    geometryInstances: new GeometryInstance({ geometry }),
    appearance: new Appearance({
      translucent: true, material, vertexShaderSource, renderState: { depthTest: { enabled: true }, ...SEE_THROUGH },
      fragmentShaderSource: `${NOISE}
vec4 colourOf(vec3 tone, float moved) { ${colour} }
void main() {
  vec4 c = colourOf(get_tone(), get_drift());
  out_FragColor = vec4(c.rgb * czm_lightColor, c.a * get_opacity());
}`,
    }),
    asynchronous: false, allowPicking: false, compressVertices: false,
  })
  primitive.show = false
  return { primitive, set: (opacity, drift = 0, glow) => {
    material.uniforms.opacity = opacity
    material.uniforms.drift = drift
    material.uniforms.glow = glow?.strength ?? 0
    material.uniforms.beat = (glow?.beat ?? 0) % 1000 // small enough for the shader's hash
    primitive.show = opacity > 0.004
  } }
}
