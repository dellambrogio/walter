"""Tests for the static export that need no database."""

import re
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[1]))
import graph_tiles  # noqa: E402

MARTIN = Path(__file__).parents[1] / "martin.yaml"


def test_only_public_tables_become_tiles() -> None:
    """The vector tiles come from an explicit allow-list: personal tables (my_hike) must never be in it."""
    config = MARTIN.read_text(encoding="utf-8")
    assert "auto_publish: false" in config
    tables = re.findall(r"^    (\w+):$", config, flags=re.MULTILINE)
    assert tables == ["sm_stage", "trail_line"]


def test_zigzag_varints_like_protobuf() -> None:
    encoded = graph_tiles.zigzag_varints(np.array([0, -1, 1, 63, -64, 64, 300, -300]))
    assert encoded == bytes([0, 1, 2, 126, 127, 128, 1, 216, 4, 215, 4])


def test_tile_header_and_vertex_deltas() -> None:
    tile = graph_tiles.encode_tile(
        node_id=np.array([1, 2]),
        node_x=np.array([10, 20]),
        node_y=np.array([30, 40]),
        edges={
            "edge_id": np.array([7]),
            "source": np.array([1]),
            "target": np.array([2]),
            "cost": np.array([1.5]),
            "reverse_cost": np.array([2.5]),
        },
        counts=np.array([2]),
        coords=np.array([[10, 30, 5], [20, 40, 4]]),
    )
    assert tile[:4] == b"WTG1"
    n, m, vertex_bytes = (int(v) for v in np.frombuffer(tile[4:16], dtype="<u4"))
    assert (n, m) == (2, 1)
    # first vertex absolute (10, 30, 5), then the differences (10, 10, -1)
    assert tile[-vertex_bytes:] == bytes([20, 60, 10, 20, 20, 1])


def test_schweizmobil_links_in_english() -> None:
    """English links, so the SchweizMobil app opens them: every install knows "hiking-in-switzerland"."""
    import export_static

    summer = {"nr": "1", "level": "national", "url": None}
    assert export_static.route_url(summer) == "https://schweizmobil.ch/en/hiking-in-switzerland/route-1"
    assert (
        export_static.stage_url(summer, 3)
        == "https://schweizmobil.ch/en/hiking-in-switzerland/route-1/stage-3"
    )
    assert export_static.stage_url(summer, 0) == "https://schweizmobil.ch/en/hiking-in-switzerland/route-1"
    winter = {
        "nr": "101",
        "level": "snowshoe",
        "url": "https://schweizmobil.ch/en/snowshoe-trekking/route-101",
    }
    assert export_static.stage_url(winter, 0) == winter["url"]


def test_tiles_by_cell_of_source_junction() -> None:
    """A junction in the cell it lies in, an edge in its source junction's cell, whatever the cell size."""
    graph = {
        "node_id": np.array([5, 9, 7], dtype=np.int32),
        "node_x": np.array([500, 25_000, 9_999]),  # dm: cells 0, 2 and 0 of 1 km
        "node_y": np.array([500, 500, 500]),
        "edge_id": np.array([1, 2], dtype=np.int32),
        "source": np.array([9, 7], dtype=np.int32),
        "target": np.array([5, 9], dtype=np.int32),
        "cost": np.array([1.0, 2.0], dtype=np.float32),
        "reverse_cost": np.array([1.0, 2.0], dtype=np.float32),
    }
    coords = np.array([[25_000, 500, 0], [500, 500, 0], [9_999, 500, 0], [25_000, 500, 0]])
    part = np.array([0, 0, 1, 1])
    out = dict(graph_tiles.tiles(graph, coords, part, cell_m=1_000))
    assert sorted(out) == [(0, 0), (2, 0)]
    nodes_edges = {c: tuple(int(v) for v in np.frombuffer(out[c][4:12], dtype="<u4")) for c in out}
    assert nodes_edges[(0, 0)] == (2, 1)  # junctions 5 and 7, edge 2 (from 7)
    assert nodes_edges[(2, 0)] == (1, 1)  # junction 9, edge 1 (from 9)
