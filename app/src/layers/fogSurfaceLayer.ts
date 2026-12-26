// A deck.gl layer for the fog and cloud-deck surfaces (fogSea.ts): one triangle mesh with an opacity at each
// vertex, which the GPU blends across each triangle, so the surface fades out smoothly at its edge. One colour for
// the whole surface. A few hundred thousand triangles take a few MB: as many separate polygons (SolidPolygonLayer)
// took hundreds and got the page killed on iPhones. Positions in 32 bits, as offsets from the mesh's origin
// (LNGLAT_OFFSETS): the noise works on those offsets too, the same for the fog and the deck (same grid, same origin).

import { Layer, picking, project32, type DefaultProps, type LayerProps, type UpdateParameters } from '@deck.gl/core'
import { Model } from '@luma.gl/engine'
import type { ShaderModule } from '@luma.gl/shaders'
import type { SeaMesh } from './fogSea'

type SurfaceUniforms = { color: [number, number, number, number] }

const uniformBlock = `\
layout(std140) uniform surfaceUniforms {
  vec4 color;
} surface;
`

const surfaceUniforms = {
  name: 'surface',
  vs: uniformBlock,
  fs: uniformBlock,
  uniformTypes: { color: 'vec4<f32>' },
} as const satisfies ShaderModule<SurfaceUniforms>

const vs = `\
#version 300 es
#define SHADER_NAME fog-surface-layer-vertex-shader

in vec3 positions;
in float alphas;

out float vAlpha;
out vec2 vLonLat;

void main(void) {
  geometry.worldPosition = positions;
  vLonLat = positions.xy;
  gl_Position = project_position_to_clipspace(positions, vec3(0.0), vec3(0.0), geometry.position);
  DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
  vAlpha = alphas;
  vec4 color = vec4(0.0);
  DECKGL_FILTER_COLOR(color, geometry);
}
`

const fs = `\
#version 300 es
#define SHADER_NAME fog-surface-layer-fragment-shader

precision highp float;

in float vAlpha;
in vec2 vLonLat;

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
  vec2 p = vec2(vLonLat.x * 0.68, vLonLat.y);
  float n = 0.5 * noise(p * 4.0) + 0.3 * noise(p * 11.0 + 5.3) + 0.2 * noise(p * 33.0 + 9.1);
  // the edge, wavy: the grid's 1 km steps hidden in the clouds' own shapes, eased so it has no visible start or end
  float a = surface.color.a * smoothstep(0.2, 0.8, vAlpha + 0.7 * (n - 0.5)) * layer.opacity;
  if (a < 0.004) discard;
  fragColor = vec4(surface.color.rgb * (0.92 + 0.08 * n), a);
  DECKGL_FILTER_COLOR(fragColor, geometry);
}
`

export type FogSurfaceLayerProps = {
  mesh: SeaMesh
  /** RGBA, 0–255 */
  color: readonly [number, number, number, number]
}

const defaultProps: DefaultProps<FogSurfaceLayerProps> = {
  mesh: { type: 'object', value: { origin: [0, 0], positions: new Float32Array(0), alphas: new Float32Array(0), indices: new Uint32Array(0) }, compare: true },
  color: { type: 'color', value: [255, 255, 255, 255] },
}

export class FogSurfaceLayer extends Layer<FogSurfaceLayerProps & LayerProps> {
  static layerName = 'FogSurfaceLayer'
  static defaultProps = defaultProps

  declare state: { model?: Model }

  getShaders() {
    return super.getShaders({ vs, fs, modules: [project32, picking, surfaceUniforms] })
  }

  initializeState() {
    const attributeManager = this.getAttributeManager()!
    attributeManager.remove(['instancePickingColors'])
    const noAlloc = true
    attributeManager.add({
      indices: { size: 1, isIndexed: true, update: (a) => (a.value = this.props.mesh.indices), noAlloc },
      positions: { size: 3, update: (a) => (a.value = this.props.mesh.positions), noAlloc },
      alphas: { size: 1, update: (a) => (a.value = this.props.mesh.alphas), noAlloc },
    })
  }

  updateState({ props, oldProps, changeFlags }: UpdateParameters<this>) {
    const attributeManager = this.getAttributeManager()!
    if (changeFlags.extensionsChanged) {
      this.state.model?.destroy()
      this.state.model = new Model(this.context.device, {
        ...this.getShaders(),
        id: this.props.id,
        bufferLayout: attributeManager.getBufferLayouts(),
        topology: 'triangle-list',
        isInstanced: false,
      })
      attributeManager.invalidateAll()
    }
    if (props.mesh !== oldProps.mesh) {
      attributeManager.invalidateAll()
      this.state.model?.setVertexCount(props.mesh.indices.length)
    }
  }

  draw(opts: Parameters<Layer['draw']>[0]) {
    const { model } = this.state
    if (!model || !this.props.mesh.indices.length) return
    const [r, g, b, a] = this.props.color
    model.shaderInputs.setProps({ surface: { color: [r / 255, g / 255, b / 255, (a ?? 255) / 255] } })
    // deck.gl 10 hands the blending, depth and culling over here: without them the model draws with none of them
    model.draw(this.context.renderPass, this.getModelDrawOptions(model, opts))
  }
}
