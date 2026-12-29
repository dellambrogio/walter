"""Tests for SchweizMobil's routes' lines (no network, no file)."""

import sys
from pathlib import Path

import shapely

sys.path.insert(0, str(Path(__file__).parents[1]))
import schweizmobil_routes  # noqa: E402

X, Y = 2_600_000, 1_200_000
RHONE, SEEN, LOCAL = ("1", "Rhone-Route"), ("9", "Seen-Route"), ("104", "Genève–Salève")


def line(*xs: int) -> shapely.LineString:
    return shapely.LineString([(X + x, Y) for x in xs])


def found(routes: list) -> dict[tuple, dict]:
    features = schweizmobil_routes.collection(routes, [])["features"]
    return {tuple(r.split(" ")[0] for r in f["properties"]["routes"].split("\n")): f for f in features}


def test_a_shared_stretch_is_drawn_once_with_all_its_routes() -> None:
    stretches = found([(LOCAL, line(100, 200, 300)), (RHONE, line(0, 100, 200)), (SEEN, line(100, 200))])
    assert set(stretches) == {("1",), ("1", "9", "104"), ("104",)}
    assert (
        stretches[("1", "9", "104")]["properties"]["routes"]
        == "1 Rhone-Route\n9 Seen-Route\n104 Genève–Salève"
    )


def test_there_and_back_on_the_same_road_is_one_line() -> None:
    stretches = found([(RHONE, line(0, 100, 200)), (RHONE, line(200, 100, 0))])
    lines = stretches[("1",)]["geometry"]["coordinates"]
    assert len(lines) == 1 and len(lines[0]) == 2  # and its middle point, on a straight line, is gone


def test_a_way_back_of_its_own_is_kept() -> None:
    back = shapely.LineString([(X + 200, Y), (X + 100, Y + 80), (X, Y)])
    lines = found([(RHONE, line(0, 200)), (RHONE, back)])[("1",)]["geometry"]["coordinates"]
    assert sum(len(points) - 1 for points in lines) == 3  # one stretch there, two back


def test_a_stretch_with_another_way_is_apart() -> None:
    ways = [(None, line(0, 100)), (("unpaved", True), line(200, 100)), (("transport", "bus"), line(200, 300))]
    features = schweizmobil_routes.collection([(RHONE, line(0, 100, 200, 300))], ways)["features"]
    kinds = [{k: v for k, v in f["properties"].items() if k != "routes"} for f in features]
    assert kinds == [{}, {"unpaved": True}, {"transport": "bus"}]


def test_what_a_way_is() -> None:
    assert schweizmobil_routes.way("paved", 0, "") is None
    assert schweizmobil_routes.way("unpaved", 0, "") == ("unpaved", True)
    assert schweizmobil_routes.way("unpaved", 1, "") == ("singletrail", True)
    assert schweizmobil_routes.way("", 0, "Luftseilbahn") == ("transport", "cable car")
    assert schweizmobil_routes.way("", 0, "Anderes Verkehrsmittel") == ("transport", "public transport")


def test_coordinates_are_wgs84() -> None:
    lon, lat = found([(RHONE, line(0, 100))])[("1",)]["geometry"]["coordinates"][0][0]
    assert (round(lon, 3), round(lat, 3)) == (7.439, 46.951)
