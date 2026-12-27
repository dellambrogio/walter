// What the Flyover draws on Cesium's ground, in the globe's own shader, from the bottom up: the snow lying (snow.ts), the
// mountains' shadows (mountainShadows.ts), and the haze when the camera is in the fog (fog.ts). The shadows are two
// pictures, those at the 10 minutes before and after the clock, blended by how far it is between them.

import { Cartesian3, Cartesian4, Cartographic, Ellipsoid } from '@cesium/core'
import { Material } from '@cesium/engine'
import type { LonLat } from '../../../data_providers/swisstopo/types'
import { SHADOW_RGB } from '../../../layers/shadow/shadowTile'
import type { Sun } from '../../../layers/sunLight'
import { castShadows, type Box, type Ground } from './mountainShadows'

const EVERY = 10 // minutes
const STRENGTH = 0.45
const HAZE_M = 2600 // in the fog the ground fades over this: further than in a real one, so the way stays readable
const glsl = (rgb: readonly number[]) => `vec3(${rgb.map((v) => (v / 255).toFixed(3)).join(', ')})`

// A point's degrees (radians) from the origin, from its metres east and north, on the curved earth (second order:
// within some metres over 70 km), then its place in each picture's box
const source = `
uniform sampler2D evenShadows;
uniform sampler2D oddShadows;
uniform sampler2D snowCover;
float insideOf(vec2 at, float soft) {
  vec2 edge = min(at, 1.0 - at);
  return smoothstep(0.0, soft, min(edge.x, edge.y));
}
czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material m = czm_getDefaultMaterial(materialInput);
  vec3 fromEye = czm_inverseViewRotation * (-materialInput.positionToEyeEC);
  float e = dot(fromEye, eastAxis) + eyeAt.x;
  float n = dot(fromEye, northAxis) + eyeAt.y;
  float lonR = e / (6389000.0 * (earth.y - earth.x * n / 6372000.0));
  float latR = (n - 0.5 * 6389000.0 * earth.x * earth.y * lonR * lonR) / 6372000.0;
  vec2 inShadows = (vec2(lonR, latR) - shadowBox.xy) / shadowBox.zw;
  vec2 inSnow = (vec2(lonR, latR) - snowBox.xy) / snowBox.zw;
  float clear = mix(texture(evenShadows, inShadows).r, texture(oddShadows, inShadows).r, oddShare) * 255.0 - 128.0;
  float snow = snowStrength * insideOf(inSnow, 0.08) * texture(snowCover, inSnow).r;
  float shadow = shadowStrength * insideOf(inShadows, 0.02) * (1.0 - smoothstep(-14.0, 0.0, clear));
  float haze = hazeStrength * (1.0 - exp(-length(materialInput.positionToEyeEC) / ${HAZE_M.toFixed(1)}));
  vec4 over = vec4(vec3(0.93, 0.95, 0.98) * snow, snow);
  over = vec4(${glsl(SHADOW_RGB)} * shadow, shadow) + over * (1.0 - shadow);
  over = vec4(vec3(0.86, 0.88, 0.91) * haze, haze) + over * (1.0 - haze);
  m.diffuse = over.rgb / max(over.a, 0.001);
  m.alpha = over.a;
  return m;
}`

export type GroundMaterial = {
  material: Material
  /** The camera's place, at each move */
  setEye: (eye: Cartesian3) => void
  /** The heights the shadows are worked out from; none until then */
  setGround: (ground: Ground) => void
  /** How much snow covers each cell of a box, 0–255; null: none shown */
  setSnow: (snow: { box: Box; cols: number; rows: number; cover: Uint8ClampedArray } | null) => void
  /** How deep the camera is in the fog, 0–1 */
  setHaze: (haze: number) => void
  /** The shadows at a time, `strength` 0–1 (weaker under clouds). True when a new picture was made: it's on the screen a frame later */
  setTime: (minute: number, sunAt: (minute: number) => Sun, strength: number) => boolean
}

