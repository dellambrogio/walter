"""Tests for SchweizMobil's routes' lines (no network, no file)."""

import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np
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


def route(number: str, **more: object) -> SimpleNamespace:
    row = {"NrR": number, "NameR": "Rhone-Route", "AOrt": "Andermatt", "ZOrt": "Genève", "LaengeR": 350}
    row |= {"HoeheAufR": 3500, "HoeheAbR": 4500, "KonditionR": "medium", "TechnikR": None}
    row |= {"Richtung": "beide"}
    return SimpleNamespace(**(row | more))


def stage(number: str, nr: int, start: str, end: str) -> SimpleNamespace:
    row = {"NrR": number, "NrEtappe": nr, "NameS": start, "NameZ": end, "DistanzE": 38}
    return SimpleNamespace(**row, HoeheAufE=1000, HoeheAbE=1100)


def test_a_route_there_and_back_has_its_facts_once_and_its_stages_in_order() -> None:
    stages = [stage("1", 2, "Oberwald", "Brig"), stage("1", 1, "Andermatt", "Oberwald")] * 2
    facts = schweizmobil_routes.facts([route("1"), route("1")], stages)
    assert list(facts) == ["1"]
    assert facts["1"]["km"] == 350 and facts["1"]["ascent"] == 3500 and facts["1"]["descent"] == 4500
    assert [s["to"] for s in facts["1"]["stages"]] == ["Oberwald", "Brig"]
    assert [s["nr"] for s in facts["1"]["stages"]] == [1, 2]
    assert "technique" not in facts["1"] and "oneway" not in facts["1"]


def test_a_route_of_one_stage_has_no_list_of_them() -> None:
    one_way = route("48", TechnikR="difficult", Richtung="nur in Richtung Start - Ziel")
    fact = schweizmobil_routes.facts([one_way], [stage("48", 0, "Balzers", "Ruggell")])["48"]
    assert "stages" not in fact and fact["technique"] == "difficult" and fact["oneway"] is True


def test_a_routes_line_is_its_stages_one_after_the_other_less_the_variants() -> None:
    def leg(a: int, b: int) -> shapely.LineString:
        return shapely.LineString([(X + a, Y, 500), (X + b, Y, 600)])

    points = schweizmobil_routes.travelled([leg(0, 5000), leg(5010, 9000), leg(0, 800)])
    assert [int(x) - X for x in points[:, 0]] == [0, 5000, 5010, 9000]


def test_the_profile_and_the_surfaces_along_a_route() -> None:
    points = np.array([(X, Y, 500), (X + 600, Y, 560), (X + 1000, Y, 520)], dtype=float)
    kinds = dict.fromkeys(schweizmobil_routes.segments(line(0, 600)), "paved")
    found = schweizmobil_routes.along(points, kinds, roads((line(5000, 6000), 9000)))
    assert found["profile"]["step_m"] == 50 and len(found["profile"]["elevations"]) == 21
    assert found["profile"]["elevations"][0] == 500 and found["profile"]["elevations"][12] == 560
    assert found["surface"] == {"paved": 0.6, "unknown": 0.4}
    assert found["ways"] == [["paved", 12], ["unknown", 8]]


def test_a_way_not_known_is_not_called_paved() -> None:
    assert schweizmobil_routes.surface("paved", 0, "") == "paved"
    assert schweizmobil_routes.surface("unknown", 0, "") == "unknown"
    assert schweizmobil_routes.surface("paved", 1, "") == "singletrail"
    assert schweizmobil_routes.surface("", 0, "Bus") == "transport"


def roads(*of: tuple[shapely.LineString, int]) -> schweizmobil_routes.Roads:
    vehicles = np.array([v for _, v in of], dtype=float)
    return schweizmobil_routes.Roads(shapely.STRtree([g for g, _ in of]), vehicles, vehicles / 10)


def test_how_busy_a_routes_roads_are() -> None:
    beside = shapely.LineString([(X + 400, Y + 12), (X + 800, Y + 12)])
    across = shapely.LineString([(X + 900, Y - 500), (X + 900, Y + 500)])
    model = roads((line(0, 400), 6000), (beside, 20000), (across, 30000))
    points = np.array([(X + x, Y, 500) for x in range(0, 1601, 50)], dtype=float)
    of = ["paved"] * 28 + ["transport"] * 4
    found = schweizmobil_routes.traffic(points, of, np.full(32, 50.0), 32, model)
    assert found["km"] == {"busy": 0.4, "beside": 0.4, "small": 0.6, "transport": 0.2}
    assert found["runs"] == [["busy", 8], ["beside", 8], ["small", 12], ["transport", 4]]
    assert found["busiest"] == [6000, 600]


def test_a_route_off_the_models_roads_has_no_busiest() -> None:
    points = np.array([(X, Y, 500), (X + 1000, Y, 500)], dtype=float)
    found = schweizmobil_routes.traffic(
        points, ["paved"], np.array([1000.0]), 20, roads((line(9000, 9500), 10))
    )
    assert found == {"km": {"small": 1.0}, "runs": [["small", 20]]}
