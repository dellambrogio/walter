"""Tests for ways.py with made-up closures: the same cases as app/src/ui/route/closedWay.test.ts."""

import datetime as dt
import json
import sys
from pathlib import Path
from typing import Any

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[1]))
import ways  # noqa: E402

E, N = 2_600_000, 1_200_000
WAY = np.array([[E, N], [E + 1500, N]], dtype=float)


def feature(line: list[list[float]], title: str = "Gorge", kind: str = "closure") -> dict[str, Any]:
    return {
        "geometry": {"type": "LineString", "coordinates": [[E + x, N + y] for x, y in line]},
        "properties": {"sperrungen_type": kind, "title_en": title, "duration_en": "until  further notice"},
    }


NOTICE = "until further notice"
ALONG = [[400, 5], [780, 5]]


def closed(*features: dict[str, Any]) -> list[dict[str, Any]]:
    found = ways.closures(list(features))
    detours = {ways.place(c["title"]): [c["duration"]] for c in found if c["kind"] == "detour"}
    return ways.closed_on(WAY, found, ways.boxes(found), detours)


def test_counts_one_along_the_way_not_across_it() -> None:
    assert closed(feature(ALONG)) == [{"kind": "closure", "title": "Gorge", "duration": NOTICE}]
    assert closed(feature([[700, -1000], [700, 1000]])) == []
    assert closed(feature([[400, 50], [780, 50]])) == []
    assert len(closed(feature([[700, 0], [738, 0]]))) == 1  # a bridge


def test_takes_the_parts_as_one_and_knows_the_detour() -> None:
    detour = feature([[400, 0], [500, 900], [780, 0]], kind="detour")
    found = closed(detour, feature(ALONG, "Gorge I"), feature(ALONG, "Gorge II"))
    assert found == [
        {
            "kind": "closure",
            "title": "Gorge",
            "duration": NOTICE,
            "detours": [NOTICE],
        }
    ]


def test_a_rough_way_keeps_the_highest_and_lowest() -> None:
    way = ways.rough(WAY, [600, 600, 2000, 600, 600, 500, 600])
    points = np.array(way).reshape(-1, 4)
    assert points[:, :2].cumsum(axis=0).tolist() == [[E, N], [E + 500, N], [E + 1000, N], [E + 1500, N]]
    assert (points[:, 2].min(), points[:, 3].max()) == (500, 2000)


def test_a_way_with_fewer_heights_than_points() -> None:
    assert len(ways.rough(WAY, [700])) == 4 * 4


def test_every_stage_by_id(tmp_path: Path) -> None:
    stage = {"id": "1.01", "line": WAY.tolist(), "profile": {"step_m": 25, "elevations": [500, 600]}}
    (tmp_path / "1.01.json").write_text(json.dumps(stage))
    data = ways.ways(tmp_path, ways.closures([feature(ALONG)]), dt.datetime(2026, 12, 29, tzinfo=dt.UTC))
    assert data["retrieved"] == "2026-12-29T00:00:00Z"
    assert [c["title"] for c in data["stages"]["1.01"]["closed"]] == ["Gorge"]
