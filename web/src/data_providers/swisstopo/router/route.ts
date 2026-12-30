// Routing on the swissTLM3D hiking trails in the browser: snap clicked points to the nearest point of a trail (or of a
// street, near the points: from a station or a door in town to the trails) and join them with the quickest walk.
// Rules from the former pgRouting endpoint (the API's trails.py, now removed): points within MAX_SNAP_M, directed
// walking-time costs (DIN 33466 both ways), the search limited to the waypoints' box plus a margin, wider when that
// finds nothing. The streets cost more (graph_tiles.py), so the routes keep to the trails where they go the same way.

import { round, toLv95, toWgs84, type LonLat } from '../geo'
import { decodeTile, inflate, type Tile } from './tiles'
import type { TrailRoute } from '../types'

export const MAX_SNAP_M = 1000
export const STREET_RADIUS_M = 1000 // the street tiles loaded around each point of a hike
const JUNCTION_SNAP_M = 1 // a point this close to the end of an edge is its junction
export const MARGINS_M = [3000, 20000]
export const PROFILE_STEP_M = 25
// Following a given line (a SchweizMobil stage): through the junctions within ALONG_SNAP_M of a point every
// ALONG_STEP_M; then only those kept that the plain router needs to walk the same way (as it will once edited)
export const ALONG_STEP_M = 50
export const ALONG_SNAP_M = 30
const ALONG_LOCAL_SLACK_M = 5
const ALONG_END_SNAP_M = 60 // an end a little off the trails still starts at its junction
// A leg longer than ALONG_DETOUR_FACTOR times the line between its junctions plus ALONG_DETOUR_M is a detour
const ALONG_DETOUR_FACTOR = 1.5
const ALONG_DETOUR_M = 200
const ALONG_DETOUR_ROUNDS = 10
// …and the trails away from it (more than about ALONG_NEAR_CELLS cells of ALONG_CELL_M) cost up to OFF_LINE_FACTOR
// times more, so where two trails join the same junctions the one on the line wins
const ALONG_CELL_M = 25
const ALONG_NEAR_CELLS = 2
const OFF_LINE_FACTOR = 5
// A copy that leaves the line, or leaves out more of it than this, is another hike (the line leaves the trails)
export const ALONG_MIN_SHARE = 0.8
const LONG_EDGE_M = 2000 // edges belong to their source's cell: load this much more to catch long ones
// Walking costs at least 0.9 s per metre (4 km/h on the flat); a bit less keeps A* exact despite rounding
const MIN_S_PER_DM = 0.089

/** A routed hike: see TrailRoute */
export type Route = TrailRoute

/** The tiles of the streets (and the pieces cut from them), so a route can tell how much of it is on streets */
const STREETS = new WeakSet<Tile>()

/** Why there's no route, and the point that can't be reached (its index), where one can be told */
export class RouteError extends Error {
  point?: number
  constructor(message: string, point?: number) {
    super(message)
    this.point = point
  }
}

type Index = { version: number; cell_m: number; cells: [number, number][] }
export type TileSource = { index: () => Promise<Index>; tile: (cx: number, cy: number) => Promise<ArrayBuffer> }

/** DIN 33466: 4 km/h on the flat, 300 m/h up, 500 m/h down; the smaller part counts half. */
export function hikingHours(km: number, ascent: number, descent: number): number {
  const flat = km / 4
  const climb = ascent / 300 + descent / 500
  return Math.max(flat, climb) + Math.min(flat, climb) / 2
}

/** Distance, height gained and lost, time and profile of a line in LV95 metres with heights. */
export function summarize(waypoints: LonLat[], lv95: [number, number, number][], geometry: Route['geometry'], streetM = 0): Route {
  const dist = [0]
  let ascent = 0
  let descent = 0
  for (let i = 1; i < lv95.length; i++) {
    const [x1, y1, z1] = lv95[i - 1]
    const [x2, y2, z2] = lv95[i]
    dist.push(dist[i - 1] + Math.hypot(x2 - x1, y2 - y1))
    ascent += Math.max(z2 - z1, 0)
    descent += Math.max(z1 - z2, 0)
  }
  const km = dist[dist.length - 1] / 1000
  const lons = geometry.coordinates.map((c) => c[0])
  const lats = geometry.coordinates.map((c) => c[1])
  return {
    waypoints,
    geometry,
    km: round(km, 2),
    street_km: round(streetM / 1000, 2),
    ascent: Math.round(ascent),
    descent: Math.round(descent),
    time_h: round(hikingHours(km, ascent, descent), 2),
    bbox: [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)],
    profile: { step_m: PROFILE_STEP_M, elevations: resample(dist, lv95.map((c) => c[2])) },
  }
}

