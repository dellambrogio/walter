"""Tests for the stages' cantons (no network: two made-up cantons)."""

import sys
from pathlib import Path

import geopandas as gpd
import shapely

sys.path.insert(0, str(Path(__file__).parents[1]))
import cantons  # noqa: E402

AREAS = gpd.GeoDataFrame(
    {"code": ["BE", "VS"]},
    geometry=[
        shapely.box(2_600_000, 1_150_000, 2_650_000, 1_200_000),
        shapely.box(2_600_000, 1_100_000, 2_650_000, 1_150_000),
    ],
    crs="EPSG:2056",
)


def test_the_start_decides() -> None:
    assert cantons.canton_of(AREAS, [[2_620_000, 1_160_000], [2_620_000, 1_120_000]]) == "BE"


def test_the_end_when_the_start_is_abroad() -> None:
    assert cantons.canton_of(AREAS, [[2_700_000, 1_160_000], [2_620_000, 1_120_000]]) == "VS"


def test_none_when_both_are_abroad() -> None:
    stages = cantons.add([{"ends": [[2_700_000, 1_160_000], [2_710_000, 1_160_000]]}], AREAS)
    assert stages[0]["canton"] is None
