// The Flyover's fog: MeteoSwiss's sea of fog for each hour of the hiking day, as the 3D map's (layers/fogSea.ts) a surface at
// its top the summits come out of; and the overcast's clouds, seen from above them. The hours are blended by the clock.

import { BoundingSphere, Cartesian3, ComponentDatatype, PrimitiveType } from '@cesium/core'
import { Appearance, Geometry, GeometryAttribute, GeometryInstance, Material, Primitive, type Scene } from '@cesium/engine'
import { fetchDeckGrid, fetchFogGrid, fogHour, fogHours } from '../../../data_providers/meteoswiss/api'
import type { FogGrid, FogIndex } from '../../../data_providers/meteoswiss/types'
import { cloudDeck, fogSea, type SeaMesh } from '../../../layers/fogSea'
import { fogTone } from '../../../layers/fogTones'
import { between, cropGrid, type FogDay, type Shown, type Sky, skyAt } from './sky'

const AROUND_DEG = { lon: 0.75, lat: 0.5 } // the fog drawn around the route: some 55 km
const FOG_ALPHA = 0.9
const DECK_ALPHA = 0.8

/** The day's fog, hour by hour, around a box; null when the forecast doesn't cover the day */
export async function loadFogDay(index: FogIndex, day: string, [west, south, east, north]: [number, number, number, number], from: number, to: number): Promise<FogDay | null> {
  const all = fogHours(index, day)
  if (!all.length) return null
  // The hours of the hike, and the one before and after; past the forecast's, its nearest
  const wanted = all.filter((h) => h >= Math.floor(from / 60) && h <= Math.ceil(to / 60))
  const hours = wanted.length ? wanted : [from / 60 < all[0] ? all[0] : all[all.length - 1]]
  const box = { west: west - AROUND_DEG.lon, east: east + AROUND_DEG.lon, south: south - AROUND_DEG.lat, north: north + AROUND_DEG.lat }
  return Promise.all(hours.map(async (hour) => {
    const at = fogHour(index, day, hour)!
    const [fog, deck] = await Promise.all([fetchFogGrid(index, at), fetchDeckGrid(index, at)?.catch(() => null) ?? null])
    return { hour, fog: cropGrid(fog, box), deck: deck && cropGrid(deck, box) }
  }))
}

const vertexShaderSource = `
in vec3 position3DHigh;
in vec3 position3DLow;
in vec3 look;
in float batchId;
out vec3 v_look;
out vec3 v_eye;
void main() {
  vec4 p = czm_translateRelativeToEye(position3DHigh, position3DLow);
  v_eye = (czm_modelViewRelativeToEye * p).xyz;
  v_look = look;
  gl_Position = czm_modelViewProjectionRelativeToEye * p;
}`

// Soft billows; thinner close to the camera, so passing through the surface isn't a cut
const fragmentShaderSource = `
in vec3 v_look;
in vec3 v_eye;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  czm_materialInput none;
  czm_material m = czm_getMaterial(none);
  float n = 0.5 * noise(v_look.xy * 0.6) + 0.3 * noise(v_look.xy * 1.7 + 5.3) + 0.2 * noise(v_look.xy * 5.0 + 9.1);
  float near = smoothstep(60.0, 700.0, length(v_eye));
  float edge = smoothstep(0.0, 1.0, v_look.z * (0.55 + 0.9 * n));
  out_FragColor = vec4(m.diffuse * (0.86 + 0.18 * n) * czm_lightColor, m.alpha * near * edge);
}`

