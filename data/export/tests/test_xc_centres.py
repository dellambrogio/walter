"""Tests for the cross-country centres and routes (made-up data, no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import xc_centres as xc  # noqa: E402

# Made-up places near 8° E, 46.5° N: 0.01° of longitude is ~770 m there, 0.01° of latitude ~1,110 m
BASE = (8.0, 46.5)


def at(dlon: float, dlat: float = 0.0) -> list[float]:
    return [round(BASE[0] + dlon, 5), round(BASE[1] + dlat, 5)]


def tour(identifier: str, name: str, start: list[float], number: int, place: str) -> dict:
    return {
        "identifier": identifier,
        "name": name,
        "geo": {"longitude": start[0], "latitude": start[1]},
        "itinerary": [{"name": place}],
        "url": f"https://www.myswitzerland.com/en/experiences/route/{identifier}/",
        "provider": [{"name": "Tourismus Testtal", "url": "https://testtal.example"}],
        "switzerlandMobility": {
            "route": number,
            "url": f"https://schweizmobil.ch/en/cross-country-skiing/route-{number}",
        },
        "specs": {"distance": 10},
    }


def line(*points: list[float]) -> dict:
    return {"features": [{"geometry": {"type": "LineString", "coordinates": list(points)}}]}


def trail(id: str, point: list[float], samples: list[list[float]], kind: str = "ski") -> dict:
    return {"id": id, "kind": kind, "point": point, "samples": samples, "km": 5}


def node(id: int, where: list[float], **tags: str) -> dict:
    return {"type": "node", "id": id, "lon": where[0], "lat": where[1], "tags": tags}


def test_route_starts_close_together_are_one_centre_named_after_osm() -> None:
    routes = xc.routes(
        {
            "tours": [
                tour("a", "Loipe A", at(0), 901, "Testdorf"),
                tour("b", "Loipe B", at(0.01), 902, "Testdorf"),  # ~770 m away: the same centre
                tour("c", "Loipe C", at(0.2), 903, "Weitweg"),  # ~15 km away: its own
            ],
            "geo": {"a": line(at(0), at(0.05))},
        }
    )
    osm = {
        "elements": [
            node(1, at(0.005), name="Langlaufzentrum Testdorf", website="https://llz.example"),
            node(
                2, at(0.006), amenity="parking", name="Langlaufzentrum Testdorf"
            ),  # its parking, not a centre
            node(3, at(0.004), shop="sports", rental="nordic_ski", name="Sport Testdorf"),
            node(4, at(0.006), amenity="restaurant"),
            node(5, at(0.1), amenity="toilets"),  # too far
        ]
    }
    rows = [
        trail("t1", at(0.002), [at(0.002), at(0.02), at(0.04)]),
        trail("t2", at(0.2), [at(0.2)]),
        trail("s1", at(0.003), [], kind="sledge"),
    ]
    webcams = [
        {
            "geometry": {"coordinates": at(0.02)},
            "properties": {"id": "w1", "name": "Testcam", "page": "https://cam.example"},
        }
    ]
    found = xc.centres(routes, osm, rows, webcams, None)
    assert [c["name"] for c in found] == ["Cross-country skiing at Weitweg", "Langlaufzentrum Testdorf"]
    testdorf = found[1]
    assert testdorf["point"] == at(0.005)
    assert testdorf["trails"] == ["t1"]
    assert [r["number"] for r in testdorf["routes"]] == ["901", "902"]
    assert testdorf["rental"] == ["Sport Testdorf"]
    assert testdorf["services"] == ["food", "parking"]
    assert testdorf["webcam"] == {"id": "w1", "name": "Testcam", "page": "https://cam.example"}
    assert testdorf["website"] == "https://llz.example"
    assert [c["id"] for c in found] == ["c1", "c2"]


def test_a_trail_on_a_route_gets_its_number() -> None:
    routes = xc.routes(
        {
            "tours": [tour("a", "Loipe A", at(0), 901, "Testdorf")],
            "geo": {"a": line(at(0), at(0.05))},
        }
    )
    rows = [
        trail("on", at(0), [at(0), at(0.02), at(0.04)]),
        trail("half", at(0), [at(0), at(0, 0.02), at(0, 0.03)]),  # 1 of 3 on it
        trail("none", at(0), []),
    ]
    by_trail = xc.match(rows, routes)
    assert list(by_trail) == ["on"]
    assert by_trail["on"][0]["number"] == "901"
    assert "line" not in by_trail["on"][0]


def test_walk_time_and_centre_names() -> None:
    assert xc.walk_min(1000) == 20  # 1.3 km at 4 km/h
    assert xc.is_centre({"name": "Centre nordique des Cernets"})
    assert not xc.is_centre({"name": "Langlaufzentrum Loipe", "piste:type": "nordic"})
    assert not xc.is_centre({"name": "Hotel Post"})
