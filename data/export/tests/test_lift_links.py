"""Tests for the lift links (no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import lift_links  # noqa: E402

BOTTOM, TOP = (7.5520, 46.6890), (7.5600, 46.6800)


def lift(*line: tuple[float, float, float]) -> dict:
    return {"geometry": {"type": "LineString", "coordinates": [list(p) for p in line]}, "properties": {}}


def test_ends_are_bottom_then_top() -> None:
    assert lift_links.ends_of(lift((*TOP, 2147.0), (*BOTTOM, 1646.0))) == (BOTTOM, TOP)
    assert lift_links.ends_of(lift((*BOTTOM, 1646.0), (*TOP, 2147.0))) == (BOTTOM, TOP)


def test_website_of_the_same_lift_in_either_direction() -> None:
    answer = {
        "elements": [
            {
                "geometry": [{"lon": 8.0, "lat": 46.0}, {"lon": 8.01, "lat": 46.01}],
                "tags": {"website": "https://x/"},
            },
            {
                "geometry": [{"lon": TOP[0], "lat": TOP[1]}, {"lon": BOTTOM[0], "lat": BOTTOM[1] + 0.0005}],
                "tags": {"operator:wikidata": "Q1"},
            },
        ]
    }
    ways = lift_links.osm_aerialways(answer)
    assert lift_links.website(ways, (BOTTOM, TOP), {"Q1": "https://stockhorn.ch"}) == "https://stockhorn.ch"
    assert lift_links.website(ways, (BOTTOM, TOP), {}) is None


def test_timetable_only_up_between_stops_at_both_ends() -> None:
    chrindi = (8507259, "Chrindi", (BOTTOM[0], BOTTOM[1] + 0.0003))
    stockhorn = (8507260, "Stockhorn", TOP)
    elsewhere = (8500000, "Elsewhere", (8.0, 46.0))
    pairs = {(8507260, 8507259): (stockhorn, chrindi), (8507259, 8507260): (chrindi, stockhorn)}
    assert lift_links.timetable(pairs, BOTTOM, TOP) == "Chrindi_I8507259~Stockhorn_I8507260"
    assert lift_links.timetable({(1, 2): (chrindi, elsewhere)}, BOTTOM, TOP) is None
