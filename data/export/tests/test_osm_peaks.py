"""Tests for the peaks from OpenStreetMap (no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import osm_peaks  # noqa: E402


def node(id: int, lon: float, lat: float, **tags: str) -> dict:
    return {"type": "node", "id": id, "lon": lon, "lat": lat, "tags": {"natural": "peak", **tags}}


def test_heights() -> None:
    assert osm_peaks.height("4478") == 4478
    assert osm_peaks.height("4478 m") == 4478
    assert osm_peaks.height("4'478") == 4478
    assert osm_peaks.height("3967.7") == 3968
    assert osm_peaks.height("3967,4") == 3967
    assert osm_peaks.height("13020 ft") is None
    assert osm_peaks.height("ca. 2000") is None
    assert osm_peaks.height("48000") is None  # a typo
    assert osm_peaks.height(None) is None


def test_rows_rounded_and_highest_first() -> None:
    answer = {
        "elements": [
            node(1, 7.6593456, 46.5582351, name="Niesen", ele="2362"),
            node(2, 8.0053249, 46.5775949, name="Eiger", ele="3967"),
            node(3, 8.0, 46.0, name=" ", ele="1000"),  # no name
            node(4, 8.1, 46.1, name="Somewhere", ele="high"),  # no height
        ]
    }
    assert osm_peaks.peaks(answer) == [
        [8.00532, 46.57759, 3967, "Eiger"],
        [7.65935, 46.55824, 2362, "Niesen"],
    ]


def test_a_peak_mapped_twice_is_kept_once() -> None:
    answer = {
        "elements": [
            node(7, 7.65850, 45.97640, name="Matterhorn", ele="4476"),
            node(5, 7.65855, 45.97645, name="Matterhorn", ele="4478"),  # ~7 m away: the same, kept (higher)
            node(6, 7.65900, 45.97650, name="Pic Tyndall", ele="4241"),  # ~40 m but 237 m lower: its own
            node(8, 7.66000, 45.97640, name="Schulter", ele="4470"),  # ~115 m away: its own
        ]
    }
    names = [(r[3], r[2]) for r in osm_peaks.peaks(answer)]
    assert names == [("Matterhorn", 4478), ("Schulter", 4470), ("Pic Tyndall", 4241)]


def test_same_height_twice_keeps_the_older_node() -> None:
    answer = {
        "elements": [node(9, 8.0, 46.0, name="B", ele="2000"), node(3, 8.0, 46.0001, name="A", ele="2000")]
    }
    assert osm_peaks.peaks(answer) == [[8.0, 46.0001, 2000, "A"]]
