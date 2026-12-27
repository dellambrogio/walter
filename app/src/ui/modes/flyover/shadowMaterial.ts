// Draws the mountains' shadows (mountainShadows.ts) on Cesium's ground: a dark layer in the globe's own shader, from
// two pictures, the shadows at the 10 minutes before and after the clock, blended by how far it is between them.

import { Cartesian3, Cartographic, Ellipsoid } from '@cesium/core'
import { Material } from '@cesium/engine'
import { SHADOW_RGB } from '../../../layers/shadow/shadowTile'
import type { Sun } from '../../../layers/sunLight'
import { castShadows, middleOf, type Ground } from './mountainShadows'

const EVERY = 10 // minutes
const STRENGTH = 0.45
const [R, G, B] = SHADOW_RGB.map((v) => (v / 255).toFixed(3))

// A point's place in the box from its metres east and north of the middle, on the curved earth (second order: within a
// metre or so over 30 km)
const source = `
uniform sampler2D evenShadows;
uniform sampler2D oddShadows;
czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material m = czm_getDefaultMaterial(materialInput);
  vec3 fromEye = czm_inverseViewRotation * (-materialInput.positionToEyeEC);
  float e = dot(fromEye, eastAxis) + eyeAt.x;
  float n = dot(fromEye, northAxis) + eyeAt.y;
  float lonR = e / (6389000.0 * (earth.y - earth.x * n / 6372000.0));
  float latR = (n - 0.5 * 6389000.0 * earth.x * earth.y * lonR * lonR) / 6372000.0;
  vec2 at = vec2(lonR / boxSize.x, latR / boxSize.y) + 0.5;
  float inside = step(0.0, at.x) * step(at.x, 1.0) * step(0.0, at.y) * step(at.y, 1.0);
  float clear = mix(texture(evenShadows, at).r, texture(oddShadows, at).r, oddShare) * 255.0 - 128.0;
  m.diffuse = vec3(${R}, ${G}, ${B});
  m.alpha = inside * strength * (1.0 - smoothstep(-14.0, 0.0, clear));
  return m;
}`

export type ShadowMaterial = {
  material: Material
  /** The camera's place, at each move */
  setEye: (eye: Cartesian3) => void
  /** True when a new picture was made: it's on the screen a frame later */
  setTime: (minute: number, sunAt: (minute: number) => Sun) => boolean
  show: (on: boolean) => void
}

export function shadowMaterial(ground: Ground): ShadowMaterial {
  const [lon, lat] = middleOf(ground)
  const origin = Cartesian3.fromDegrees(lon, lat)
  const up = Ellipsoid.WGS84.geodeticSurfaceNormalCartographic(Cartographic.fromDegrees(lon, lat))
  const east = Cartesian3.normalize(Cartesian3.cross(Cartesian3.UNIT_Z, up, new Cartesian3()), new Cartesian3())
  const north = Cartesian3.cross(up, east, new Cartesian3())
  const rad = Math.PI / 180
  const empty = document.createElement('canvas')
  empty.width = empty.height = 1
  const context = empty.getContext('2d')!
  context.fillStyle = '#fff' // clear of any shadow
  context.fillRect(0, 0, 1, 1)
  const material = new Material({
    translucent: false,
    fabric: {
      uniforms: {
        evenShadows: empty, oddShadows: empty, oddShare: 0, strength: 0, eyeAt: new Cartesian3(), eastAxis: east, northAxis: north,
        earth: new Cartesian3(Math.sin(lat * rad), Math.cos(lat * rad), 0),
        boxSize: new Cartesian3((ground.east - ground.west) * rad, (ground.north - ground.south) * rad, 0),
      },
      source,
    },
  })
  const { uniforms } = material
  const shown = [-1, -1] // which 10 minutes each picture is of: the even ones, the odd ones
  let sunShown: unknown = null
  let on = true

  const picture = (sun: Sun) => {
    const clear = castShadows(ground, sun.azimuth, sun.altitude)
    const canvas = document.createElement('canvas') // a new one each time, as Cesium sees a change only by that
    canvas.width = ground.cols
    canvas.height = ground.rows
    const image = new ImageData(ground.cols, ground.rows)
    const pixels = new Uint32Array(image.data.buffer)
    for (let i = 0; i < clear.length; i++) pixels[i] = 0xff000000 | clear[i]
    canvas.getContext('2d')!.putImageData(image, 0, 0)
    return canvas
  }

  return {
    material,
    setEye: (eye) => {
      const d = Cartesian3.subtract(eye, origin, new Cartesian3())
      uniforms.eyeAt = new Cartesian3(Cartesian3.dot(d, east), Cartesian3.dot(d, north), 0)
    },
    setTime: (minute, sunAt) => {
      if (sunShown !== sunAt) shown.fill(-1)
      sunShown = sunAt
      const first = Math.floor(minute / EVERY)
      let made = false
      // Going on, the picture replaced is the one with no share left, so nothing jumps
      for (const step of [first, first + 1]) {
        if (shown[step % 2] === step) continue
        shown[step % 2] = step
        uniforms[step % 2 ? 'oddShadows' : 'evenShadows'] = picture(sunAt(step * EVERY))
        made = true
      }
      const f = minute / EVERY - first
      uniforms.oddShare = first % 2 ? 1 - f : f
      // Gone with the sun: then all is in the shade
      uniforms.strength = on ? STRENGTH * Math.min(1, Math.max(0, (sunAt(minute).altitude + 1) / 3)) : 0
      return made
    },
    show: (shows) => void (on = shows),
  }
}
