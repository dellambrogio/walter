"""Tests for stage_legs.py with made-up lines (no geopackage)."""

import sys
from pathlib import Path

from shapely.geometry import LineString

sys.path.insert(0, str(Path(__file__).parents[1]))
import stage_legs  # noqa: E402


def test_a_boat_leg_in_the_middle() -> None:
    line = LineString([(0, 0), (3000, 0)])
    boat = LineString([(1000, 5), (2000, 5)])  # along the line, 5 m off
    far = LineString([(0, 500), (3000, 500)])  # elsewhere
    crossing = LineString([(2500, -100), (2500, 100)])  # crosses it
    assert stage_legs.legs(line, [(boat, "boat"), (far, "bus"), (crossing, "cable_car")]) == [
        {"from_m": 1000, "to_m": 2000, "mode": "boat"}
    ]


def test_segments_of_one_leg_are_merged() -> None:
    line = LineString([(0, 0), (3000, 0)])
    a, b = LineString([(500, 0), (1200, 0)]), LineString([(1200, 0), (1800, 0)])  # one leg, two segments
    expected = [{"from_m": 500, "to_m": 1800, "mode": "rail"}]
    assert stage_legs.legs(line, [(b, "rail"), (a, "rail")]) == expected


def test_a_loop_touching_a_segment_twice_has_no_leg_between() -> None:
    # Out along y=0 and back along y=300; a railway crosses both ends only, up the x=0 and x=1000 sides
    line = LineString([(0, 0), (1000, 0), (1000, 300), (0, 300)])
    rail = LineString([(0, -200), (0, 0), (0, 300), (0, 500)])  # meets it only at its ends
    assert stage_legs.legs(line, [(rail, "rail")]) == []
