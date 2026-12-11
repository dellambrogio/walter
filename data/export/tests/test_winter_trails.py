"""Tests for the ski trails and sledge runs as whole trails (made-up pieces, no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import winter_trails as w  # noqa: E402

LON, LAT = 8.0, 46.5
DX = 0.001  # ~77 m east
DY = 0.001  # ~111 m north


def pt(x: float, y: float) -> dict[str, float]:
    return {"lon": round(LON + x * DX, 6), "lat": round(LAT + y * DY, 6)}


def way(id: int, points: list[tuple[float, float]], sport: str = "nordic", **tags: str) -> dict:
    return {
        "type": "way",
        "id": id,
        "geometry": [pt(*p) for p in points],
        "tags": {"piste:type": sport} | tags,
    }


def route(
    id: int, members: list[tuple[int, list[tuple[float, float]]]], sport: str = "nordic", **tags: str
) -> dict:
    return {
        "type": "relation",
        "id": id,
        "tags": {"route": "piste", "piste:type": sport} | tags,
        "members": [{"type": "way", "ref": ref, "geometry": [pt(*p) for p in pts]} for ref, pts in members],
    }


def found(*elements: dict) -> dict[str, w.Trail]:
    trails, _ = w.trails({"elements": list(elements)})
    return {t.id: t for t in trails}


def test_a_route_is_a_trail_with_its_name_and_its_members_in_order() -> None:
    t = found(route(5, [(2, [(5, 0), (10, 0)]), (1, [(0, 0), (5, 0)])], name="Loipe Test"))["r5"]
    assert (t.kind, t.name, t.loop) == ("ski", "Loipe Test", False)
    assert t.path and len(t.path) == 3  # 0 → 5 → 10, the shared point once
    assert round(t.m) in range(760, 780)


def test_a_route_shorter_than_300_m_isnt_listed() -> None:
    assert found(route(5, [(1, [(0, 0), (3, 0)])])) == {}  # ~230 m


def test_touching_pieces_are_one_trail_named_after_the_smallest_way() -> None:
    trails = found(
        way(30, [(0, 0), (4, 0)], **{"piste:name": "Talloipe"}),
        way(20, [(4.1, 0), (8, 0)]),  # ~8 m from the other's end: touches
        way(40, [(0, 20), (6, 20)]),  # far away: a trail of its own
        sled := way(50, [(0, 0), (0, 4)], "sled"),  # another sport: not joined to the ski trail
    )
    assert set(trails) == {"w20", "w40", "w50"}
    assert trails["w20"].name == "Talloipe" and len(trails["w20"].pieces) == 2
    assert trails["w50"].kind == "sledge" and sled


def test_a_short_unnamed_group_touching_a_route_is_its_connector() -> None:
    trails = found(
        route(5, [(1, [(0, 0), (10, 0)])], name="Hauptloipe"),
        way(2, [(5, 0), (5, 8)]),  # ~0.9 km spur from the route: not listed
        way(3, [(5, 30), (5, 40)], **{"piste:name": "Waldloipe"}),  # named, far: listed
    )
    assert set(trails) == {"r5", "w3"}


def test_road_names_arent_trail_names() -> None:
    assert w.piste_name({"name": "Hauptstrasse", "highway": "residential"}) is None
    assert w.piste_name({"name": "Rundloipe"}) == "Rundloipe"
    assert w.piste_name({"piste:name": "Nachtloipe", "name": "Feldweg", "highway": "track"}) == "Nachtloipe"


def piece(id: int, points: list[tuple[float, float]]) -> w.Piece:
    p = w.piece({"id": id, "geometry": [pt(*q) for q in points]}, {})
    assert p
    return p


def test_shape_line_loop_network_and_bridged_gaps() -> None:
    line = w.chain(
        [piece(1, [(0, 0), (5, 0)]), piece(2, [(10, 0), (5, 0)])]
    )  # second piece the other way round
    assert line and not line[1] and [round((p[0] - LON) / DX) for p in line[0]] == [0, 5, 10]
    loop = w.chain([piece(1, [(0, 0), (5, 0)]), piece(2, [(5, 0), (5, 5)]), piece(3, [(5, 5), (0, 0)])])
    assert loop and loop[1]
    branch = [piece(1, [(0, 0), (5, 0)]), piece(2, [(5, 0), (10, 0)]), piece(3, [(5, 0), (5, 5)])]
    assert w.chain(branch) is None
    gap = w.chain([piece(1, [(0, 0), (5, 0)]), piece(2, [(5.4, 0), (10, 0)])])  # ~30 m between loose ends
    assert gap and len(gap[0]) == 4
    apart = [piece(1, [(0, 0), (5, 0)]), piece(2, [(6, 0), (10, 0)])]  # ~77 m: two parts
    assert w.chain(apart) is None


def test_facts_by_most_length_and_the_routes_own() -> None:
    t = w.Trail(
        "w1",
        "ski",
        [
            w.Piece(1, [(0, 0), (900, 0)], [], {"piste:grooming": "skating", "piste:difficulty": "easy"}),
            w.Piece(
                2,
                [(0, 0), (100, 0)],
                [],
                {"piste:grooming": "classic", "piste:lit": "yes", "piste:oneway": "yes"},
            ),
        ],
        {},
    )
    assert w.by_length(t, "piste:grooming", w.STYLE) == "skating"
    assert w.by_length(t, "piste:difficulty", w.DIFFICULTY) == "easy"
    assert w.lit(t) and not w.oneway(t)
    t.tags = {"piste:difficulty": "advanced"}
    assert w.by_length(t, "piste:difficulty", w.DIFFICULTY) == "difficult"


def test_the_nearest_station() -> None:
    stops = w.Stops([("Near", (1000.0, 0.0)), ("Far", (9000.0, 0.0)), ("Corner", (3900.0, 3900.0))])
    assert stops.nearest((0.0, 0.0)) == ("Near", (1000.0, 0.0))
    assert stops.nearest((4100.0, 3700.0)) == ("Corner", (3900.0, 3900.0))  # in the next cell
    assert w.Stops([]).nearest((0.0, 0.0)) is None


# --- heights and time (a made-up terrain) ---


def test_samples_every_10_m_and_the_end() -> None:
    pts = w.samples([(0.0, 0.0), (25.0, 0.0)])
    assert [round(x) for x, _ in pts] == [0, 10, 20, 25]


def test_a_climb_on_made_up_terrain() -> None:
    # a 1 km line east, rising 100 m over its first half, then flat
    t = w.Trail("w1", "ski", [piece(1, [(0, 0), (13, 0)])], {})
    t.path, t.loop = w.chain(t.pieces) or ([], False)
    x0 = t.pieces[0].xy[0][0]

    def height(x: float, y: float) -> float:
        return 1000 + min(max(x - x0, 0), 500) * 0.2

    h = w.heights(t, height)
    assert (h["low_m"], h["top_m"]) == (1000, 1100)
    assert abs(h["ascent"] - 100) <= 2 and h["descent"] <= 2
    assert h["steepest"] == 20  # 20 m over 100 m
    assert h["profile"]["step_m"] == 20 and h["profile"]["elevations"][0] < 1005
    # as long as the line (regression: the points were every 20 m but said 25, the profile a quarter too long)
    assert abs((len(h["profile"]["elevations"]) - 1) * h["profile"]["step_m"] - 1000) <= 20


def test_a_network_has_its_height_range_only() -> None:
    t = w.Trail(
        "w1", "ski", [piece(1, [(0, 0), (5, 0)]), piece(2, [(5, 0), (10, 0)]), piece(3, [(5, 0), (5, 5)])], {}
    )
    h = w.heights(t, lambda x, y: 1500.0)
    assert h == {"low_m": 1500, "top_m": 1500}


def test_no_heights_abroad() -> None:
    t = w.Trail("w1", "ski", [piece(1, [(0, 0), (5, 0)])], {})
    t.path, t.loop = w.chain(t.pieces) or ([], False)
    assert w.heights(t, lambda x, y: float("nan")) == {}


def test_time_on_a_trail() -> None:
    assert w.time_h("ski", 10, "skating", 0, 0) == 1.0
    assert w.time_h("ski", 8, "classic", 600, 600) == 2.0  # 1 h on the flat, 1 h for the climb
    # a sledge run of 4 km and 400 m down: walk up (1 h flat, 1.33 h up: 1.33 + 0.5) and ride down 4/15 h
    assert round(w.time_h("sledge", 4, None, 0, 400), 2) == round(400 / 300 + 0.5 + 4 / 15, 2)


def test_the_shortest_trail_opens() -> None:
    a = w.Trail("r1", "ski", [piece(1, [(0, 0), (10, 0)]), piece(2, [(10, 0), (20, 0)])], {})
    b = w.Trail("r2", "ski", [piece(2, [(10, 0), (20, 0)])], {})
    assert w.way_trails([a, b]) == {("ski", 1): "r1", ("ski", 2): "r2"}


def test_a_sledge_run_goes_downhill() -> None:
    t = w.Trail("w1", "sledge", [piece(1, [(0, 0), (10, 0)])], {})
    t.path, t.loop = w.chain(t.pieces) or ([], False)
    x0 = t.pieces[0].xy[0][0]
    w.downhill(t, lambda x, y: 1000 + (x - x0) * 0.3)  # rising to the east
    assert t.path[0][0] > t.path[-1][0]  # starts in the east, at the top


def test_closed_trails_arent_listed() -> None:
    assert w.closed({"abandoned": "yes"}) and w.closed({"access": "no", "access:note": "closed"})
    assert w.closed({"name": "(stillgelegt) Rodelbahn Testalp"}) and w.closed(
        {"name": "Loipe Test (Alter Verlauf bis 1969)"}
    )
    assert not w.closed({"access": "no", "railway": "abandoned", "name": "Bahntrasse-Loipe"})
    trails = found(
        route(5, [(1, [(0, 0), (10, 0)])], name="Loipe Test (Alter Verlauf bis 1969)"),
        way(2, [(0, 10), (10, 10)], "sled", abandoned="yes", name="Rodelbahn Testalp"),
        route(6, [(3, [(0, 20), (10, 20)]), (4, [(10, 20), (20, 20)])], name="Loipe Neu"),
        way(4, [(10, 20), (20, 20)], access="no", **{"access:note": "closed"}),
    )
    assert list(trails) == ["r6"]
    assert [p.id for p in trails["r6"].pieces] == [3]  # its closed member left out


def test_wind_points_about_one_per_km_and_at_most_30() -> None:
    # a 5 km straight piece: its start and every km (LV95 metres; WGS84 made up alongside)
    xy = [(float(x), 0.0) for x in range(0, 5001, 250)]
    lonlat = [(8.0 + x / 100_000, 46.0) for x, _ in xy]
    t = w.Trail("t", "ski", [w.Piece(1, xy, lonlat)], {})
    points = w.wind_points(t)
    assert points == [[8.0, 46.0], [8.01, 46.0], [8.02, 46.0], [8.03, 46.0], [8.04, 46.0], [8.05, 46.0]]
    # a long one: 30, its start and its end among them
    xy = [(float(x), 0.0) for x in range(0, 100_001, 500)]
    lonlat = [(8.0 + x / 100_000, 46.0) for x, _ in xy]
    long = w.wind_points(w.Trail("l", "ski", [w.Piece(1, xy, lonlat)], {}))
    assert len(long) == 30 and long[0] == [8.0, 46.0] and long[-1] == [9.0, 46.0]
