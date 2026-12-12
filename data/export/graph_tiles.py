"""The walking graph (trail_vertex, trail_edge) as small binary tiles the browser routes on, in two sets:

- trails/: the hiking network (Wanderweg / Bergwanderweg / Alpinwanderweg) in 5 km cells, what routes
  follow;
- streets/: the other paths and roads in 1 km cells, which the router loads only around the points of a
  hike (from a station or a door in town to the trails). Their lines are simplified to STREET_SIMPLIFY_M,
  and their costs are OFF_TRAIL_FACTOR times the walking time, so routes keep to the hiking network where
  it goes the same way (a route's time comes from its line, so it stays the walking time).

The two share junction ids where a street meets a trail. Tiles are cell_m x cell_m squares of LV95. A
junction belongs to the cell it lies in, an edge to the cell of its source junction; ids are global, so
edges join across cells. One gzip file per non-empty cell:

    header   uint32 x 4         magic "WTG1", nodes, edges, vertex bytes
    nodes    int32 x n          ids
             int32 x n          x in decimetres (LV95)
             int32 x n          y in decimetres
    edges    int32 x m          ids
             int32 x m          source junction
             int32 x m          target junction
             float32 x m        cost walking source -> target, seconds
             float32 x m        cost walking target -> source
             uint32 x m         vertices in the edge
    vertices bytes              per edge, per vertex: x, y, z in decimetres as zigzag varints, each the
                                difference to the previous vertex of the same edge (the first: to 0)

All little-endian. Heights are in the vertices only (junctions are 2D, like trail_vertex).
"""

import gzip
import json
from collections.abc import Iterator
from pathlib import Path

import numpy as np
import psycopg
import shapely

TRAILS_CELL_M = 5_000
STREETS_CELL_M = 1_000
STREET_SIMPLIFY_M = 1.0
OFF_TRAIL_FACTOR = 2.0
HIKING = ("Wanderweg", "Bergwanderweg", "Alpinwanderweg")
MAGIC = b"WTG1"
VERSION = 1


def zigzag_varints(values: np.ndarray) -> bytes:
    """Signed int64 values as zigzag LEB128 varints (protobuf style)."""
    values = values.astype(np.int64)
    u = ((values << 1) ^ (values >> 63)).astype(np.uint64)
    columns = []  # byte k of every value: 7 bits, high bit set when more bytes follow
    lengths = np.ones(len(u), dtype=np.int64)
    rest = u.copy()
    while True:
        more = rest >= 0x80
        columns.append(((rest & np.uint64(0x7F)) | (more.astype(np.uint64) << np.uint64(7))).astype(np.uint8))
        if not more.any():
            break
        lengths += more
        rest >>= np.uint64(7)
    matrix = np.stack(columns, axis=1)  # value x byte
    keep = np.arange(len(columns))[None, :] < lengths[:, None]
    return matrix[keep].tobytes()  # row-major: each value's bytes in order


def read_graph(dsn: str, streets: bool) -> tuple[dict[str, np.ndarray], np.ndarray, np.ndarray]:
    """The hiking network's edges (or the streets') and their junctions.

    Returns (arrays, edge coordinates in dm, edge index per coord).
    """
    where = "kind <> ALL(%s)" if streets else "kind = ANY(%s)"
    with psycopg.connect(dsn) as conn, conn.cursor() as cur:
        cur.execute(
            "SELECT id, source, target, cost_s, reverse_cost_s, ST_AsBinary(geom) FROM trail_edge"
            f" WHERE {where} ORDER BY id",
            [list(HIKING)],
        )
        rows = cur.fetchall()
        cur.execute(
            "SELECT id, ST_X(geom), ST_Y(geom) FROM trail_vertex v WHERE EXISTS (SELECT 1 FROM trail_edge e"
            f" WHERE (e.source = v.id OR e.target = v.id) AND {where}) ORDER BY id",
            [list(HIKING)],
        )
        nodes = np.array(cur.fetchall(), dtype=np.float64).reshape(-1, 3)
    geoms = shapely.from_wkb([r[5] for r in rows])
    if streets:
        geoms = shapely.simplify(geoms, STREET_SIMPLIFY_M)  # keeps the end points: the junctions
    coords, part = shapely.get_coordinates(geoms, include_z=True, return_index=True)
    factor = OFF_TRAIL_FACTOR if streets else 1.0
    graph = {
        "node_id": nodes[:, 0].astype(np.int32),
        "node_x": np.round(nodes[:, 1] * 10).astype(np.int64),
        "node_y": np.round(nodes[:, 2] * 10).astype(np.int64),
        "edge_id": np.array([r[0] for r in rows], dtype=np.int32),
        "source": np.array([r[1] for r in rows], dtype=np.int32),
        "target": np.array([r[2] for r in rows], dtype=np.int32),
        "cost": np.array([r[3] * factor for r in rows], dtype=np.float32),
        "reverse_cost": np.array([r[4] * factor for r in rows], dtype=np.float32),
    }
    return graph, np.round(coords * 10).astype(np.int64), part


