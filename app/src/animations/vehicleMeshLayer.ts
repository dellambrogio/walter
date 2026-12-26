// Custom deck.gl layer for the animated 3D miniature vehicles, lifts, hikers and cross-country skiers.
// Drawn interleaved inside MapLibre's WebGL context (via deckShared's shared MapLibreOverlay) with real 3D depth
// testing so mountains occlude vehicles, directional + hemisphere lighting, LNGLAT_OFFSETS + project_size(meters)
// for jitter-free placement up to zoom 20, and reusable GPU buffers that grow geometrically as vertex counts change.

import { Layer, picking, project32, type DefaultProps, type LayerProps, type UpdateParameters } from '@deck.gl/core'
import { Model } from '@luma.gl/engine'
import { EMPTY_SCENE, type VehicleScene } from './vehicleMeshes'

const vs = `\
#version 300 es
#define SHADER_NAME vehicle-mesh-layer-vertex-shader

in vec3 anchors;
in vec3 offsets;
in vec3 normals;
in vec4 colors;

out vec3 vNormal;
out vec4 vColor;

void main(void) {
  geometry.worldPosition = anchors;
  vec3 offsetCommon = project_size(offsets);
  gl_Position = project_position_to_clipspace(anchors, vec3(0.0), offsetCommon, geometry.position);
  DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
  vNormal = normals;
  vColor = colors;
  vec4 color = colors;
  DECKGL_FILTER_COLOR(color, geometry);
}
`

const fs = `\
#version 300 es
#define SHADER_NAME vehicle-mesh-layer-fragment-shader

precision highp float;

in vec3 vNormal;
in vec4 vColor;

out vec4 fragColor;

// Pre-normalized directional vectors (saves 4 normalize() calls per fragment)
const vec3 SUN_DIR = vec3(-0.42117, -0.52145, 0.74206);
const vec3 RIM_DIR = vec3(0.68041, 0.68041, 0.27217);
const vec3 HALF_VEC = vec3(-0.22274, -0.56217, 0.79647);

void main(void) {
  if (vColor.a < 0.01) discard;
  vec3 n = normalize(vNormal);
  // Warm alpine sunlight from the south-west + soft sky/ground hemisphere + subtle opposite rim bounce
  float ndotl = max(dot(n, SUN_DIR), 0.0);
  float rim = max(dot(n, RIM_DIR), 0.0) * 0.14;
  float spec = pow(max(dot(n, HALF_VEC), 0.0), 22.0) * 0.16;
  float hemi = n.z * 0.5 + 0.5;
  vec3 ambient = mix(vec3(0.44, 0.48, 0.56), vec3(0.68, 0.74, 0.82), hemi);
  vec3 light = ambient + vec3(0.56, 0.54, 0.48) * ndotl + vec3(0.75, 0.85, 1.0) * rim;
  vec3 rgb = min(vColor.rgb * light + vec3(1.0, 0.98, 0.92) * spec, vec3(1.0));
  fragColor = vec4(rgb, vColor.a * layer.opacity);
  DECKGL_FILTER_COLOR(fragColor, geometry);
}
`

export type VehicleMeshLayerProps = {
  scene: VehicleScene
}

const defaultProps: DefaultProps<VehicleMeshLayerProps> = {
  scene: { type: 'object', value: EMPTY_SCENE, compare: true },
}

const BUFFER_LAYOUT = [
  { name: 'anchors', format: 'float32x3' as const },
  { name: 'offsets', format: 'float32x3' as const },
  { name: 'normals', format: 'float32x3' as const },
  { name: 'colors', format: 'float32x4' as const },
]

type GpuBuffer = ReturnType<Layer['context']['device']['createBuffer']>
type VehicleBuffers = { anchors: GpuBuffer; offsets: GpuBuffer; normals: GpuBuffer; colors: GpuBuffer; capacity: number }

export class VehicleMeshLayer extends Layer<VehicleMeshLayerProps & LayerProps> {
  static layerName = 'VehicleMeshLayer'
  static defaultProps = defaultProps

  declare state: { model?: Model; buffers?: VehicleBuffers }

  getShaders() {
    return super.getShaders({ vs, fs, modules: [project32, picking] })
  }

  initializeState() {
    this.getAttributeManager()?.remove(['instancePickingColors'])
  }

  private destroyBuffers() {
    const b = this.state.buffers
    if (!b) return
    b.anchors.destroy()
    b.offsets.destroy()
    b.normals.destroy()
    b.colors.destroy()
    this.state.buffers = undefined
  }

  private upload(scene: VehicleScene) {
    const model = this.state.model
    if (!model) return
    const count = scene.vertexCount
    if (count === 0) {
      model.setVertexCount(0)
      return
    }
    let b = this.state.buffers
    if (!b || count > b.capacity) {
      const capacity = Math.max(count, b ? b.capacity * 2 : 0, 2048)
      this.destroyBuffers()
      const device = this.context.device
      b = {
        capacity,
        anchors: device.createBuffer({ byteLength: capacity * 3 * 4 }),
        offsets: device.createBuffer({ byteLength: capacity * 3 * 4 }),
        normals: device.createBuffer({ byteLength: capacity * 3 * 4 }),
        colors: device.createBuffer({ byteLength: capacity * 4 * 4 }),
      }
      this.state.buffers = b
      model.setAttributes({ anchors: b.anchors, offsets: b.offsets, normals: b.normals, colors: b.colors })
    }
    // Only the vertices in use: the scene's arrays are a reused pool and may be longer
    b.anchors.write(scene.anchors.subarray(0, count * 3))
    b.offsets.write(scene.offsets.subarray(0, count * 3))
    b.normals.write(scene.normals.subarray(0, count * 3))
    b.colors.write(scene.colors.subarray(0, count * 4))
    model.setVertexCount(count)
  }

  updateState({ props, oldProps, changeFlags }: UpdateParameters<this>) {
    if (changeFlags.extensionsChanged || !this.state.model) {
      this.state.model?.destroy()
      this.destroyBuffers()
      this.state.model = new Model(this.context.device, {
        ...this.getShaders(),
        id: this.props.id,
        bufferLayout: BUFFER_LAYOUT,
        topology: 'triangle-list',
        isInstanced: false,
      })
      this.upload(props.scene)
      return
    }
    if (props.scene.version !== oldProps.scene.version) {
      this.upload(props.scene)
    }
  }

  finalizeState(context: Layer['context']) {
    this.destroyBuffers()
    super.finalizeState(context)
  }

  draw(opts: Parameters<Layer['draw']>[0]) {
    const { model } = this.state
    if (!model || !this.props.scene.vertexCount) return
    // deck.gl 10 hands the blending, depth and culling over here: without them the model draws with none of them
    model.draw(this.context.renderPass, this.getModelDrawOptions(model, opts))
  }
}