/** Heights every PROFILE_STEP_M along the line, plus the end point. */
export function resample(dist: number[], z: number[]): number[] {
  const out: number[] = []
  const total = dist[dist.length - 1]
  let i = 0
  for (let k = 0; k <= Math.floor(total / PROFILE_STEP_M); k++) {
    const d = k * PROFILE_STEP_M
    while (i < dist.length - 2 && dist[i + 1] < d) i++
    const span = dist[i + 1] - dist[i]
    const t = span ? (d - dist[i]) / span : 0
    out.push(Math.round(z[i] + t * (z[i + 1] - z[i])))
  }
  if (total % PROFILE_STEP_M) out.push(Math.round(z[z.length - 1]))
  return out
}

/** A min-heap of (priority, value) pairs. */
class Heap {
  private keys: number[] = []
  private values: number[] = []
  get size() {
    return this.keys.length
  }
  push(key: number, value: number) {
    const { keys, values } = this
    let i = keys.length
    keys.push(key)
    values.push(value)
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (keys[parent] <= key) break
      keys[i] = keys[parent]
      values[i] = values[parent]
      i = parent
    }
    keys[i] = key
    values[i] = value
  }
  pop(): number {
    const { keys, values } = this
    const top = values[0]
    const lastKey = keys.pop()!
    const lastValue = values.pop()!
    if (keys.length) {
      let i = 0
      for (;;) {
        let child = 2 * i + 1
        if (child >= keys.length) break
        if (child + 1 < keys.length && keys[child + 1] < keys[child]) child++
        if (keys[child] >= lastKey) break
        keys[i] = keys[child]
        values[i] = values[child]
        i = child
      }
      keys[i] = lastKey
      values[i] = lastValue
    }
    return top
  }
}

type EdgeRef = { tile: Tile; e: number }
type Step = { slot: number; forward: boolean } // an edge of a path and which way it's walked
// A point on an edge, between its vertices v and v + 1 (indices in the tile's vertices), t of the way, at height z (dm)
type OnEdge = { tile: Tile; e: number; v: number; t: number; z: number }
// dm; a point snapped onto an edge (on) has an id of its own, below 0, and the edge is cut there while routing
type Junction = { id: number; x: number; y: number; on?: OnEdge }
type Box = [west: number, south: number, east: number, north: number] // dm

/** The cells (ALONG_CELL_M, LV95) within about ALONG_NEAR_CELLS of a line, as "x_y" keys. */
function nearCells(xy: [number, number][]): Set<string> {
  const near = new Set<string>()
  const mark = ([x, y]: [number, number]) => {
    const cx = Math.floor(x / ALONG_CELL_M)
    const cy = Math.floor(y / ALONG_CELL_M)
    for (let dx = -ALONG_NEAR_CELLS; dx <= ALONG_NEAR_CELLS; dx++) {
      for (let dy = -ALONG_NEAR_CELLS; dy <= ALONG_NEAR_CELLS; dy++) near.add(`${cx + dx}_${cy + dy}`)
    }
  }
  for (let i = 1; i < xy.length; i++) {
    const [[x1, y1], [x2, y2]] = [xy[i - 1], xy[i]]
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (ALONG_CELL_M / 2)))
    for (let k = 0; k <= n; k++) mark([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n])
  }
  return near
}

/** The share of a line's length (LV95 metres) that lies in the cells of `near`. */
export function shareNear(xy: [number, number][], near: Set<string>): number {
  let total = 0
  let inside = 0
  for (let i = 1; i < xy.length; i++) {
    const [[x1, y1], [x2, y2]] = [xy[i - 1], xy[i]]
    const length = Math.hypot(x2 - x1, y2 - y1)
    const n = Math.max(1, Math.ceil(length / (ALONG_CELL_M / 2)))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      if (near.has(`${Math.floor((x1 + (x2 - x1) * t) / ALONG_CELL_M)}_${Math.floor((y1 + (y2 - y1) * t) / ALONG_CELL_M)}`)) inside += length / n
    }
    total += length
  }
  return total ? inside / total : 1
}

/** The length of a path in metres. */
function legMetres(steps: Step[], graph: Graph): number {
  let dm = 0
  for (const { slot } of steps) {
    const { tile, e } = graph.edges[slot]
    for (let v = tile.first[e] + 1; v < tile.first[e + 1]; v++) {
      dm += Math.hypot(tile.coords[v * 3] - tile.coords[v * 3 - 3], tile.coords[v * 3 + 1] - tile.coords[v * 3 - 2])
    }
  }
  return dm / 10
}