def cell_of(x_dm: np.ndarray, y_dm: np.ndarray, cell_m: int) -> tuple[np.ndarray, np.ndarray]:
    return (x_dm // (cell_m * 10)).astype(np.int64), (y_dm // (cell_m * 10)).astype(np.int64)


def encode_tile(
    node_id: np.ndarray,
    node_x: np.ndarray,
    node_y: np.ndarray,
    edges: dict[str, np.ndarray],
    counts: np.ndarray,
    coords: np.ndarray,
) -> bytes:
    """One tile; `coords` are the tile's edge vertices in order (dm), `counts` the vertices per edge."""
    vertex_bytes = b""
    if len(counts):
        deltas = np.diff(coords, axis=0, prepend=np.zeros((1, 3), dtype=np.int64))
        starts = np.r_[0, np.cumsum(counts)[:-1]].astype(np.int64)
        deltas[starts] = coords[starts]  # each edge starts from absolute values
        vertex_bytes = zigzag_varints(deltas.reshape(-1))
    header = MAGIC + np.array([len(node_id), len(counts), len(vertex_bytes)], dtype="<u4").tobytes()
    parts = [
        header,
        node_id.astype("<i4").tobytes(),
        node_x.astype("<i4").tobytes(),
        node_y.astype("<i4").tobytes(),
        edges["edge_id"].astype("<i4").tobytes(),
        edges["source"].astype("<i4").tobytes(),
        edges["target"].astype("<i4").tobytes(),
        edges["cost"].astype("<f4").tobytes(),
        edges["reverse_cost"].astype("<f4").tobytes(),
        counts.astype("<u4").tobytes(),
        vertex_bytes,
    ]
    return b"".join(parts)


def groups(cx: np.ndarray, cy: np.ndarray) -> dict[tuple[int, int], np.ndarray]:
    """The indices of the items in each cell."""
    if not len(cx):
        return {}
    order = np.lexsort((cy, cx))
    keys = np.stack([cx[order], cy[order]], axis=1)
    cut = np.flatnonzero(np.any(np.diff(keys, axis=0), axis=1)) + 1
    return {
        (int(k[0]), int(k[1])): idx for k, idx in zip(keys[np.r_[0, cut]], np.split(order, cut), strict=True)
    }


def tiles(
    graph: dict[str, np.ndarray], coords: np.ndarray, part: np.ndarray, cell_m: int = TRAILS_CELL_M
) -> Iterator[tuple[tuple[int, int], bytes]]:
    """(cell x, cell y) and the raw tile bytes, for every cell with junctions or edges.

    A junction belongs to the cell it lies in, an edge to the cell of its source junction.
    """
    node_cx, node_cy = cell_of(graph["node_x"], graph["node_y"], cell_m)
    order = np.argsort(graph["node_id"])
    src = order[np.searchsorted(graph["node_id"], graph["source"], sorter=order)]
    node_cells = groups(node_cx, node_cy)
    edge_cells = groups(node_cx[src], node_cy[src])
    counts = np.bincount(part, minlength=len(graph["edge_id"]))
    starts = np.r_[0, np.cumsum(counts)[:-1]]
    empty = np.array([], dtype=np.int64)
    for cell in sorted(node_cells.keys() | edge_cells.keys()):
        n = node_cells.get(cell, empty)
        e = edge_cells.get(cell, empty)
        ranges = [np.arange(starts[k], starts[k] + counts[k]) for k in e]
        vertex_index = np.concatenate(ranges) if ranges else empty
        edges = {k: graph[k][e] for k in ("edge_id", "source", "target", "cost", "reverse_cost")}
        yield (
            cell,
            encode_tile(
                graph["node_id"][n],
                graph["node_x"][n],
                graph["node_y"][n],
                edges,
                counts[e],
                coords[vertex_index].reshape(-1, 3),
            ),
        )


def write_set(
    folder: Path, graph: dict[str, np.ndarray], coords: np.ndarray, part: np.ndarray, cell_m: int
) -> dict[str, int]:
    """{folder}/index.json and {folder}/{x}_{y}.bin.gz; returns size stats."""
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob("*.bin.gz"):
        old.unlink()
    raw = packed = 0
    cells = []
    for (cx, cy), data in tiles(graph, coords, part, cell_m):
        compressed = gzip.compress(data, compresslevel=9, mtime=0)
        (folder / f"{cx}_{cy}.bin.gz").write_bytes(compressed)
        cells.append([cx, cy])
        raw += len(data)
        packed += len(compressed)
    index = {"version": VERSION, "cell_m": cell_m, "cells": cells}
    (folder / "index.json").write_text(json.dumps(index, separators=(",", ":")))
    return {
        "tiles": len(cells),
        "edges": len(graph["edge_id"]),
        "vertices": len(coords),
        "raw_bytes": raw,
        "gzip_bytes": packed,
    }


def write(dsn: str, out: Path) -> dict[str, dict[str, int]]:
    """Write trails/ and streets/ under `out`; returns size stats for each."""
    return {
        "trails": write_set(out / "trails", *read_graph(dsn, streets=False), TRAILS_CELL_M),
        "streets": write_set(out / "streets", *read_graph(dsn, streets=True), STREETS_CELL_M),
    }
