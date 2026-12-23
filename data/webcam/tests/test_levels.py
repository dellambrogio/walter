import json
import math
import random
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parents[1]))
import bundle  # noqa: E402
from levels import ALL_LEVEL, FIRST_LEVEL, SPACING_PX, WORLD_PX, Candidate, levels, mercator, quality  # noqa: E402
from sources import meteoswiss  # noqa: E402
from tourism import Tourism  # noqa: E402


def geojson(path: Path, *features: tuple[Any, dict[str, Any]]) -> None:
    path.parent.mkdir(exist_ok=True)
    feats = [
        {"geometry": {"type": "Point" if isinstance(c[0], float) else "LineString", "coordinates": c},
         "properties": p}
        for c, p in features
    ]  # fmt: skip
    path.write_text(json.dumps({"type": "FeatureCollection", "features": feats}))


def test_what_is_around_makes_a_place_touristic(tmp_path: Path) -> None:
    resort, village = [8.0, 46.6], [8.5, 46.6]
    geojson(
        tmp_path / "places" / "hotels.geojson",
        (resort, {"detail": "Hotel, 5 stars"}),
        (resort, {"detail": "Hotel"}),
        (village, {"detail": "Hotel, 3 stars"}),
    )
    geojson(tmp_path / "lifts.geojson", ([[8.01, 46.6, 900.0], [8.2, 46.6, 2000.0]], {}))
    t = Tourism(tmp_path)
    assert (t.at(8.0, 46.6), t.at(8.5, 46.61), t.at(9.0, 46.6)) == (4.5, 1.0, 0.0)


def test_quality() -> None:
    a = "https://a.example.ch/a.jpg"
    assert [quality("ab12", None, None), quality(None, a, 1920), quality(None, a, 640)] == [3, 2, 1]
    assert [quality(None, a, None), quality(None, None, None)] == [1, 0]


def test_the_better_picture_first_then_the_more_touristic_place() -> None:
    sharp, panorama, link = levels(
        [Candidate(8.03, 46, 2, 0), Candidate(8.02, 46, 3, 0), Candidate(8.0105, 46, 0, 99)]
    )
    assert (panorama.level, panorama.rank) == (FIRST_LEVEL, 0)
    assert FIRST_LEVEL < sharp.level < link.level == ALL_LEVEL
    assert (sharp.rank, link.rank) == (1, 2)
    quiet, resort = levels([Candidate(8, 46, 2, 1), Candidate(8.1, 46, 2, 50)])
    assert resort.level == FIRST_LEVEL < quiet.level


def test_one_without_a_picture_comes_last_even_alone() -> None:
    alone, small = levels([Candidate(7, 46, 0, 99), Candidate(9, 47, 1, 0)])
    assert (alone.level, alone.rank) == (ALL_LEVEL, 1)
    assert (small.level, small.rank) == (FIRST_LEVEL, 0)


def test_apart_on_the_screen_without_gaps_and_all_in_the_end() -> None:
    rng = random.Random(1969)
    cams = [Candidate(rng.uniform(6, 10), rng.uniform(46, 47.5), rng.randint(1, 3), 0) for _ in range(120)]
    cams += [
        Candidate(rng.uniform(8, 8.03), rng.uniform(46.5, 46.52), 1, 0) for _ in range(80)
    ]  # a village's
    found = levels(cams)
    at = [mercator(c.lon, c.lat) for c in cams]
    for zoom in range(FIRST_LEVEL, ALL_LEVEL):
        apart = SPACING_PX / (WORLD_PX * 2**zoom)
        on = [i for i, f in enumerate(found) if f.level <= zoom]
        for i in range(len(cams)):
            near = any(math.dist(at[i], at[o]) < apart for o in on if o != i)
            assert near == (i not in on)
    assert max(f.level for f in found) == ALL_LEVEL


def test_the_bundle_has_the_levels_of_both(tmp_path: Path) -> None:
    def cam(name: str, lon: float, backend: str) -> Any:  # noqa: ANN401
        viewer = {"kind": "roundshot", "id": backend, "still": None}
        return {"id": name, "name": name, "page": f"https://{name}.example.ch/", "host": "x",
                "verdict": "viewer", "image": None, "viewer": viewer, "lon": lon, "lat": 46.0}  # fmt: skip

    data = {
        "features": [
            {"id": "ABC", "geometry": {"coordinates": [2600000, 1200000]},
             "properties": {"description": "<a href='https://backend.roundshot.com/cams/aaaa1111bbbb/default'>"}},
            {"id": "NOP", "geometry": {"coordinates": [2600000, 1200000]}, "properties": {}},
        ]
    }  # fmt: skip
    meteo = meteoswiss.stations(data)
    assert [(s["id"], round(s["lon"], 2), round(s["lat"], 2)) for s in meteo] == [("ABC", 7.44, 46.95)]
    path = tmp_path / "webcams.geojson"
    cams = [cam("twin", 9.0, "aaaa1111bbbb"), cam("near", 9.001, "cccc2222dddd")]
    assert bundle.write(cams, meteo, path) == 2
    out = json.loads(path.read_text())
    assert out["meteoswiss"] == {"ABC": [6, 0]}
    twin, near = (f["properties"] for f in out["features"])
    assert (near["level"], near["rank"]) == (6, 1)  # MeteoSwiss's twin takes no room
    assert twin["level"] == ALL_LEVEL
    assert "width" not in near