/** How much more an edge costs by the share of its length away from the line (1 on it, OFF_LINE_FACTOR off it). */
function offLineFactor(tile: Tile, e: number, near: Set<string>): number {
  const cell = ALONG_CELL_M * 10 // dm
  let total = 0
  let off = 0
  for (let v = tile.first[e] + 1; v < tile.first[e + 1]; v++) {
    const [x1, y1, x2, y2] = [tile.coords[v * 3 - 3], tile.coords[v * 3 - 2], tile.coords[v * 3], tile.coords[v * 3 + 1]]
    const length = Math.hypot(x2 - x1, y2 - y1)
    const n = Math.max(1, Math.ceil(length / (cell / 2)))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n // the middle of each piece
      if (!near.has(`${Math.floor((x1 + (x2 - x1) * t) / cell)}_${Math.floor((y1 + (y2 - y1) * t) / cell)}`)) off += length / n
    }
    total += length
  }
  return total ? 1 + ((OFF_LINE_FACTOR - 1) * off) / total : 1
}

/** A tile of one edge (a piece of one), for an edge cut where a point was snapped onto it. */
function oneEdge(of: Tile, e: number, source: number, target: number, share: number, line: number[][]): Tile {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of line) [minX, minY, maxX, maxY] = [Math.min(minX, x), Math.min(minY, y), Math.max(maxX, x), Math.max(maxY, y)]
  const part = (cost: number) => (cost < 0 ? cost : cost * share) // no way in that direction stays so
  const piece: Tile = {
    nodeId: new Int32Array(0),
    nodeX: new Int32Array(0),
    nodeY: new Int32Array(0),
    edgeId: Int32Array.of(of.edgeId[e]),
    source: Int32Array.of(source),
    target: Int32Array.of(target),
    cost: Float32Array.of(part(of.cost[e])),
    reverseCost: Float32Array.of(part(of.reverseCost[e])),
    first: Uint32Array.of(0, line.length),
    coords: Int32Array.from(line.flat()),
    box: Int32Array.of(minX, minY, maxX, maxY),
  }
  if (STREETS.has(of)) STREETS.add(piece)
  return piece
}

/** An edge cut at the points snapped onto it, as pieces from junction to point to point to junction; each costs
 *  its share of the edge's length. */
function pieces(tile: Tile, e: number, cuts: Junction[]): Tile[] {
  const [a, b] = [tile.first[e], tile.first[e + 1]]
  const vertex = (v: number) => [tile.coords[v * 3], tile.coords[v * 3 + 1], tile.coords[v * 3 + 2]]
  const metres = (line: number[][]) => line.slice(1).reduce((sum, [x, y], k) => sum + Math.hypot(x - line[k][0], y - line[k][1]), 0)
  const lines: { from: number; to: number; line: number[][] }[] = []
  let from = tile.source[e]
  let line = [vertex(a)]
  let next = a + 1
  for (const cut of [...cuts].sort((p, q) => p.on!.v - q.on!.v || p.on!.t - q.on!.t)) {
    while (next <= cut.on!.v) line.push(vertex(next++))
    const point = [cut.x, cut.y, cut.on!.z]
    line.push(point)
    lines.push({ from, to: cut.id, line })
    from = cut.id
    line = [point]
  }
  while (next < b) line.push(vertex(next++))
  lines.push({ from, to: tile.target[e], line })
  const total = lines.reduce((sum, l) => sum + metres(l.line), 0)
  return lines.map((l) => oneEdge(tile, e, l.from, l.to, total ? metres(l.line) / total : 1 / lines.length, l.line))
}

/** The graph inside one search box: adjacency by junction id. */
class Graph {
  // per junction: outgoing [edge slot, other junction, cost]; edge slots index `edges`
  readonly out = new Map<number, number[]>()
  readonly edges: EdgeRef[] = []
  readonly nodes = new Map<number, [number, number]>() // junction id -> x, y (dm)

