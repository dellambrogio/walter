// The Flyover's clouds, rain and snowfall: MeteoSwiss's forecast for the hiking day, every two hours, blended by the clock. The
// clouds are sheets at their forecast heights (low, middle, high), broken up as the share of the sky they cover; they thin
// out near the camera, so they never hide the way. The rain and the snow fall around the camera, as much as at the walker.

import { BoundingSphere, Cartesian3, ComponentDatatype, Geometry, GeometryAttribute, GeometryInstance, PrimitiveType } from '@cesium/core'
import { Appearance, Primitive, type Scene } from '@cesium/engine'
import { cloudsDay, fetchCloudsGrid } from '../../../data_providers/meteoswiss/api'
import type { CloudsIndex } from '../../../data_providers/meteoswiss/types'
import { cloudMesh, stormMesh } from './cloudMesh'
import { type Glow, plainMaterial, SEE_THROUGH, sheet, type Sheet } from './sheet'
import { between, type CloudDay } from './sky'

/** The day's hours around the hike's; null when the forecast doesn't cover the day */
export async function loadCloudDay(index: CloudsIndex, day: string, from: number, to: number): Promise<CloudDay | null> {
  const all = cloudsDay(index, day)?.hours
  if (!all?.length) return null
  const first = Math.max(0, all.findLastIndex((h) => h.hour * 60 <= from))
  const after = all.findIndex((h) => h.hour * 60 >= to)
  return Promise.all(all.slice(first, after < 0 ? undefined : after + 1).map(async (h) => ({ hour: h.hour, grid: await fetchCloudsGrid(index, h) })))
}

const DRIFT_KM = 0.12 // a minute of the clock: a light wind's

// v_look.z the share of the sky covered, v_look.w how much rain or snow falls from it
const COLOUR = `
  vec2 at = v_look.xy - vec2(moved, moved * 0.4);
  float n = 0.55 * noise(at * 0.28) + 0.28 * noise(at * 0.8 + 5.3) + 0.17 * noise(at * 2.4 + 9.1);
  float body = smoothstep(0.78 - 0.75 * v_look.z, 1.02 - 0.75 * v_look.z, n) * smoothstep(0.02, 0.25, v_look.z);
  float near = smoothstep(900.0, 4500.0, length(v_eye));
  float far = 1.0 - smoothstep(38000.0, 60000.0, length(v_eye));
  return vec4(tone * (0.72 + 0.4 * n) * (1.0 - 0.35 * v_look.w), body * near * far);`

// The storms' clouds: darker and thicker, over all of the area; now and then some of them lit softly from inside
const STORM_COLOUR = `
  vec2 at = v_look.xy - vec2(moved, moved * 0.4);
  float n = 0.55 * noise(at * 0.35) + 0.28 * noise(at * 1.0 + 5.3) + 0.17 * noise(at * 2.8 + 9.1);
  float body = smoothstep(0.1, 0.75, v_look.z) * (0.6 + 0.4 * smoothstep(0.25, 0.6, n));
  float near = smoothstep(900.0, 4500.0, length(v_eye));
  float far = 1.0 - smoothstep(38000.0, 60000.0, length(v_eye));
  vec2 cell = at / 9.0;
  float lit = step(0.5, hash(floor(cell) + get_beat())) * (1.0 - smoothstep(0.05, 0.5, length(fract(cell) - 0.5)));
  vec3 dark = tone * (0.7 + 0.5 * n) * (1.0 - 0.2 * v_look.w);
  return vec4(mix(dark, vec3(1.25, 1.2, 1.05), 0.8 * get_glow() * lit * (0.5 + 0.6 * n)), body * near * far);`

export type CloudLayer = {
  /** The clouds at a time, `share` 0–1 of their full strength, and the storms' */
  set: (minute: number, share: number, storms: number, glow: Glow) => void
}

export function cloudLayer(scene: Scene, day: CloudDay, bounds: [number, number, number, number]): CloudLayer {
  const made = new Map<number, { clouds: Sheet | null; storms: Sheet | null }>()
  const sheetsOf = (i: number) => {
    let s = made.get(i)
    if (!s) {
      const { grid } = day[i]
      made.set(i, (s = { clouds: sheet(cloudMesh(grid, bounds), [226, 230, 236], COLOUR), storms: sheet(stormMesh(grid, bounds), [92, 97, 112], STORM_COLOUR) }))
      for (const one of [s.clouds, s.storms]) if (one) scene.primitives.add(one.primitive)
    }
    return s
  }
  return {
    set: (minute, share, storms, glow) => {
      made.forEach((s) => {
        s.clouds?.set(0)
        s.storms?.set(0)
      })
      if (share <= 0 && storms <= 0) return
      const { i, j, f } = between(day, minute)
      for (const [k, w] of i === j ? [[i, 1]] : [[i, 1 - f], [j, f]]) {
        const s = sheetsOf(k)
        s.clouds?.set(0.62 * share * Math.sqrt(w), minute * DRIFT_KM)
        s.storms?.set(0.8 * storms * Math.sqrt(w), minute * DRIFT_KM, glow)
      }
    },
  }
}

