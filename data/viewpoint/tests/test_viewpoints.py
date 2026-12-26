import json
import sqlite3
import sys
import threading
import urllib.error
import urllib.request
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import numpy as np
import pytest

sys.path[:0] = [str(Path(__file__).parents[1]), str(Path(__file__).parents[1] / "ui")]
import direction  # noqa: E402
import names  # noqa: E402
import score as scoring  # noqa: E402
import view as views  # noqa: E402
import viewpoints  # noqa: E402
import viewpoints_server  # noqa: E402
from tourism import Tourism  # noqa: E402

NO_PEAKS = np.empty((0, 3))
X, Y = 2_600_000.0, 1_200_000.0
SIDE = 500  # cells: 40 km, the viewpoint in the middle


def terrain(ground: float = 500.0) -> views.Terrain:
    heights = np.full((SIDE, SIDE), ground, dtype="float32")
    half = SIDE / 2 * views.CELL_M
    return views.Terrain(heights, X - half, Y + half)


def wall(t: views.Terrain, height: float) -> None:
    """A ridge across the whole north, 4 km away."""
    row = SIDE // 2 - round(4000 / views.CELL_M)
    t.heights[row - 1 : row + 1, :] = height


def test_a_summit_sees_farther_than_the_plain() -> None:
    t = terrain()
    low = t.view(X, Y, NO_PEAKS)
    t.heights[SIDE // 2, SIDE // 2] = 1500
    high = t.view(X, Y, NO_PEAKS)
    assert (low.above_m, low.ground_m) == (0, 500)
    assert high.far_km > 15 > low.far_km
    assert high.above_m > 990 and high.open == 1


def test_a_ridge_hides_what_is_behind_it() -> None:
    t = terrain()
    t.heights[SIDE // 2, SIDE // 2] = 700
    peaks = np.array([[X, Y + 10_000, 900], [X, Y - 10_000, 900], [X, Y + 10_000, 9000]])
    assert t.view(X, Y, peaks).peaks == 3
    wall(t, 1500)
    v = t.view(X, Y, peaks)
    assert v.peaks == 2  # the low one to the north is gone, the high one looks over the ridge
    assert v.rose[0] < 5 < v.rose[36]  # north, south
    assert len(v.rose) == views.SECTORS


def test_the_mapped_height_counts_unless_it_is_a_mistake() -> None:
    t = terrain()
    assert t.view(X, Y, NO_PEAKS, mapped_m=560).ground_m == 560
    assert t.view(X, Y, NO_PEAKS, mapped_m=5600).ground_m == 500
    assert t.view(X, Y, NO_PEAKS, tower_m=30).far_km > t.view(X, Y, NO_PEAKS).far_km


def test_the_score_goes_up_with_each_part_and_stops_at_100() -> None:
    assert sum(scoring.WEIGHTS.values()) == 100
    assert sum(scoring.VIEW_WEIGHTS.values()) == pytest.approx(1)
    assert sum(scoring.KNOWN_WEIGHTS.values()) == pytest.approx(1)
    base = scoring.score(0.5, 0.3, 5).score
    assert scoring.score(0.6, 0.3, 5).score > base
    assert scoring.score(0.5, 0.7, 5).score > base
    assert scoring.score(0.5, 0.3, 9).score > base
    assert scoring.score(1, 1, 1e6).score == 100
    assert scoring.score(0, 0, 0).score == 0


def element(n: int, lon: float, **tags: str) -> dict[str, Any]:
    return {
        "type": "node",
        "id": n,
        "lon": lon,
        "lat": 46.95,
        "tags": {"tourism": "viewpoint"} | {k.replace("__", ":"): v for k, v in tags.items()},
    }


@pytest.fixture
def made(tmp_path: Path) -> list[viewpoints.Viewpoint]:
    elements = [
        element(1, 7.44),
        element(2, 7.4401, name="Turm", man_made="tower", height="30 m", wikipedia="de:Turm"),
        element(3, 7.45, access="private"),
        element(4, 7.46, amenity="drinking_water"),
        element(5, 7.47, amenity="shelter", name="<b>Hütte</b>"),
    ]
    found = viewpoints.found(elements, {}, terrain(), NO_PEAKS, Tourism(tmp_path))
    viewpoints.give_levels(found)
    return found


def test_the_better_of_two_neighbours_shows_first(made: list[viewpoints.Viewpoint]) -> None:
    by_id = {v["row"]["id"]: v for v in made}
    assert list(by_id) == ["node/1", "node/2", "node/3", "node/5"]  # the fountain is one of the waters
    plain, tower, closed = (by_id[f"node/{n}"]["row"] for n in (1, 2, 3))
    assert (tower["kind"], tower["tower_m"], tower["rank"], tower["level"]) == ("tower", 30.0, 0, 6)
    assert plain["level"] == 13
    assert (closed["rank"], closed["level"]) == (None, None)
    assert by_id["node/2"]["feature"]["properties"] == {
        "name": "Turm",
        "wikipedia": "https://de.wikipedia.org/wiki/Turm",
        "facing": by_id["node/2"]["row"]["facing_deg"],
        "level": 6,
        "rank": 0,
    }


@pytest.fixture
def site(made: list[viewpoints.Viewpoint], tmp_path: Path) -> Iterator[str]:
    path = tmp_path / "raw" / "viewpoints.db"
    viewpoints.save(made, {"osm": "2026-12-12T00:00:00Z"}, path)
    viewpoints.save(made, {"osm": "2026-12-13T00:00:00Z"}, path)  # again, over the old one
    server = viewpoints_server.serve(path, 0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()
    server.server_close()


def get(url: str, host: str | None = None) -> Any:  # noqa: ANN401
    request = urllib.request.Request(url, headers={"Host": host} if host else {})
    with urllib.request.urlopen(request, timeout=10) as r:
        return json.load(r)


def test_the_page_gets_the_list_and_one_with_its_details(site: str) -> None:
    all_ = get(f"{site}/api/viewpoints")
    assert all_["about"] == {"osm": "2026-12-13T00:00:00Z"}
    assert [v["id"] for v in all_["viewpoints"]][0] == "node/2"
    one = get(f"{site}/api/viewpoint?id=node/5")
    assert one["tags"]["name"] == "<b>Hütte</b>" and len(one["rose"]) == views.SECTORS


def test_only_this_machine_and_only_what_there_is(site: str) -> None:
    for url, host, status in (("viewpoint?id=node/9", None, 404), ("viewpoints", "evil.example", 403)):
        with pytest.raises(urllib.error.HTTPError) as e:
            get(f"{site}/api/{url}", host)
        assert e.value.code == status


def test_the_database_is_opened_read_only(site: str, tmp_path: Path) -> None:
    db = viewpoints_server.connect(tmp_path / "raw" / "viewpoints.db")
    with pytest.raises(sqlite3.OperationalError):
        db.execute("DELETE FROM viewpoints")
    db.close()


def test_a_name_on_the_spot_or_near_it() -> None:
    places = [
        names.Place("Stock", "Gipfel", 0, 0),
        names.Place("Weid", "Flurname swisstopo", 200, 0),
        names.Place("Dorf", "Ort", 3000, 0),
        names.Place("Altturm", "Turm", 6000, 0),
    ]
    points = [
        (60.0, 0.0),
        (10.0, 0.0),
        (240.0, 0.0),
        (3250.0, 0.0),
        (3400.0, 0.0),
        (6080.0, 0.0),
        (9000.0, 0.0),
    ]
    given = names.give(points, places)
    assert [g and g.name for g in given] == [
        "Viewpoint near Stock",  # the summit's name goes to the closer one
        "Stock",
        "Viewpoint near Weid",
        "Viewpoint near Dorf",
        "Viewpoint near Dorf",
        None,  # 80 m from a tower isn't on it, and towers are no landmark for "near"
        None,
    ]
    assert given[1] == ("Stock", "Gipfel", 10)


def test_given_names_leave_openstreetmaps_and_the_score_alone(made: list[viewpoints.Viewpoint]) -> None:
    before = {v["row"]["id"]: v["row"]["score"] for v in made}
    x, y = views.swiss().transform(7.44, 46.95)
    viewpoints.give_names(made, [names.Place("Bühl", "Huegel", x, y)])
    by_id = {v["row"]["id"]: v for v in made}
    assert by_id["node/1"]["row"]["name"] is None and by_id["node/1"]["row"]["given"] == "Bühl"
    properties = by_id["node/1"]["feature"]["properties"]
    assert (properties["name"], properties["name_from"]) == ("Bühl", "swisstopo")
    assert "name_from" not in by_id["node/2"]["feature"]["properties"]
    assert {i: v["row"]["score"] for i, v in by_id.items()} == before


def test_the_best_view_is_to_the_high_peaks_unless_the_map_says_another_way() -> None:
    t = terrain()
    t.heights[SIDE // 2, SIDE // 2] = 1500
    giant = [X + 12_000, Y, 4500]  # east
    crowd = [[X + 200 * i, Y + 15_000, 1000] for i in range(-20, 21)]  # small ones, north
    peaks = np.array([giant, *crowd])
    assert abs(t.view(X, Y, peaks).facing_deg - 90) <= 30
    west = t.view(X, Y, peaks, allowed=direction.allowed("W")).facing_deg
    assert 255 <= west <= 285


@pytest.mark.parametrize(
    ("tag", "inside", "outside"),
    [
        ("180", [170, 190], [0, 150, 210]),
        ("sw", [225], [45, 180]),
        ("270-90", [310, 0, 50], [180, 280, 80]),  # over north, 30 degrees in from its ends
        ("W-NE", [310, 0], [90, 180]),
        ("0;180", [0, 180], [90, 270]),
        ("40-60", [50], [40, 60]),
    ],
)
def test_the_directions_openstreetmap_gives(tag: str, inside: list[int], outside: list[int]) -> None:
    rays = direction.allowed(tag)
    assert rays is not None
    assert all(rays[d * 2] for d in inside) and not any(rays[d * 2] for d in outside)


@pytest.mark.parametrize("tag", [None, "", "0-360", "nach Osten", "-100", "400"])
def test_any_way_when_the_direction_says_nothing(tag: str | None) -> None:
    assert direction.allowed(tag) is None
