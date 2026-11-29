// The hiking trail graph tiles written by data/export/graph_tiles.py (format described there).

export type Tile = {
  nodeId: Int32Array
  nodeX: Int32Array // decimetres, LV95
  nodeY: Int32Array
  edgeId: Int32Array
  source: Int32Array
  target: Int32Array
  cost: Float32Array // seconds, source -> target
  reverseCost: Float32Array
  first: Uint32Array // index of each edge's first vertex in `coords` / 3; first[m] = vertex count
  coords: Int32Array // x, y, z in decimetres, all edges one after the other
  box: Int32Array // per edge: min x, min y, max x, max y (dm)
}

const MAGIC = 0x31475457 // "WTG1" read as little-endian uint32

/** Gzip-compressed or plain tile bytes (a server may already have decompressed them). */
export async function inflate(bytes: ArrayBuffer): Promise<ArrayBuffer> {
  const head = new Uint8Array(bytes, 0, 2)
  if (head[0] !== 0x1f || head[1] !== 0x8b) return bytes
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}

export function decodeTile(buffer: ArrayBuffer): Tile {
  const view = new DataView(buffer)
  if (view.getUint32(0, true) !== MAGIC) throw new Error('not a trail tile')
  const n = view.getUint32(4, true)
  const m = view.getUint32(8, true)
  const vertexBytes = view.getUint32(12, true)
  let offset = 16
  // Copy into aligned typed arrays (the header leaves them aligned, but slices keep the code simple)
  const int32 = (count: number) => {
    const out = new Int32Array(buffer.slice(offset, offset + count * 4))
    offset += count * 4
    return out
  }
  const float32 = (count: number) => {
    const out = new Float32Array(buffer.slice(offset, offset + count * 4))
    offset += count * 4
    return out
  }
  const nodeId = int32(n)
  const nodeX = int32(n)
  const nodeY = int32(n)
  const edgeId = int32(m)
  const source = int32(m)
  const target = int32(m)
  const cost = float32(m)
  const reverseCost = float32(m)
  const counts = new Uint32Array(buffer.slice(offset, offset + m * 4))
  offset += m * 4

  const first = new Uint32Array(m + 1)
  for (let e = 0; e < m; e++) first[e + 1] = first[e] + counts[e]
  const coords = new Int32Array(first[m] * 3)
  const box = new Int32Array(m * 4)
  const bytes = new Uint8Array(buffer, offset, vertexBytes)
  let pos = 0
  const next = () => {
    // zigzag LEB128 varint
    let result = 0
    let shift = 0
    let byte: number
    do {
      byte = bytes[pos++]
      result += (byte & 0x7f) * 2 ** shift
      shift += 7
    } while (byte & 0x80)
    return result % 2 ? -(result + 1) / 2 : result / 2
  }
  for (let e = 0; e < m; e++) {
    let x = 0
    let y = 0
    let z = 0
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (let v = first[e]; v < first[e + 1]; v++) {
      x += next()
      y += next()
      z += next()
      coords[v * 3] = x
      coords[v * 3 + 1] = y
      coords[v * 3 + 2] = z
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
    box.set([minX, minY, maxX, maxY], e * 4)
  }
  return { nodeId, nodeX, nodeY, edgeId, source, target, cost, reverseCost, first, coords, box }
}

/** The inverse, for tests: a tile from plain values (decimetres). */
export function encodeTile(
  nodes: { id: number; x: number; y: number }[],
  edges: { id: number; source: number; target: number; cost: number; reverseCost: number; coords: [number, number, number][] }[],
): ArrayBuffer {
  const varints: number[] = []
  const push = (v: number) => {
    let u = v < 0 ? -v * 2 - 1 : v * 2
    while (u >= 0x80) {
      varints.push((u % 0x80) | 0x80)
      u = Math.floor(u / 0x80)
    }
    varints.push(u)
  }
  for (const e of edges) {
    let prev = [0, 0, 0]
    for (const c of e.coords) {
      c.forEach((v, i) => push(v - prev[i]))
      prev = c
    }
  }
  const n = nodes.length
  const m = edges.length
  const buffer = new ArrayBuffer(16 + n * 12 + m * 24 + varints.length)
  const view = new DataView(buffer)
  view.setUint32(0, MAGIC, true)
  view.setUint32(4, n, true)
  view.setUint32(8, m, true)
  view.setUint32(12, varints.length, true)
  let offset = 16
  const write = (values: number[], float = false) => {
    for (const v of values) {
      if (float) view.setFloat32(offset, v, true)
      else view.setInt32(offset, v, true)
      offset += 4
    }
  }
  write(nodes.map((p) => p.id))
  write(nodes.map((p) => p.x))
  write(nodes.map((p) => p.y))
  write(edges.map((e) => e.id))
  write(edges.map((e) => e.source))
  write(edges.map((e) => e.target))
  write(edges.map((e) => e.cost), true)
  write(edges.map((e) => e.reverseCost), true)
  write(edges.map((e) => e.coords.length))
  new Uint8Array(buffer, offset).set(varints)
  return buffer
}
