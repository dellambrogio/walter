"""Tests for the static export that need no database."""

import re
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[1]))
import graph_tiles  # noqa: E402

MARTIN = Path(__file__).parents[1] / "martin.yaml"


def test_only_public_tables_become_tiles() -> None:
    """The stage tiles come from an explicit allow-list: personal tables (my_hike) must never be in it."""
    config = MARTIN.read_text(encoding="utf-8")
    assert "auto_publish: false" in config
    tables = re.findall(r"^    (\w+):$", config, flags=re.MULTILINE)
    assert tables == ["sm_stage"]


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
