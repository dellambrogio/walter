"""Tests for the summits the birds circle (no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import bird_sites  # noqa: E402

HIGH, BESIDE, APART = [8.0, 46.5, 3000, "High"], [8.03, 46.5, 2900, "Beside"], [8.1, 46.5, 2000, "Apart"]


def test_spread_keeps_the_highest_and_its_distance() -> None:
    assert bird_sites.spread([APART, BESIDE, HIGH], 6) == [HIGH, APART]
    assert bird_sites.spread([APART, BESIDE], 6, [HIGH]) == [APART]


def test_only_peaks_near_a_stage() -> None:
    assert bird_sites.near_stages([HIGH, APART], [[7.9, 46.4, 8.02, 46.6]]) == [HIGH]