  /** near: the cells along a line to follow; edges away from it cost more. cuts: points on edges, which become
   *  junctions there (the edge in pieces) */
  constructor(tiles: Tile[], box: [number, number, number, number], near?: Set<string>, cuts: Junction[] = []) {
    const [west, south, east, north] = box
    const cutsOf = new Map<Tile, Map<number, Junction[]>>()
    for (const cut of cuts) {
      if (!cut.on) continue
      this.nodes.set(cut.id, [cut.x, cut.y])
      let edges = cutsOf.get(cut.on.tile)
      if (!edges) cutsOf.set(cut.on.tile, (edges = new Map()))
      edges.set(cut.on.e, [...(edges.get(cut.on.e) ?? []), cut])
    }
    for (const tile of tiles) {
      for (let i = 0; i < tile.nodeId.length; i++) this.nodes.set(tile.nodeId[i], [tile.nodeX[i], tile.nodeY[i]])
      for (let e = 0; e < tile.edgeId.length; e++) {
        const here = cutsOf.get(tile)?.get(e)
        if (here) {
          for (const piece of pieces(tile, e, here)) this.add(piece, 0, near)
          continue
        }
        const b = e * 4
        // like pgRouting's `geom && envelope`: the edge's box overlaps the search box
        if (tile.box[b] > east || tile.box[b + 2] < west || tile.box[b + 1] > north || tile.box[b + 3] < south) continue
        this.add(tile, e, near)
      }
    }
  }

  private add(tile: Tile, e: number, near?: Set<string>) {
    const slot = this.edges.length
    this.edges.push({ tile, e })
    const factor = near ? offLineFactor(tile, e, near) : 1
    this.link(tile.source[e], slot, tile.target[e], tile.cost[e] * factor) // a negative cost stays negative
    this.link(tile.target[e], slot, tile.source[e], tile.reverseCost[e] * factor)
  }

  private link(from: number, slot: number, to: number, cost: number) {
    if (cost < 0) return // pgRouting: a negative cost means no way in that direction
    let list = this.out.get(from)
    if (!list) this.out.set(from, (list = []))
    list.push(slot, to, cost)
  }

  /** How many junctions a walk from `start` gets to. */
  reach(start: number): number {
    const seen = new Set([start])
    for (const node of seen) { // grows as it goes
      const list = this.out.get(node) ?? []
      for (let i = 1; i < list.length; i += 3) seen.add(list[i])
    }
    return seen.size
  }

  /** The quickest path from `start` to `goal` as edge slots with their direction, or null. */
  path(start: number, goal: number): Step[] | null {
    const goalXY = this.nodes.get(goal)
    if (!goalXY) return null
    const h = (node: number) => {
      const p = this.nodes.get(node)
      return p ? Math.hypot(p[0] - goalXY[0], p[1] - goalXY[1]) * MIN_S_PER_DM : 0
    }
    const best = new Map<number, number>([[start, 0]])
    const via = new Map<number, number>() // junction -> edge slot it was reached by
    const from = new Map<number, number>() // junction -> previous junction
    const done = new Set<number>()
    const heap = new Heap()
    heap.push(h(start), start)
    while (heap.size) {
      const node = heap.pop()
      if (done.has(node)) continue
      if (node === goal) break
      done.add(node)
      const g = best.get(node)!
      const list = this.out.get(node)
      if (!list) continue
      for (let i = 0; i < list.length; i += 3) {
        const next = list[i + 1]
        const cost = g + list[i + 2]
        if (cost < (best.get(next) ?? Infinity)) {
          best.set(next, cost)
          via.set(next, list[i])
          from.set(next, node)
          heap.push(cost + h(next), next)
        }
      }
    }
    if (start !== goal && !via.has(goal)) return null
    const steps: Step[] = []
    for (let node = goal; node !== start; node = from.get(node)!) {
      const slot = via.get(node)!
      const { tile, e } = this.edges[slot]
      steps.push({ slot, forward: tile.target[e] === node })
    }
    return steps.reverse()
  }
}

/** The point t of the way from vertex v to v + 1 of an edge: its junction at an end, else a point on it, with this id. */
function junctionAt(tile: Tile, e: number, v: number, t: number, id: number): Junction {
  const c = tile.coords
  const at = (k: number) => c[v * 3 + k] + t * (c[v * 3 + 3 + k] - c[v * 3 + k])
  const [px, py] = [Math.round(at(0)), Math.round(at(1))]
  const [a, z] = [tile.first[e], tile.first[e + 1] - 1]
  if (Math.hypot(px - c[a * 3], py - c[a * 3 + 1]) <= JUNCTION_SNAP_M * 10) return { id: tile.source[e], x: c[a * 3], y: c[a * 3 + 1] }
  if (Math.hypot(px - c[z * 3], py - c[z * 3 + 1]) <= JUNCTION_SNAP_M * 10) return { id: tile.target[e], x: c[z * 3], y: c[z * 3 + 1] }
  return { id, x: px, y: py, on: { tile, e, v, t, z: Math.round(at(2)) } }
}

/** The points without those at the same place as the one before, as indices. */
function distinct(points: Junction[]): number[] {
  const kept: number[] = []
  for (const [i, p] of points.entries()) {
    const last = kept.length ? points[kept[kept.length - 1]] : null
    if (!last || (last.id !== p.id && (last.x !== p.x || last.y !== p.y))) kept.push(i)
  }
  return kept
}

