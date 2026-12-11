"""Tests for the other sports' ways from OpenStreetMap (no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import osm_sports  # noqa: E402

LINE = [{"lon": 8.1234567, "lat": 46.1}, {"lon": 8.2, "lat": 46.2}]


def way(id: int, geometry: list | None = None, **tags: str) -> dict:
    return {"type": "way", "id": id, "geometry": LINE if geometry is None else geometry, "tags": tags}


def found(*elements: dict) -> dict[str, list[dict]]:
    result = osm_sports.sports({"elements": list(elements)})
    return {kind: [f["properties"] for f in c["features"]] for kind, c in result.items() if c["features"]}


def test_each_way_goes_to_its_sport() -> None:
    assert found(
        way(
            1,
            **{
                "piste:type": "nordic",
                "piste:grooming": "classic+skating",
                "piste:difficulty": "easy",
                "name": "Loipe",
            },
        ),
        way(2, **{"piste:type": "sled", "piste:name": "Preda–Bergün", "piste:difficulty": "intermediate"}),
        way(3, **{"piste:type": "downhill"}),  # not ours
        way(4, [LINE[0]], **{"piste:type": "nordic"}),  # one point: no line
    ) == {
        "xcski": [{"name": "Loipe", "detail": "classic and skating, easy"}],
        "sledging": [{"name": "Preda–Bergün", "detail": "medium"}],
    }


def test_routes_add_their_other_ways_once() -> None:
    piste = {
        "type": "relation",
        "id": 10,
        "tags": {"route": "piste", "piste:type": "nordic", "name": "Engadin"},
        "members": [
            {"type": "way", "ref": 1, "geometry": LINE},
            {"type": "way", "ref": 7, "geometry": LINE},
            {"type": "way", "ref": 7, "geometry": LINE},  # twice in the route
            {"type": "node", "ref": 6},
        ],
    }
    other = {
        "type": "relation",
        "id": 11,
        "tags": {"route": "hiking"},
        "members": [{"type": "way", "ref": 8, "geometry": LINE}],
    }
    assert found(way(1, **{"piste:type": "nordic"}), piste, other) == {
        "xcski": [{}, {"name": "Engadin"}],  # way 1 with its own tags, way 7 with the route's
    }


def test_lines_rounded_without_repeats() -> None:
    coords = osm_sports.line(
        [{"lon": 8.1234567, "lat": 46.1}, {"lon": 8.1234568, "lat": 46.1}, {"lon": 8.2, "lat": 46.2}]
    )
    assert coords == [[8.12346, 46.1], [8.2, 46.2]]


def test_a_line_carries_the_trail_a_click_opens() -> None:
    result = osm_sports.sports(
        {"elements": [way(1, **{"piste:type": "nordic"}), way(2, **{"piste:type": "sled"})]},
        {("ski", 1): "r5"},
    )
    assert result["xcski"]["features"][0]["properties"] == {"trail": "r5"}
    assert result["sledging"]["features"][0]["properties"] == {}


def test_closed_ways_and_routes_arent_on_the_map() -> None:
    closed = way(1, **{"piste:type": "sled", "abandoned": "yes"})
    shut = {
        "type": "relation",
        "id": 9,
        "tags": {"route": "piste", "piste:type": "nordic", "name": "Loipe (Alter Verlauf bis 1969)"},
        "members": [
            {"type": "way", "ref": 2, "geometry": [{"lon": 8.0, "lat": 46.0}, {"lon": 8.01, "lat": 46.0}]}
        ],
    }
    open_route = {
        "type": "relation",
        "id": 8,
        "tags": {"route": "piste", "piste:type": "sled"},
        "members": [
            {"type": "way", "ref": 1, "geometry": [{"lon": 8.0, "lat": 46.1}, {"lon": 8.01, "lat": 46.1}]}
        ],
    }
    lines = found(closed, shut, open_route)
    assert lines == {}
