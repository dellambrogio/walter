"""Tests for avalanches.py with a made-up bulletin."""

import copy
import datetime as dt
import sys
from pathlib import Path
from typing import Any

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import avalanches  # noqa: E402

NOW = dt.datetime(1969, 12, 27, 8, 0, tzinfo=dt.UTC)


def region(id: str, level: str, due: str | None) -> dict[str, Any]:
    return {
        "type": "Feature",
        "geometry": {"type": "Polygon", "coordinates": [[[7, 46], [7.1, 46], [7.1, 46.1], [7, 46]]]},
        "properties": {
            "bulletinID": "x",
            "nextUpdate": due,
            "regions": [{"regionID": id, "name": "Testtal"}],
            "dangerRatings": [{"mainValue": level}],
            "avalancheProblems": None,
            "weatherForecast": "long",
        },
    }


DATA = {
    "type": "FeatureCollection",
    "features": [
        region("CH-2", "low", "1969-12-28T16:00:00Z"),
        region("CH-1", "high", "1969-12-27T16:00:00Z"),
        region("CH-3", "low", None),
    ],
}


def test_keeps_what_the_app_reads() -> None:
    out = avalanches.bulletin(DATA, NOW)
    assert out["retrieved"] == "1969-12-27T08:00:00Z"
    assert out["nextUpdate"] == "1969-12-27T16:00:00Z"  # the first due
    assert out["features"][0]["properties"] == {
        "regions": [{"regionID": "CH-1", "name": "Testtal"}],
        "dangerRatings": [{"mainValue": "high"}],
    }


def test_run_changes_with_what_it_says() -> None:
    run = avalanches.bulletin(DATA, NOW)["run"]
    reordered = {**DATA, "features": DATA["features"][::-1]}
    assert avalanches.bulletin(reordered, NOW + dt.timedelta(hours=1))["run"] == run
    raised = copy.deepcopy(DATA)
    raised["features"][0]["properties"]["dangerRatings"][0]["mainValue"] = "high"
    assert avalanches.bulletin(raised, NOW)["run"] != run


def test_no_regions() -> None:
    with pytest.raises(ValueError, match="no regions"):
        avalanches.bulletin({"features": []}, NOW)
