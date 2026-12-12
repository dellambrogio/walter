"""Load the swissTLM3D paths and roads one can walk into PostGIS as a routing graph: trail_vertex, trail_edge.

Usage: .venv/bin/python data/preprocessing/load_trails.py   (or `just load-trails`)
Source: data/ref/swisstlm3d/swissTLM3D_TLM_STRASSE.shp (`just download-tlm`). Needs the build database
(`just db-up`, which creates the tables). Replaces whatever was loaded before.

- The official hiking network (WANDERWEGE set: Wanderweg / Bergwanderweg / Alpinwanderweg, ~67,000 km),
  and the other paths and roads one may walk (kind Weg or Strasse, ~189,000 km): so a hike can start at a
  station or a door in town and reach the trails. Left out: motorways and their ramps, car trains and
  ferries, road tunnels, via ferratas, and tracks closed to the public (military, tank, race and test
  tracks, closed roads). The browser router prefers the hiking network (graph_tiles.py makes the rest cost
  more); coverage counts only the hiking network.
- TLM segments end at junctions (and wherever an attribute changes), so junctions are the shared end points
  (rounded to 10 cm). A bridge over a road has no shared point with it, so they don't join.
- Ascent and descent come from the TLM heights (Z); the edge costs are walking times both ways, so
  routes prefer the gentler direction like a hiker would.
"""

import io
import os
import time
from pathlib import Path
from typing import LiteralString

import numpy as np
import pandas as pd
import psycopg
import pyogrio
import shapely

SRC = Path("data/ref/swisstlm3d/swissTLM3D_TLM_STRASSE.shp")
DB = os.environ.get("WALTER_DB", "postgresql://walter:walter@localhost:5432/walter")

HIKING = ("Wanderweg", "Bergwanderweg", "Alpinwanderweg")
# Off the hiking network: the paths and roads one may walk (OBJEKTART), as kind Weg or Strasse
PATHS = ("1m Weg", "2m Weg", "1m Wegfragment", "2m Wegfragment", "Markierte Spur")
ROADS = ("3m Strasse", "4m Strasse", "6m Strasse", "8m Strasse", "10m Strasse", "Platz", "Verbindung")
CLOSED = (
    "Gesperrt",
    "Militaerstrasse",
    "Panzerpiste",
    "Rennstrecke",
    "Teststrecke",
    "Gesicherte Kletterpartie",
)


def hiking_hours(km: np.ndarray, ascent: np.ndarray, descent: np.ndarray) -> np.ndarray:
    """DIN 33466: 4 km/h on the flat, 300 m/h up, 500 m/h down; the smaller part counts half.

    Same formula as app/src/data_providers/swisstopo/router/route.ts.
    """
    flat = km / 4
    climb = ascent / 300 + descent / 500
    return np.maximum(flat, climb) + np.minimum(flat, climb) / 2


def kinds(
    objektart: pd.Series, wanderwege: pd.Series, kunstbaute: pd.Series, verkehr: pd.Series
) -> pd.Series:
    """Each line's kind: its hiking trail category, Weg or Strasse; None for what is not walked."""
    kind = pd.Series(None, index=objektart.index, dtype=object)
    other = wanderwege.isna() & ~kunstbaute.eq("Tunnel") & ~verkehr.isin(CLOSED)
    kind[other & objektart.isin(PATHS)] = "Weg"
    kind[other & objektart.isin(ROADS)] = "Strasse"
    hiking = wanderwege.isin(HIKING)
    kind[hiking] = wanderwege[hiking]
    return kind


def copy_rows(cur: psycopg.Cursor, statement: LiteralString, rows: io.StringIO) -> None:
    rows.seek(0)
    with cur.copy(statement) as copy:
        while data := rows.read(1 << 20):
            copy.write(data)


def main() -> None:
    start = time.monotonic()
    columns = ["OBJEKTART", "WANDERWEGE", "KUNSTBAUTE", "VERKEHRSBE"]
    lines_df = pyogrio.read_dataframe(SRC, columns=columns)
    kind = kinds(*(lines_df[c] for c in columns))
    lines_df = lines_df[kind.notna()]
    kind = kind[kind.notna()].to_numpy()
    lines = lines_df.geometry.to_numpy()
    coords, part = shapely.get_coordinates(lines, include_z=True, return_index=True)

    # Junctions: end points shared by segments
    first = np.r_[0, np.flatnonzero(np.diff(part)) + 1]
    last = np.r_[first[1:] - 1, len(coords) - 1]
    ends = np.round(np.vstack([coords[first, :2], coords[last, :2]]), 1)
    nodes, node_of = np.unique(ends, axis=0, return_inverse=True)
    node_of = node_of.reshape(-1)
    source, target = node_of[: len(lines)], node_of[len(lines) :]

    # Per segment: horizontal length, and height gained / lost walking source -> target
    step = np.diff(coords, axis=0)
    same = part[1:] == part[:-1]  # steps within one segment
    length = np.bincount(part[1:][same], np.hypot(step[same, 0], step[same, 1]), len(lines))
    dz = step[same, 2]
    ascent = np.bincount(part[1:][same], np.clip(dz, 0, None), len(lines))
    descent = np.bincount(part[1:][same], np.clip(-dz, 0, None), len(lines))
    cost = hiking_hours(length / 1000, ascent, descent) * 3600
    reverse_cost = hiking_hours(length / 1000, descent, ascent) * 3600

    vertex_rows = io.StringIO()
    for i, (x, y) in enumerate(nodes):
        vertex_rows.write(f"{i + 1}\tSRID=2056;POINT({x:.1f} {y:.1f})\n")
    edge_rows = io.StringIO()
    wkb = shapely.to_wkb(lines, hex=True, output_dimension=3, include_srid=False)
    for i, k in enumerate(kind):
        edge_rows.write(
            f"{i + 1}\t{source[i] + 1}\t{target[i] + 1}\t{k}\t{length[i]:.1f}\t{ascent[i]:.1f}\t"
            f"{descent[i]:.1f}\t{cost[i]:.1f}\t{reverse_cost[i]:.1f}\tSRID=2056;{wkb[i]}\n"
        )

    with psycopg.connect(DB) as conn, conn.cursor() as cur:
        cur.execute("TRUNCATE trail_edge, trail_vertex")
        copy_rows(cur, "COPY trail_vertex (id, geom) FROM STDIN", vertex_rows)
        copy_rows(
            cur,
            "COPY trail_edge (id, source, target, kind, length_m, ascent_m, descent_m, cost_s,"
            " reverse_cost_s, geom) FROM STDIN",
            edge_rows,
        )
        cur.execute("ANALYZE trail_vertex")
        cur.execute("ANALYZE trail_edge")

    hiking = np.isin(kind, HIKING)
    print(
        f"{len(lines):,} segments ({length.sum() / 1000:,.0f} km,"
        f" {length[hiking].sum() / 1000:,.0f} km of it on the hiking network), {len(nodes):,} junctions"
        f" loaded into {DB.rsplit('@', 1)[-1]}"
        f" in {time.monotonic() - start:.0f} s"
    )


if __name__ == "__main__":
    main()
