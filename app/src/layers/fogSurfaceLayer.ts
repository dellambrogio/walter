// A deck.gl layer for the fog and cloud-deck surfaces (fogSea.ts): one triangle mesh with an opacity at each
// vertex, which the GPU blends across each triangle, so the surface fades out smoothly at its edge. One colour for
// the whole surface. A few hundred thousand triangles take a few MB: as many separate polygons (SolidPolygonLayer)
// took hundreds and got the page killed on iPhones.

import { Layer, picking, project32, type DefaultProps, type LayerProps, type UpdateParameters } from '@deck.gl/core'
import { Model } from '@luma.gl/engine'
import type { ShaderModule } from '@luma.gl/shadertools'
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
in vec3 positions64Low;
in float alphas;

out float vAlpha;

void main(void) {
  geometry.worldPosition = positions;
  gl_Position = project_position_to_clipspace(positions, positions64Low, vec3(0.0), geometry.position);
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

out vec4 fragColor;

void main(void) {
  // eased, so the edge has no visible start or end
  float a = surface.color.a * smoothstep(0.0, 1.0, vAlpha) * layer.opacity;
  if (a < 0.004) discard;
  fragColor = vec4(surface.color.rgb, a);
  DECKGL_FILTER_COLOR(fragColor, geometry);
}
`

export type FogSurfaceLayerProps = {
  mesh: SeaMesh
  /** RGBA, 0–255 */
  color: readonly [number, number, number, number]
}

const defaultProps: DefaultProps<FogSurfaceLayerProps> = {
  mesh: { type: 'object', value: { positions: new Float64Array(0), alphas: new Float32Array(0), indices: new Uint32Array(0) }, compare: true },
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
      positions: { size: 3, type: 'float64', fp64: this.use64bitPositions(), update: (a) => (a.value = this.props.mesh.positions), noAlloc },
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

  draw() {
    const { model } = this.state
    if (!model || !this.props.mesh.indices.length) return
    const [r, g, b, a] = this.props.color
    model.shaderInputs.setProps({ surface: { color: [r / 255, g / 255, b / 255, (a ?? 255) / 255] } })
    model.draw(this.context.renderPass)
  }
}
