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


def test_lv95_is_right_to_a_few_metres() -> None:
    bern = ways.to_lv95(np.array([7.438632]), np.array([46.951083]))
    assert np.abs(bern - [[2_600_000, 1_200_000]]).max() < 5


def test_rides_by_the_stage_or_the_whole_route(tmp_path: Path) -> None:
    facts = {"from": "A", "to": "B", "km": 12, "ascent": 100, "descent": 90}
    along = {
        "line": [[7.4386, 46.9511], [7.4586, 46.9511]],
        "profile": {"step_m": 50, "elevations": [500, 600]},
    }
    long = {
        "name": "Long",
        "fitness": "medium",
        **facts,
        **along,
        "stages": [
            {
                "nr": 1,
                **facts,
                **along,
                "surface": {"paved": 12},
                "traffic": {"km": {"busy": 1.5}},
            },
            {"nr": 2, **facts, **along, "fitness": "easy"},
        ],
    }
    (tmp_path / "cycling.1.json").write_text(json.dumps(long))
    (tmp_path / "mtb.7.json").write_text(json.dumps({"name": "Short", **facts, **along}))
    start = ways.to_lv95(np.array([7.4386]), np.array([46.9511]))[0]
    shut: ways.Closure = {
        "kind": "closure",
        "title": "Bridge",
        "duration": NOTICE,
        "line": np.array([start + [200, 0], start + [600, 0]]),
    }
    now = dt.datetime(2026, 12, 29, tzinfo=dt.UTC)
    data = ways.rides(tmp_path, {"cycling": [shut], "mtb": []}, now)
    assert list(data["rides"]) == ["cycling.1.1", "cycling.1.2", "mtb.7"]
    assert data["rides"]["cycling.1.2"]["name"] == "Long"
    assert [c["title"] for c in data["rides"]["cycling.1.1"]["closed"]] == ["Bridge"]
    assert "closed" not in data["rides"]["mtb.7"]
    one, two, short = data["rides"].values()
    assert (one["fitness"], one["surface"], one["busy"]) == ("medium", {"paved": 12}, 1.5)
    assert two["fitness"] == "easy"
    assert not {"fitness", "technique", "surface", "busy"} & short.keys()