/** Which edges join: tells an edge's network, by one of its junctions (undefined: an edge of none of these tiles). */
function networks(tiles: Set<Tile>): (tile: Tile, e: number) => number | undefined {
  const parent = new Map<number, number>()
  const root = (id: number): number => {
    let top = id
    for (let up = parent.get(top); up !== undefined && up !== top; up = parent.get(top)) top = up
    while (id !== top) {
      const up = parent.get(id) ?? top
      parent.set(id, top)
      id = up
    }
    return top
  }
  for (const tile of tiles) {
    for (let e = 0; e < tile.edgeId.length; e++) parent.set(root(tile.source[e]), root(tile.target[e]))
  }
  return (tile, e) => (tiles.has(tile) ? root(tile.source[e]) : undefined)
}

/** One set of tiles (the trails or the streets), loaded as needed and kept. */
class TileSet {
  private index: Promise<{ cell_m: number; known: Set<string> }> | null = null
  private cells = new Map<string, Promise<Tile | null>>()
  private readonly source: TileSource
  private readonly streets: boolean
  constructor(source: TileSource, streets = false) {
    this.source = source
    this.streets = streets
  }

  async cellsIn([west, south, east, north]: [number, number, number, number]): Promise<Tile[]> {
    if (!this.index) {
      const index = this.source.index().then((i) => ({ cell_m: i.cell_m, known: new Set(i.cells.map(([x, y]) => `${x}_${y}`)) }))
      index.catch(() => (this.index = null)) // try again next time
      this.index = index
    }
    const { cell_m, known } = await this.index
    const size = cell_m * 10 // dm
    const wanted: Promise<Tile | null>[] = []
    for (let cx = Math.floor(west / size); cx <= Math.floor(east / size); cx++) {
      for (let cy = Math.floor(south / size); cy <= Math.floor(north / size); cy++) {
        const key = `${cx}_${cy}`
        if (!known.has(key)) continue
        let tile = this.cells.get(key)
        if (!tile) {
          tile = this.source.tile(cx, cy).then(inflate).then(decodeTile).then((t) => (this.streets && STREETS.add(t), t))
          tile.catch(() => this.cells.delete(key)) // try again next time
          this.cells.set(key, tile)
        }
        wanted.push(tile)
      }
    }
    return (await Promise.all(wanted)).filter((t): t is Tile => t !== null)
  }
}

export class Router {
  private readonly trails: TileSet
  private readonly streets: TileSet | null
  /** trails: the hiking network; streets: the other paths and roads, used around the points of a hike */
  constructor(trails: TileSource, streets?: TileSource) {
    this.trails = new TileSet(trails)
    this.streets = streets ? new TileSet(streets, true) : null
  }

  private cellsIn(box: Box): Promise<Tile[]> {
    return this.trails.cellsIn(box)
  }

  /** The street tiles within STREET_RADIUS_M of the points (dm). */
  private async streetsAround(points: [number, number][]): Promise<Tile[]> {
    if (!this.streets) return []
    const r = STREET_RADIUS_M * 10
    try {
      const found = await Promise.all(points.map(([x, y]) => this.streets!.cellsIn([x - r, y - r, x + r, y + r])))
      return [...new Set(found.flat())]
    } catch {
      return [] // no streets (an older bundle, or they don't load): the trails alone
    }
  }

  /** The nearest point of a trail or street within MAX_SNAP_M of a point (dm), or null: at the end of an edge its
   *  junction, else a point on the edge, with this id */
  private async nearest(point: [number, number], id: number): Promise<Junction | null> {
    return (await this.nearestOfEach(point, id, () => 0)).get(0)?.junction ?? null
  }

