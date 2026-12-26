"""The viewpoints' database: each one of OpenStreetMap's with its view, its score and the zoom it shows from.

    just viewpoints       # some seconds, no network once the terrain model is there

Reads what `just export-static` left: OpenStreetMap's answer (data/raw/osm/places.json), swissNAMES3D, the
peaks and the bundle's hotels, sights and lifts. Writes raw/viewpoints.db, anew each time, and the app's
places/viewpoints.geojson. export_static.py runs it too, at its end.
"""

import json
import sqlite3
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, TypedDict

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "webcam"), str(HERE.parent / "export")]
import direction  # noqa: E402
import levels  # noqa: E402  (webcam)
import names  # noqa: E402
import osm_places  # noqa: E402  (export)
import score as scoring  # noqa: E402
import view as views  # noqa: E402
from tourism import Tourism  # noqa: E402  (webcam)

ROOT = HERE.parents[1]
STATIC = ROOT / "data/processed/static"
DB = HERE / "raw" / "viewpoints.db"
CLOSED = ("private", "no")  # `access`: in the database, not in the app
TOWER_MAX_M = 40.0  # a taller one is a transmitter, its platform lower than its top
THREADS = 6
LOW_SCORE = 12.0  # less: hardly a view and nothing known, so only once all show

SCHEMA = """
CREATE TABLE about (key TEXT PRIMARY KEY, value);
CREATE TABLE viewpoints (
    id TEXT PRIMARY KEY,   -- the OpenStreetMap element: node/123
    lon REAL NOT NULL, lat REAL NOT NULL,
    kind TEXT NOT NULL,    -- viewpoint, tower or peak
    name TEXT,             -- OpenStreetMap's; without one, the one given (names.py):
    given TEXT, given_kind TEXT, given_m INTEGER,  -- what swissNAMES3D calls it, how far that is
    description TEXT, url TEXT, wikipedia TEXT, commons TEXT,
    access TEXT,
    mapped_m REAL,         -- its height in OpenStreetMap
    tower_m REAL,          -- a tower's own height, added to the eye's
    -- the view (view.py)
    ground_m INTEGER, above_m INTEGER, far_km REAL, farthest_km REAL, farthest_deg INTEGER,
    open REAL, peaks INTEGER,
    facing_deg INTEGER,    -- the middle of the best view, where the app's panorama opens
    rose TEXT,             -- JSON: km seen every 5 degrees, from north
    tourism REAL,          -- what's around (data/webcam/tourism.py)
    -- the score (score.py): 0 to 100, its parts 0 to 1
    score REAL NOT NULL, view REAL NOT NULL, known REAL NOT NULL, touristic REAL NOT NULL,
    rank INTEGER,          -- 0 the best; null when it isn't in the app
    level INTEGER,         -- the zoom it shows from
    tags TEXT NOT NULL     -- JSON: all OpenStreetMap says
);
CREATE INDEX by_score ON viewpoints (score DESC);
"""


class Viewpoint(TypedDict):
    row: dict[str, Any]  # the database's columns
    feature: dict[str, Any]  # the app's


def kind(tags: osm_places.Tags) -> str:
    if tags.get("man_made") == "tower" or "tower:type" in tags:
        return "tower"
    return "peak" if tags.get("natural") == "peak" else "viewpoint"


def metres(text: str | None) -> float | None:
    try:
        return float((text or "").lower().removesuffix("m").strip())
    except ValueError:
        return None


def is_viewpoint(tags: osm_places.Tags) -> bool:
    """As osm_places.places: an element belongs to the first kind that takes it."""
    first = next((k for k, take in osm_places.KINDS.items() if take(tags) is not None), None)
    return first == "viewpoints"