/** One channel's values as a picture; a new canvas each time, as Cesium sees a change only by that */
function picture(cols: number, rows: number, values: Uint8ClampedArray): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = cols
  canvas.height = rows
  const image = new ImageData(cols, rows)
  const pixels = new Uint32Array(image.data.buffer)
  for (let i = 0; i < values.length; i++) pixels[i] = 0xff000000 | values[i]
  canvas.getContext('2d')!.putImageData(image, 0, 0)
  return canvas
}

export function groundMaterial([lon, lat]: LonLat): GroundMaterial {
  const origin = Cartesian3.fromDegrees(lon, lat)
  const up = Ellipsoid.WGS84.geodeticSurfaceNormalCartographic(Cartographic.fromDegrees(lon, lat))
  const east = Cartesian3.normalize(Cartesian3.cross(Cartesian3.UNIT_Z, up, new Cartesian3()), new Cartesian3())
  const north = Cartesian3.cross(up, east, new Cartesian3())
  const rad = Math.PI / 180
  const boxOf = (b: Box) => new Cartesian4((b.west - lon) * rad, (b.south - lat) * rad, (b.east - b.west) * rad, (b.north - b.south) * rad)
  const clear = picture(1, 1, new Uint8ClampedArray([255]))
  const material = new Material({
    translucent: false,
    fabric: {
      uniforms: {
        evenShadows: clear, oddShadows: clear, snowCover: clear, oddShare: 0, shadowStrength: 0, snowStrength: 0, hazeStrength: 0,
        eyeAt: new Cartesian3(), eastAxis: east, northAxis: north, earth: new Cartesian3(Math.sin(lat * rad), Math.cos(lat * rad), 0),
        shadowBox: new Cartesian4(0, 0, 1, 1), snowBox: new Cartesian4(0, 0, 1, 1),
      },
      source,
    },
  })
  const { uniforms } = material
  const shown = [-1, -1] // which 10 minutes each picture is of: the even ones, the odd ones
  let sunShown: unknown = null
  let ground: Ground | null = null

  return {
    material,
    setEye: (eye) => {
      const d = Cartesian3.subtract(eye, origin, new Cartesian3())
      uniforms.eyeAt = new Cartesian3(Cartesian3.dot(d, east), Cartesian3.dot(d, north), 0)
    },
    setGround: (g) => {
      ground = g
      uniforms.shadowBox = boxOf(g)
      shown.fill(-1)
    },
    setSnow: (snow) => {
      uniforms.snowStrength = snow ? 0.88 : 0 // the photo shows through a little: its rocks, woods and paths
      if (!snow) return
      uniforms.snowBox = boxOf(snow.box)
      uniforms.snowCover = picture(snow.cols, snow.rows, snow.cover)
    },
    setHaze: (haze) => void (uniforms.hazeStrength = haze),
    setTime: (minute, sunAt, strength) => {
      if (!ground) return false
      if (sunShown !== sunAt) shown.fill(-1)
      sunShown = sunAt
      const first = Math.floor(minute / EVERY)
      let made = false
      // Going on, the picture replaced is the one with no share left, so nothing jumps
      for (const step of [first, first + 1]) {
        if (shown[step % 2] === step) continue
        shown[step % 2] = step
        const sun = sunAt(step * EVERY)
        uniforms[step % 2 ? 'oddShadows' : 'evenShadows'] = picture(ground.cols, ground.rows, castShadows(ground, sun.azimuth, sun.altitude))
        made = true
      }
      const f = minute / EVERY - first
      uniforms.oddShare = first % 2 ? 1 - f : f
      // Gone with the sun: then all is in the shade
      uniforms.shadowStrength = strength * STRENGTH * Math.min(1, Math.max(0, (sunAt(minute).altitude + 1) / 3))
      return made
    },
  }
}
