"""Tests for panorama.py on made-up terrain."""

import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[1]))
import panorama  # noqa: E402
import view as views  # noqa: E402

SIDE = 500  # cells of 80 m: 40 km
MIDDLE = SIDE * views.CELL_M / 2
NO_PEAKS = np.empty((0, 3))


def terrain(along: float) -> views.Terrain:
    """A plain at 500 m with a long straight ridge (1500 m) or trench (-500 m) through its middle"""
    heights = np.full((SIDE, SIDE), 500.0)
    heights[SIDE // 2 - 2 : SIDE // 2 + 2] = along
    return views.Terrain(heights, 0, SIDE * views.CELL_M)


def stage(length: float) -> dict[str, object]:
    line = [[MIDDLE - length / 2, MIDDLE], [MIDDLE + length / 2, MIDDLE]]
    return {"line": line, "profile": {"elevations": []}}


def test_a_ridge_beats_a_trench() -> None:
    ridge = panorama.panorama(stage(3000), terrain(1500), NO_PEAKS)
    trench = panorama.panorama(stage(3000), terrain(-500), NO_PEAKS)
    assert ridge is not None and trench is not None
    assert 0 <= trench < 20 < ridge <= 100


def test_points_about_every_500_m_with_their_heights() -> None:
    found = panorama.points([[0, 0], [1000, 0]], [400, 500, 600])
    assert found == [(0, 0, 400), (500, 0, 500), (1000, 0, 600)]
    assert len(panorama.points([[0, 0], [90, 0]], [])) == 2


def test_half_the_average_half_the_best_part() -> None:
    assert panorama.score([0.5] * 10) == 50
    assert panorama.score([1.0, 1.0] + [0.0] * 8) == 60


def test_none_off_the_terrain() -> None:
    off = {"line": [[-9000, 0], [-8000, 0]], "profile": {"elevations": []}}
    assert panorama.panorama(off, terrain(1500), NO_PEAKS) is None