type Axes = { east: Cartesian3; north: Cartesian3; up: Cartesian3 }

const BOX_M = 70 // the drops and flakes fall in a box this big around the camera, moving with it
const DROPS = 16000
const FLAKES = 18000

// Each drop's place in the box is its seed, fallen on by the time; those past the amount falling are left out
const vertex = (snow: boolean) => `
in vec3 position3DHigh;
in vec3 position3DLow;
in vec4 seed;
in float batchId;
out float v_fade;
void main() {
  float t = get_drift();
  float side = floor(seed.w);
  float rank = fract(seed.w);
  vec3 fall = ${snow ? 'vec3(1.2, 0.4, -2.2 - rank)' : 'vec3(3.0, 1.0, -16.0 - 5.0 * rank)'};
  vec3 at = (fract(seed.xyz + fall * t / ${BOX_M.toFixed(1)}) - 0.5) * ${BOX_M.toFixed(1)};
  ${snow ? 'at.xy += 0.7 * vec2(sin(t * 1.3 + rank * 40.0), cos(t * 1.1 + rank * 70.0));' : 'at += fall * 0.075 * side;'}
  vec3 enu = at.x * get_eastAxis() + at.y * get_northAxis() + at.z * get_upAxis();
  vec4 eye = vec4(czm_viewRotation * enu, 1.0);
  float d = length(at);
  v_fade = step(rank, get_amount()) * smoothstep(2.0, 7.0, d) * (1.0 - smoothstep(${(BOX_M * 0.3).toFixed(1)}, ${(BOX_M * 0.5).toFixed(1)}, d));
  gl_Position = v_fade > 0.0 ? czm_projection * eye : vec4(2.0, 2.0, 2.0, 1.0);
  ${snow ? 'gl_PointSize = clamp(70.0 / d, 1.5, 9.0);' : ''}
}`

const fragment = (snow: boolean) => `
in float v_fade;
void main() {
  float shape = ${snow ? '1.0 - smoothstep(0.25, 0.5, length(gl_PointCoord - 0.5))' : '1.0'};
  out_FragColor = vec4(get_tone(), get_opacity() * v_fade * shape);
}`

function falling(scene: Scene, middle: Cartesian3, snow: boolean) {
  const n = snow ? FLAKES : DROPS
  const ends = snow ? 1 : 2
  const seeds = new Float32Array(n * ends * 4)
  const positions = new Float64Array(n * ends * 3)
  for (let i = 0; i < n; i++) {
    const [x, y, z, rank] = [Math.random(), Math.random(), Math.random(), (i / n) * 0.99]
    for (let e = 0; e < ends; e++) {
      seeds.set([x, y, z, e + rank], (i * ends + e) * 4)
      positions.set([middle.x, middle.y, middle.z], (i * ends + e) * 3)
    }
  }
  const material = plainMaterial({
    tone: snow ? new Cartesian3(1, 1, 1) : new Cartesian3(0.82, 0.87, 0.94), opacity: snow ? 0.9 : 0.42, drift: 0, amount: 0,
    eastAxis: new Cartesian3(), northAxis: new Cartesian3(), upAxis: new Cartesian3(),
  })
  const primitive = new Primitive({
    geometryInstances: new GeometryInstance({ geometry: new Geometry({
      attributes: {
        position: new GeometryAttribute({ componentDatatype: ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: positions }),
        seed: new GeometryAttribute({ componentDatatype: ComponentDatatype.FLOAT, componentsPerAttribute: 4, values: seeds }),
      } as never,
      primitiveType: snow ? PrimitiveType.POINTS : PrimitiveType.LINES,
      boundingSphere: new BoundingSphere(middle, 200_000),
    }) }),
    appearance: new Appearance({
      translucent: true, material, renderState: { depthTest: { enabled: false }, ...SEE_THROUGH },
      // The uniforms are the material's: its source before the vertices' too
      vertexShaderSource: `${material.shaderSource}\n${vertex(snow)}`, fragmentShaderSource: fragment(snow),
    }),
    asynchronous: false, allowPicking: false, compressVertices: false, cull: false,
  })
  primitive.show = false
  scene.primitives.add(primitive)
  return (amount: number, axes: Axes, seconds: number) => {
    primitive.show = amount > 0.01
    if (!primitive.show) return
    Object.assign(material.uniforms, { amount, drift: seconds % 700, eastAxis: axes.east, northAxis: axes.north, upAxis: axes.up })
  }
}

/** The rain and the snow falling, each 0–1 of its heaviest, fallen on by the seconds */
export function precipitation(scene: Scene, middle: Cartesian3) {
  const rain = falling(scene, middle, false)
  const snow = falling(scene, middle, true)
  return (amounts: { rain: number; snow: number }, axes: Axes, seconds: number) => {
    rain(amounts.rain, axes, seconds)
    snow(amounts.snow, axes, seconds)
  }
}