  /** The same for each network, and how far it is (dm): networkOf tells an edge's (undefined: not on that edge) */
  private async nearestOfEach(
    [x, y]: [number, number],
    id: number,
    networkOf: (tile: Tile, e: number) => number | undefined,
  ): Promise<Map<number, { junction: Junction; d: number }>> {
    const r = MAX_SNAP_M * 10
    const extra = LONG_EDGE_M * 10
    const tiles = [...(await this.cellsIn([x - r - extra, y - r - extra, x + r + extra, y + r + extra])), ...(await this.streetsAround([[x, y]]))]
    const best = new Map<number, { tile: Tile; e: number; v: number; t: number; d: number }>()
    for (const tile of tiles) {
      const c = tile.coords
      for (let e = 0; e < tile.edgeId.length; e++) {
        const b = e * 4
        if (tile.box[b] > x + r || tile.box[b + 2] < x - r || tile.box[b + 1] > y + r || tile.box[b + 3] < y - r) continue
        const network = networkOf(tile, e)
        if (network === undefined) continue
        let bestD = best.get(network)?.d ?? r
        if (tile.box[b] > x + bestD || tile.box[b + 2] < x - bestD || tile.box[b + 1] > y + bestD || tile.box[b + 3] < y - bestD) continue
        for (let v = tile.first[e]; v < tile.first[e + 1] - 1; v++) {
          const [x1, y1, dx, dy] = [c[v * 3], c[v * 3 + 1], c[v * 3 + 3] - c[v * 3], c[v * 3 + 4] - c[v * 3 + 1]]
          const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)))
          const d = Math.hypot(x - x1 - t * dx, y - y1 - t * dy)
          if (d >= bestD) continue
          best.set(network, { tile, e, v, t, d })
          bestD = d
        }
      }
    }
    return new Map([...best].map(([network, { tile, e, v, t, d }]) => [network, { junction: junctionAt(tile, e, v, t, id), d }]))
  }

  /** The points on the one network of trails and streets that comes within MAX_SNAP_M of them all, the nearest to
   *  them; null without one. For points of which one is nearest to a piece that joins nothing. */
  private async onOneNetwork(points: [number, number][], margin: number): Promise<Junction[] | null> {
    const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])]
    const m = margin * 10
    const box: Box = [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m]
    const networkOf = networks(new Set([...(await this.cellsIn(box)), ...(await this.streetsAround(points))]))
    const near = await Promise.all(points.map((point, i) => this.nearestOfEach(point, -1 - i, networkOf)))
    let best: Junction[] | null = null
    let bestD = Infinity
    for (const network of near[0].keys()) {
      const found = near.map((n) => n.get(network))
      if (!found.every((f) => f !== undefined)) continue
      const d = found.reduce((sum, f) => sum + f.d, 0)
      if (d < bestD) [best, bestD] = [found.map((f) => f.junction), d]
    }
    return best
  }

  /** The nearest junction of the trails within maxM of a point (dm), or null. */
  private async snap([x, y]: [number, number], maxM = MAX_SNAP_M, accept?: (j: Junction) => boolean): Promise<Junction | null> {
    const r = maxM * 10
    let best: Junction | null = null
    let bestD = r
    for (const tile of await this.cellsIn([x - r, y - r, x + r, y + r])) {
      for (let i = 0; i < tile.nodeId.length; i++) {
        const d = Math.hypot(tile.nodeX[i] - x, tile.nodeY[i] - y)
        if (d > bestD) continue
        const junction = { id: tile.nodeId[i], x: tile.nodeX[i], y: tile.nodeY[i] }
        if (accept && !accept(junction)) continue
        bestD = d
        best = junction
      }
    }
    return best
  }

  async route(waypoints: LonLat[]): Promise<Route> {
    const points = waypoints.map((point): [number, number] => {
      const [x, y] = toLv95(point)
      return [x * 10, y * 10]
    })
    const nearest: Junction[] = []
    for (const [i, point] of points.entries()) {
      const node = await this.nearest(point, -1 - i)
      if (!node) throw new RouteError(`Point ${i + 1} is more than ${MAX_SNAP_M} m from a path`, i)
      nearest.push(node)
    }
    const from = distinct(nearest)
    if (from.length < 2) throw new RouteError('The points snap to the same place on the trails', waypoints.length - 1)
    try {
      return await this.connect(from.map((i) => nearest[i]))
    } catch (e) {
      if (!(e instanceof RouteError) || e.point === undefined) throw e
      // A point nearest to a piece of trail or street that joins nothing: on the paths near them all instead
      for (const margin of MARGINS_M) {
        const joined = await this.onOneNetwork(points, margin)
        const kept = joined ? distinct(joined) : []
        if (!joined || kept.length < 2) continue
        try {
          return await this.connect(kept.map((i) => joined[i]))
        } catch (again) {
          if (!(again instanceof RouteError)) throw again
        }
      }
      const i = from[e.point]
      throw new RouteError(`No path leads to point ${i + 1}`, i)
    }
  }

  /** The trails along a line (a SchweizMobil stage): through the junctions on it, in its order. Its ends may lie off
   *  the trails (at a station): then it runs from the first junction on the line to the last. */
  async routeAlong(line: LonLat[]): Promise<Route> {
    if (line.length < 2) throw new RouteError('The line is too short')
    const xy = line.map(toLv95)
    const at = [0] // metres along the line at each of its points
    for (let i = 1; i < xy.length; i++) at.push(at[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]))
    const samples: { at: number; point: [number, number] }[] = [{ at: 0, point: xy[0] }]
    for (let i = 1; i < xy.length; i++) {
      const [[x1, y1], [x2, y2]] = [xy[i - 1], xy[i]]
      const length = at[i] - at[i - 1]
      for (let d = ALONG_STEP_M - (at[i - 1] % ALONG_STEP_M); d < length; d += ALONG_STEP_M) {
        samples.push({ at: at[i - 1] + d, point: [x1 + ((x2 - x1) * d) / length, y1 + ((y2 - y1) * d) / length] })
      }
    }
    samples.push({ at: at[at.length - 1], point: xy[xy.length - 1] })

    // Metres from a junction to the line, or to the stretch of it between `from` and `to` metres along
    const distance = (j: Junction, from = 0, to = Infinity) => {
      const [px, py] = [j.x / 10, j.y / 10]
      let best = Infinity
      for (let i = 1; i < xy.length; i++) {
        if (at[i] < from || at[i - 1] > to) continue
        const [[x1, y1], [x2, y2]] = [xy[i - 1], xy[i]]
        const [dx, dy] = [x2 - x1, y2 - y1]
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)))
        best = Math.min(best, Math.hypot(px - x1 - t * dx, py - y1 - t * dy))
      }
      return best
    }
    // A junction belongs where it's found only if it's no farther from that stretch than from the whole line: on a
    // hairpin, the junction of the bend above is not taken for the one below
    const local = (here: number) => (j: Junction) =>
      distance(j, here - 2 * ALONG_SNAP_M, here + 2 * ALONG_SNAP_M) <= distance(j) + ALONG_LOCAL_SLACK_M

    let found: (Junction & { at: number; off: number })[] = []
    for (const [i, { at: here, point: [x, y] }] of samples.entries()) {
      const end = i === 0 || i === samples.length - 1
      const node = await this.snap([x * 10, y * 10], end ? ALONG_END_SNAP_M : ALONG_SNAP_M, local(here))
      if (node && found[found.length - 1]?.id !== node.id) found.push({ ...node, at: here, off: distance(node) })
    }
    if (found.length < 2) {
      // Hardly on the trails: from the junction nearest each end, and let the check below judge
      for (const [i, end] of [xy[0], xy[xy.length - 1]].entries()) {
        const node = await this.snap([end[0] * 10, end[1] * 10])
        if (!node) throw new RouteError(`The ${i === 0 ? 'start' : 'end'} is more than ${MAX_SNAP_M} m from a hiking trail`)
        const entry = { ...node, at: i === 0 ? 0 : at[at.length - 1], off: distance(node) }
        if (i === 0 && found[0]?.id !== node.id) found.unshift(entry)
        if (i === 1 && found[found.length - 1]?.id !== node.id) found.push(entry)
      }
    }

    const near = nearCells(xy)
    let result = await this.legs(found, near)
    // A leg much longer than the line between where its junctions were found goes off to a junction that only lies
    // near the line (a road beside it): without the one farther from the line, a few times at most
    for (let round = 0; round < ALONG_DETOUR_ROUNDS && found.length > 2; round++) {
      let worst = -1
      let worstExcess = 0
      for (const [k, leg] of result.legs.entries()) {
        const excess = legMetres(leg, result.graph) - ALONG_DETOUR_FACTOR * Math.abs(found[k + 1].at - found[k].at) - ALONG_DETOUR_M
        if (excess > worstExcess) [worst, worstExcess] = [k, excess]
      }
      if (worst < 0) break
      const drop = worst === 0 ? 1 : worst + 1 === found.length - 1 ? worst : found[worst].off >= found[worst + 1].off ? worst : worst + 1
      found = found.filter((_, k) => k !== drop && !(k > 0 && k === drop + 1 && found[k].id === found[drop - 1]?.id))
      result = await this.legs(found, near)
    }

    const { graph, legs, tiles, box } = result
    const route = this.line(this.thin(found, legs, graph, new Graph(tiles, box)), graph, legs.flat())
    const copy = route.geometry.coordinates.map(([lon, lat]) => toLv95([lon, lat]))
    const share = Math.min(shareNear(copy, near), shareNear(xy, nearCells(copy)))
    if (share < ALONG_MIN_SHARE) {
      throw new RouteError(`Only ${Math.round(share * 100)}% of it is on the hiking trails the map knows: a copy would be another hike`)
    }
    return route
  }

  /** The fewest of the junctions through which the plain router (no line to follow) walks the same legs. */
  private thin(snapped: Junction[], legs: Step[][], along: Graph, plain: Graph): Junction[] {
    const edge = ({ slot, forward }: Step, graph: Graph) => {
      const { tile, e } = graph.edges[slot]
      return { tile, e, forward }
    }
    const same = (got: Step[] | null, want: Step[]) =>
      !!got &&
      got.length === want.length &&
      got.every((step, k) => {
        const [a, b] = [edge(step, plain), edge(want[k], along)]
        return a.tile === b.tile && a.e === b.e && a.forward === b.forward
      })
    const kept = [snapped[0]]
    let from = 0
    for (let j = 2; j < snapped.length; j++) {
      if (same(plain.path(snapped[from].id, snapped[j].id), legs.slice(from, j).flat())) continue
      from = j - 1
      kept.push(snapped[from])
    }
    kept.push(snapped[snapped.length - 1])
    return kept
  }

  /** The quickest walk through junctions and points on edges, in order, on the trails and the streets around them. */
  private async connect(snapped: Junction[]): Promise<Route> {
    const { graph, legs } = await this.legs(snapped, undefined, true)
    return this.line(snapped, graph, legs.flat())
  }

  /** The quickest path of each leg between junctions (along the line of `near`, if given; with the streets around the
   *  junctions if `streets`), in the smallest search box in which all connect. */
  private async legs(
    snapped: Junction[],
    near?: Set<string>,
    streets = false,
  ): Promise<{ graph: Graph; legs: Step[][]; tiles: Tile[]; box: Box }> {
    if (snapped.length < 2) throw new RouteError('The points snap to the same place on the trails')
    const around = streets ? await this.streetsAround(snapped.map((s) => [s.x, s.y])) : []
    const cut = snapped.filter((s) => s.on)

    const xs = snapped.map((s) => s.x)
    const ys = snapped.map((s) => s.y)
    let unreached = snapped.length - 1
    for (const margin of MARGINS_M) {
      const m = margin * 10
      const box: Box = [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m]
      const extra = LONG_EDGE_M * 10
      const trails = await this.cellsIn([box[0] - extra, box[1] - extra, box[2] + extra, box[3] + extra])
      const tiles = [...new Set([...trails, ...around, ...cut.map((s) => s.on!.tile)])]
      const graph = new Graph(tiles, box, near, cut)
      const legs: Step[][] = []
      for (let i = 1; i < snapped.length; i++) {
        const leg = graph.path(snapped[i - 1].id, snapped[i].id)
        if (!leg) break // strict, like pgr_dijkstraVia: every leg must connect
        legs.push(leg)
      }
      if (legs.length === snapped.length - 1 && legs.some((leg) => leg.length)) return { graph, legs, tiles, box }
      // Of the two ends of the leg that fails, the point cut off is the one from which a walk gets to fewer places
      const k = Math.min(legs.length, snapped.length - 2)
      unreached = graph.reach(snapped[k].id) < graph.reach(snapped[k + 1].id) ? k : k + 1
    }
    throw new RouteError('No trail connection between these points', unreached)
  }

  private line(snapped: Junction[], graph: Graph, steps: Step[]): Route {
    const dm: [number, number, number][] = []
    let street = 0 // dm
    for (const { slot, forward } of steps) {
      const { tile, e } = graph.edges[slot]
      if (STREETS.has(tile)) {
        for (let v = tile.first[e] + 1; v < tile.first[e + 1]; v++) {
          street += Math.hypot(tile.coords[v * 3] - tile.coords[v * 3 - 3], tile.coords[v * 3 + 1] - tile.coords[v * 3 - 2])
        }
      }
      const a = tile.first[e]
      const b = tile.first[e + 1]
      for (let k = 0; k < b - a; k++) {
        const v = forward ? a + k : b - 1 - k
        const point: [number, number, number] = [tile.coords[v * 3], tile.coords[v * 3 + 1], tile.coords[v * 3 + 2]]
        const last = dm[dm.length - 1]
        // ST_RemoveRepeatedPoints: drop exact repeats (where one edge ends and the next begins)
        if (last && last[0] === point[0] && last[1] === point[1] && last[2] === point[2]) continue
        dm.push(point)
      }
    }
    const lv95 = dm.map(([x, y, z]) => [x / 10, y / 10, z / 10] as [number, number, number])
    const coordinates = lv95.map(([x, y, z]) => {
      const [lon, lat] = toWgs84([x, y])
      return [round(lon, 6), round(lat, 6), z] as [number, number, number]
    })
    const waypoints = snapped.map((s) => {
      const [lon, lat] = toWgs84([s.x / 10, s.y / 10])
      return [round(lon, 6), round(lat, 6)] as LonLat
    })
    return summarize(waypoints, lv95, { type: 'LineString', coordinates }, street / 10)
  }
}
