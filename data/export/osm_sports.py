"""The other sports' ways from OpenStreetMap (Overpass API), for the static bundle: one file per sport.

Usage: called by export_static.py; on its own: .venv/bin/python data/export/osm_sports.py

© OpenStreetMap contributors, ODbL. geo.admin.ch has SchweizMobil's cycling (cycling_routes.py), mountain
bike and skating routes (the app shows those two as map tiles), but not its cross-country ski or sledging
ones, and SchweizMobil's own tiles are its private API, in the Swiss grid: these come from OpenStreetMap
instead. (Canoeing isn't here: OSM has no canoe routes in Switzerland and only a few dozen rivers tagged
for canoes, Dec 2026.) Asked at build time, like the places; the answer is kept in
data/raw/osm/sports.json and used when Overpass fails.

Writes sports/{sport}.geojson, lines with {name?, detail?, trail?} (empty ones left out; trail: the id of the
trail a click opens, winter_trails.py, which this also writes):
- xcski     cross-country ski trails (piste:type=nordic): ways, and the ways of piste routes; detail: the
            grooming (classic, skating) and the difficulty
- sledging  sledge runs (piste:type=sled), the same way
A way in a route and on its own is written once, with its own tags, else the route's.
"""

import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
import winter_trails  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data/raw/osm/sports.json"
SERVERS = ("https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter")
USER_AGENT = "Walter/0.1 (hiking map data export)"
QUERY = """[out:json][timeout:300];
area["ISO3166-1"="CH"][admin_level=2]->.ch;
(
  way["piste:type"~"^(nordic|sled)$"](area.ch);
  relation["route"="piste"]["piste:type"~"^(nordic|sled)$"](area.ch);
);
out geom;"""

PISTES = {"nordic": "xcski", "sled": "sledging"}
TRAIL_KINDS = {"xcski": "ski", "sledging": "sledge"}  # winter_trails.py's names
SPORTS = ("xcski", "sledging")
GROOMING = {
    "classic": "classic",
    "skating": "skating",
    "classic+skating": "classic and skating",
    "classic;skating": "classic and skating",
}
DIFFICULTY = {
    "novice": "very easy",
    "easy": "easy",
    "intermediate": "medium",
    "advanced": "difficult",
    "expert": "very difficult",
}

Tags = dict[str, str]
Trails = dict[tuple[str, int], str]  # (winter_trails.py's kind, way id): the trail a click on it opens


def sport(tags: Tags) -> str | None:
    """The sport of a way or a piste route, None if none of ours"""
    return PISTES.get(tags.get("piste:type", ""))


def detail(tags: Tags, kind: str) -> str | None:
    """What a skier needs to know: the grooming and the difficulty ("classic and skating, easy")"""
    if kind != "xcski":
        return DIFFICULTY.get(tags.get("piste:difficulty", "")) if kind == "sledging" else None
    parts = [GROOMING.get(tags.get("piste:grooming", "")), DIFFICULTY.get(tags.get("piste:difficulty", ""))]
    return ", ".join(p for p in parts if p) or None


def name(tags: Tags) -> str | None:
    return tags.get("piste:name") or tags.get("name") or None


def line(geometry: list[dict[str, float]] | None) -> list[list[float]] | None:
    """Overpass's points as a GeoJSON line, rounded to ~1 m; None with fewer than two"""
    points = [[round(p["lon"], 5), round(p["lat"], 5)] for p in geometry or [] if p]
    deduped = [p for i, p in enumerate(points) if i == 0 or p != points[i - 1]]
    return deduped if len(deduped) >= 2 else None


def feature(coords: list[list[float]], tags: Tags, kind: str, trail: str | None = None) -> dict[str, Any]:
    properties = {"name": name(tags), "detail": detail(tags, kind), "trail": trail}
    return {
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": coords},
        "properties": {k: v for k, v in properties.items() if v},
    }


def sports(answer: dict[str, Any], trails: Trails | None = None) -> dict[str, dict[str, Any]]:
    """{sport: FeatureCollection}: the ways with their own tags first, then the routes' other ways; each with
    the trail it opens (winter_trails.py), if any; closed ones left out"""
    trails = trails or {}
    trail = lambda kind, way: trails.get((TRAIL_KINDS[kind], way))  # noqa: E731
    found: dict[str, list[dict[str, Any]]] = {kind: [] for kind in SPORTS}
    seen: set[tuple[str, int]] = set()  # (sport, way id)
    elements = answer["elements"]
    for element in (e for e in elements if e.get("type") == "way"):
        tags = element.get("tags") or {}
        kind = sport(tags)
        if kind and winter_trails.closed(tags):  # not on the map, nor as a route's member
            seen.add((kind, element["id"]))
            continue
        coords = line(element.get("geometry"))
        if kind and coords and (kind, element["id"]) not in seen:
            seen.add((kind, element["id"]))
            found[kind].append(feature(coords, tags, kind, trail(kind, element["id"])))
    for route in (e for e in elements if e.get("type") == "relation"):
        tags = route.get("tags") or {}
        kind = sport(tags)
        if not kind or winter_trails.closed(tags):
            continue
        for member in route.get("members") or []:
            coords = line(member.get("geometry")) if member.get("type") == "way" else None
            if coords and (kind, member["ref"]) not in seen:
                seen.add((kind, member["ref"]))
                found[kind].append(feature(coords, tags, kind, trail(kind, member["ref"])))
    return {kind: {"type": "FeatureCollection", "features": features} for kind, features in found.items()}


def fetch() -> dict[str, Any]:
    body = urllib.parse.urlencode({"data": QUERY}).encode()
    for attempt in range(6):
        server = SERVERS[attempt % len(SERVERS)]
        request = urllib.request.Request(server, data=body, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=360) as response:
                return json.load(response)
        except (OSError, ValueError) as e:
            print(f"Overpass ({server}): {e}", file=sys.stderr)
            time.sleep(10 * (attempt + 1))
    raise OSError("Overpass: no answer")


def write(out: Path) -> None:
    """Write out/sports/{sport}.geojson and the trails (winter_trails.py), from Overpass or, when it fails,
    its last answer"""
    try:
        answer = fetch()
        RAW.parent.mkdir(parents=True, exist_ok=True)
        RAW.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
    except OSError:
        if not RAW.is_file():
            raise
        print(f"Sports: Overpass failed, using {RAW.relative_to(ROOT)}", file=sys.stderr)
        answer = json.loads(RAW.read_text(encoding="utf-8"))
    trails = winter_trails.write(out, answer)
    folder = out / "sports"
    folder.mkdir(parents=True, exist_ok=True)
    counts = []
    for kind, collection in sports(answer, trails).items():
        text = json.dumps(collection, ensure_ascii=False, separators=(",", ":"))
        (folder / f"{kind}.geojson").write_text(text, encoding="utf-8")
        counts.append(f"{len(collection['features'])} {kind}")
    print(f"Sports: {', '.join(counts)} -> {folder.relative_to(ROOT)}")


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