/** A surface (fogSea.ts) as Cesium's */
function surface(mesh: SeaMesh, rgb: readonly number[]): { primitive: Primitive; setAlpha: (alpha: number) => void } | null {
  if (!mesh.indices.length) return null
  const n = mesh.alphas.length
  const positions = new Float64Array(n * 3)
  const look = new Float32Array(n * 3) // km east and north, for the billows, and the opacity
  const at = new Cartesian3()
  for (let i = 0; i < n; i++) {
    const [x, y, z] = mesh.positions.subarray(3 * i, 3 * i + 3)
    Cartesian3.fromDegrees(mesh.origin[0] + x, mesh.origin[1] + y, z, undefined, at)
    positions.set([at.x, at.y, at.z], 3 * i)
    look.set([x * 76 + 200, y * 111 + 200, mesh.alphas[i]], 3 * i)
  }
  const material = new Material({
    translucent: true,
    fabric: { uniforms: { tone: new Cartesian3(...(rgb.map((v) => v / 255) as [number, number, number])), opacity: 0 }, source: 'czm_material czm_getMaterial(czm_materialInput materialInput) { czm_material m; m.diffuse = tone; m.alpha = opacity; return m; }' },
  })
  const geometry = new Geometry({
    attributes: {
      position: new GeometryAttribute({ componentDatatype: ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: positions }),
      look: new GeometryAttribute({ componentDatatype: ComponentDatatype.FLOAT, componentsPerAttribute: 3, values: look }),
    } as never, // `look` is ours, which its type doesn't know
    indices: mesh.indices,
    primitiveType: PrimitiveType.TRIANGLES,
    boundingSphere: BoundingSphere.fromVertices(positions as unknown as number[]),
  })
  const primitive = new Primitive({
    geometryInstances: new GeometryInstance({ geometry }),
    appearance: new Appearance({
      translucent: true, material, vertexShaderSource, fragmentShaderSource,
      renderState: { depthTest: { enabled: true }, depthMask: false, cull: { enabled: false }, blending: { enabled: true, equationRgb: 0x8006, equationAlpha: 0x8006, functionSourceRgb: 0x0302, functionSourceAlpha: 0x0302, functionDestinationRgb: 0x0303, functionDestinationAlpha: 0x0303 } },
    }),
    asynchronous: false, allowPicking: false, compressVertices: false,
  })
  return { primitive, setAlpha: (alpha) => {
    material.uniforms.opacity = alpha
    primitive.show = alpha > 0.004
  } }
}

type Surface = ReturnType<typeof surface>

export type FogLayer = {
  /** The fog at a time, seen from a camera; what it makes of the sky there */
  set: (minute: number, eye: { lon: number; lat: number; height: number }, walker: { lon: number; lat: number; height: number }) => Sky
  show: (shown: Shown) => void
}

export function fogLayer(scene: Scene, day: FogDay): FogLayer {
  const tone = fogTone('aerial')
  const made = new Map<number, { fog: Surface; deck: Surface }>()
  const add = (s: Surface) => (s && scene.primitives.add(s.primitive), s)
  const empty = (grid: FogGrid | null) => !grid || !grid.values.some((v) => v > 0)
  const surfaces = (i: number) => {
    let s = made.get(i)
    if (!s) {
      const { fog, deck } = day[i]
      made.set(i, (s = { fog: add(empty(fog) ? null : surface(fogSea(fog, 1), tone.sea)), deck: add(empty(deck) ? null : surface(cloudDeck(deck!, 1), tone.deck)) }))
      s.fog?.setAlpha(0)
      s.deck?.setAlpha(0)
    }
    return s
  }
  let shown: Shown = { fog: true, clouds: true }
  const hide = () => made.forEach((s) => [s.fog, s.deck].forEach((x) => x?.setAlpha(0)))
  return {
    set: (minute, eye, walker) => {
      const { i, j, f } = between(day, minute)
      const sky = skyAt(day, minute, eye, walker, shown)
      hide()
      for (const [k, share] of i === j ? [[i, 1]] : [[i, 1 - f], [j, f]]) {
        // Two surfaces, half as opaque each, would let more through than one: their shares are bent up
        const w = Math.sqrt(share)
        if (shown.fog) surfaces(k).fog?.setAlpha(FOG_ALPHA * w)
        if (shown.clouds) surfaces(k).deck?.setAlpha(DECK_ALPHA * w * sky.aboveClouds)
      }
      return sky
    },
    show: (now) => {
      shown = now
      hide() // until the next set
    },
  }
}