def found(
    elements: list[dict[str, Any]],
    articles: dict[str, str],
    terrain: views.Terrain,
    peaks: views.Array,
    places: Tourism,
) -> list[Viewpoint]:
    """Each viewpoint with its view and score, in OpenStreetMap's order."""
    lonlat_to_swiss = views.swiss()

    def one(e: dict[str, Any]) -> Viewpoint | None:
        tags = e.get("tags") or {}
        feature = osm_places.feature(e, "", articles) if is_viewpoint(tags) else None
        if feature is None:
            return None
        lon, lat = feature["geometry"]["coordinates"]
        p = feature["properties"]
        what = kind(tags)
        mapped = metres(tags.get("ele"))
        tower = min(max(metres(tags.get("height")) or 0.0, 0.0), TOWER_MAX_M) if what == "tower" else 0.0
        x, y = lonlat_to_swiss.transform(lon, lat)
        v = terrain.view(x, y, peaks, mapped, tower, direction.allowed(tags.get("direction")))
        feature["properties"]["facing"] = v.facing_deg
        around = places.at(lon, lat)
        s = scoring.score(
            scoring.view_part(v),
            scoring.known_part(
                name="name" in p,
                article="wikipedia" in p,
                photo="commons" in p or "image" in tags,
                about="url" in p or "description" in p,
            ),
            around,
        )
        row = {
            "id": f"{e['type']}/{e['id']}",
            "lon": lon,
            "lat": lat,
            "kind": what,
            **{k: p.get(k) for k in ("name", "description", "url", "wikipedia", "commons")},
            "given": None,
            "given_kind": None,
            "given_m": None,
            "access": tags.get("access"),
            "mapped_m": mapped,
            "tower_m": tower or None,
            **v._asdict(),
            "rose": json.dumps(v.rose),
            "tourism": around,
            **s._asdict(),
            "rank": None,
            "level": None,
            "tags": json.dumps(tags, ensure_ascii=False),
        }
        return {"row": row, "feature": feature}

    with ThreadPoolExecutor(THREADS) as pool:  # numpy works outside Python's lock
        return [v for v in pool.map(one, elements) if v]


def give_names(viewpoints: list[Viewpoint], places: list[names.Place]) -> None:
    """A name from swissNAMES3D for those without. After the score, which counts only OpenStreetMap's."""
    unnamed = [v for v in viewpoints if not v["row"]["name"]]
    if not unnamed:
        return
    x, y = views.swiss().transform([v["row"]["lon"] for v in unnamed], [v["row"]["lat"] for v in unnamed])
    for v, given in zip(unnamed, names.give(list(zip(x, y, strict=True)), places), strict=True):
        if given:
            v["row"].update(given=given.name, given_kind=given.kind, given_m=given.distance_m)
            v["feature"]["properties"].update(name=given.name, name_from="swisstopo")


def give_levels(viewpoints: list[Viewpoint]) -> None:
    """The zoom each shows from and its rank, as the webcams' (webcam/levels.py); none for a closed one."""
    shown = [v for v in viewpoints if v["row"]["access"] not in CLOSED]
    candidates = [
        levels.Candidate(r["lon"], r["lat"], 1 if r["score"] >= LOW_SCORE else 0, r["score"])
        for r in (v["row"] for v in shown)
    ]
    for v, (level, rank) in zip(shown, levels.levels(candidates), strict=True):
        at = {"level": level, "rank": rank}
        v["row"].update(at)
        v["feature"]["properties"].update(at)


def save(viewpoints: list[Viewpoint], about: dict[str, Any], path: Path) -> None:
    """The database, written beside the old one and put in its place, so a page open on it never sees half."""
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part")
    part.unlink(missing_ok=True)
    db = sqlite3.connect(part)
    try:
        db.executescript(SCHEMA)
        db.executemany("INSERT INTO about VALUES (?, ?)", about.items())
        if viewpoints:
            columns = list(viewpoints[0]["row"])
            db.executemany(
                f"INSERT INTO viewpoints ({', '.join(columns)}) VALUES ({', '.join('?' * len(columns))})",
                [list(v["row"].values()) for v in viewpoints],
            )
        db.commit()
    finally:
        db.close()
    part.replace(path)


def write(static: Path = STATIC, db: Path = DB) -> None:
    answer = json.loads(osm_places.RAW.read_text(encoding="utf-8"))
    articles = json.loads(osm_places.WIKIPEDIA_RAW.read_text(encoding="utf-8"))
    named = json.loads((static / "peaks.json").read_text(encoding="utf-8"))
    x, y = views.swiss().transform([p[0] for p in named], [p[1] for p in named])
    peaks = np.column_stack([x, y, [p[2] for p in named]])
    viewpoints = found(answer["elements"], articles, views.load(), peaks, Tourism(static))
    give_names(viewpoints, names.load())
    give_levels(viewpoints)
    save(viewpoints, {"osm": answer.get("osm3s", {}).get("timestamp_osm_base")}, db)
    features = [v["feature"] for v in viewpoints if v["row"]["level"] is not None]
    text = json.dumps(
        {"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")
    )
    (static / "places").mkdir(parents=True, exist_ok=True)
    (static / "places" / "viewpoints.geojson").write_text(text, encoding="utf-8")
    print(f"Viewpoints: {len(viewpoints)} -> {db.relative_to(ROOT)}, {len(features)} for the app")


if __name__ == "__main__":
    write()
