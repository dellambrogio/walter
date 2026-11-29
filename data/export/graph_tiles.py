"""The hiking trail graph (trail_vertex, trail_edge) as small binary tiles the browser routes on.

Tiles are CELL_M x CELL_M squares of LV95. A junction belongs to the cell it lies in, an edge to the cell of
its source junction; ids are global, so edges join across cells. One gzip file per non-empty cell:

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

CELL_M = 5_000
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


def read_graph(dsn: str) -> tuple[dict[str, np.ndarray], np.ndarray, np.ndarray]:
    """Junctions and edges from the build database: (arrays, edge coordinates in dm, edge index per coord)."""
    with psycopg.connect(dsn) as conn, conn.cursor() as cur:
        cur.execute("SELECT id, ST_X(geom), ST_Y(geom) FROM trail_vertex ORDER BY id")
        nodes = np.array(cur.fetchall(), dtype=np.float64)
        cur.execute(
            "SELECT id, source, target, cost_s, reverse_cost_s, ST_AsBinary(geom) FROM trail_edge ORDER BY id"
        )
        rows = cur.fetchall()
    geoms = shapely.from_wkb([r[5] for r in rows])
    coords, part = shapely.get_coordinates(geoms, include_z=True, return_index=True)
    graph = {
        "node_id": nodes[:, 0].astype(np.int32),
        "node_x": np.round(nodes[:, 1] * 10).astype(np.int64),
        "node_y": np.round(nodes[:, 2] * 10).astype(np.int64),
        "edge_id": np.array([r[0] for r in rows], dtype=np.int32),
        "source": np.array([r[1] for r in rows], dtype=np.int32),
        "target": np.array([r[2] for r in rows], dtype=np.int32),
        "cost": np.array([r[3] for r in rows], dtype=np.float32),
        "reverse_cost": np.array([r[4] for r in rows], dtype=np.float32),
    }
    return graph, np.round(coords * 10).astype(np.int64), part


def cell_of(x_dm: np.ndarray, y_dm: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    return (x_dm // (CELL_M * 10)).astype(np.int64), (y_dm // (CELL_M * 10)).astype(np.int64)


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


def tiles(
    graph: dict[str, np.ndarray], coords: np.ndarray, part: np.ndarray
) -> Iterator[tuple[tuple[int, int], bytes]]:
    """(cell x, cell y) and the raw tile bytes, for every cell with junctions or edges."""
    node_cx, node_cy = cell_of(graph["node_x"], graph["node_y"])
    index = {int(i): k for k, i in enumerate(graph["node_id"])}
    src = np.array([index[int(s)] for s in graph["source"]])
    edge_cx, edge_cy = node_cx[src], node_cy[src]
    counts = np.bincount(part, minlength=len(graph["edge_id"]))
    starts = np.r_[0, np.cumsum(counts)[:-1]]
    cells = {(int(x), int(y)) for x, y in zip(node_cx, node_cy, strict=True)}
    cells |= {(int(x), int(y)) for x, y in zip(edge_cx, edge_cy, strict=True)}
    for cx, cy in sorted(cells):
        n = (node_cx == cx) & (node_cy == cy)
        e = np.flatnonzero((edge_cx == cx) & (edge_cy == cy))
        ranges = [np.arange(starts[k], starts[k] + counts[k]) for k in e]
        vertex_index = np.concatenate(ranges) if ranges else []
        edges = {k: graph[k][e] for k in ("edge_id", "source", "target", "cost", "reverse_cost")}
        yield (
            (cx, cy),
            encode_tile(
                graph["node_id"][n],
                graph["node_x"][n],
                graph["node_y"][n],
                edges,
                counts[e],
                coords[np.asarray(vertex_index, dtype=np.int64)].reshape(-1, 3),
            ),
        )


def write(dsn: str, out: Path) -> dict[str, int]:
    """Write trails/index.json and trails/{x}_{y}.bin.gz under `out`; returns size stats."""
    graph, coords, part = read_graph(dsn)
    folder = out / "trails"
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob("*.bin.gz"):
        old.unlink()
    raw = packed = count = 0
    cells = []
    for (cx, cy), data in tiles(graph, coords, part):
        compressed = gzip.compress(data, compresslevel=9, mtime=0)
        (folder / f"{cx}_{cy}.bin.gz").write_bytes(compressed)
        cells.append([cx, cy])
        raw += len(data)
        packed += len(compressed)
        count += 1
    index = {"version": VERSION, "cell_m": CELL_M, "cells": cells}
    (folder / "index.json").write_text(json.dumps(index, separators=(",", ":")))
    return {
        "tiles": count,
        "edges": len(graph["edge_id"]),
        "vertices": len(coords),
        "raw_bytes": raw,
        "gzip_bytes": packed,
    }
