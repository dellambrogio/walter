"""Cross-country skiing centres and SchweizMobil's cross-country routes, for Cross-country skiing's
Centres layer and its trails' status.

Usage: called by export_static.py after the ski trails (winter_trails.json), with the webcams in the
bundle; on its own: .venv/bin/python data/export/xc_centres.py

Sources (the report .tmp/xcski/status-report.md picked them; OSM's tags alone give ~12 named centres):
- Switzerland Tourism's open data (opendata.myswitzerland.io, CC BY-SA 4.0, the API key as for
  myswitzerland.py): its ~160 cross-country routes (SchweizMobil's, `routestypes:crosscountryskiing`):
  name, number, start point and place, operator, page, and line (`/geodata`). Kept in
  data/raw/myswitzerland/xc_tours.json: without the key, or when the API fails, the last answer is used.
- OpenStreetMap (Overpass, ODbL): the named centres (Langlaufzentrum, Nordisches Zentrum, Centre
  nordique, …) and, within SERVICE_M of each route's start, ski rental, restaurants and cafés, toilets,
  parking, showers and changing rooms. Kept in data/raw/osm/xc_centres.json, as osm_places.py does.
- The bundle's ski trails (winter_trails.json) and webcams (webcams.geojson), the timetable's stations
  (as winter_trails.py).

A centre: the routes' starts grouped within GROUP_M of each other, and the OSM centres (one near a group
names it and gives its point; one alone is a centre of its own). Its trails: Walter's ski trails with a
point within TRAIL_M; its services within SERVICE_M; the nearest station and webcam (within WEBCAM_M).

A route's trails: Walter's ski trails with most (MATCH_SHARE) of their sample points within MATCH_M of its
line: the trail panel asks SchweizMobil for that route's status.

Writes xc_centres.json (the centres) and xc_routes.json ({trail id: [route, …]}).
"""

import json
import math
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

import shapely
from shapely.geometry import MultiLineString, Point

sys.path.insert(0, str(Path(__file__).parent))
import myswitzerland  # noqa: E402
import osm_places  # noqa: E402
import winter_trails  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
TOURS_RAW = ROOT / "data/raw/myswitzerland/xc_tours.json"
OSM_RAW = ROOT / "data/raw/osm/xc_centres.json"
TOURS = "https://opendata.myswitzerland.io/v1/tours"

GROUP_M = 1500  # route starts this close are one centre
TRAIL_M = 1500  # a centre's trails start or pass this close
SERVICE_M = 1000  # its services this close
WEBCAM_M = 5000  # its webcam this close
MATCH_M = 300  # a trail's sample within this of a route's line is on it
MATCH_SHARE = 0.6  # and this share of its samples on it makes it the route's
WALK_KMH = 4.0  # to the station, straight line × DETOUR
DETOUR = 1.3

CENTRE_NAMES = (
    "Langlaufzentrum|Langlauf-Zentrum|Langlaufcenter|Nordic Center|Nordic Centre|Nordisches Zentrum|"
    "Centre nordique|Centro nordico|Centro fondo|Loipenhaus|Langlaufhaus"
)

XY = tuple[float, float]
Tags = dict[str, str]


def lv95(lon: float, lat: float) -> XY:
    x, y = winter_trails._to_lv95.transform(lon, lat)
    return (float(x), float(y))


# --- MySwitzerland's routes ---


def fetch_tours(key: str) -> dict[str, Any]:
    """Every cross-country route and its line (the geodata one at a time: the API answers 429 when rushed)"""

    def get(url: str) -> dict[str, Any]:
        request = urllib.request.Request(
            url, headers={"x-api-key": key, "User-Agent": myswitzerland.USER_AGENT}
        )
        for attempt in range(5):
            try:
                with urllib.request.urlopen(request, timeout=60) as response:
                    return json.load(response)
            except OSError:
                if attempt == 4:
                    raise
                time.sleep(10 * (attempt + 1))
        raise AssertionError

    tours: list[dict[str, Any]] = []
    page = 0
    while True:
        params = {
            "facet.filter": "routestypes:crosscountryskiing",
            "hitsPerPage": 50,
            "page": page,
            "expand": "true",
        }
        answer = get(f"{TOURS}?{urllib.parse.urlencode(params)}")
        tours += answer["data"]
        page += 1
        if page >= answer["meta"]["page"]["totalPages"]:
            break
    geo: dict[str, Any] = {}
    for t in tours:
        url = (t.get("switzerlandMobility") or {}).get("geodata")
        if url:
            geo[t["identifier"]] = get(url)
            time.sleep(2)
    return {"tours": tours, "geo": geo}


def load_tours() -> dict[str, Any]:
    key = myswitzerland.api_key()
    if key:
        try:
            answer = fetch_tours(key)
            TOURS_RAW.parent.mkdir(parents=True, exist_ok=True)
            TOURS_RAW.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
            return answer
        except OSError as e:
            print(f"Centres: MySwitzerland failed ({e})", file=sys.stderr)
    if not TOURS_RAW.is_file():
        raise OSError("Centres: no MySwitzerland key or answer, and no earlier answer")
    print(f"Centres: using {TOURS_RAW.relative_to(ROOT)}", file=sys.stderr)
    return json.loads(TOURS_RAW.read_text(encoding="utf-8"))


def route(tour: dict[str, Any], geo: dict[str, Any] | None) -> dict[str, Any] | None:
    """A route as we keep it: number, name, start, its pages and its line (LV95, for matching; not written)"""
    sm = tour.get("switzerlandMobility") or {}
    lines: list[list[XY]] = []
    for f in (geo or {}).get("features", []):
        g = f.get("geometry") or {}
        parts = g.get("coordinates", [])
        if g.get("type") == "LineString":
            parts = [parts]
        for part in parts:
            if len(part) >= 2:
                lines.append([(p[0], p[1]) for p in part])
    if tour.get("geo"):
        start: XY | None = (tour["geo"]["longitude"], tour["geo"]["latitude"])
    else:
        start = lines[0][0] if lines else None
    if not start:
        return None
    itinerary = tour.get("itinerary") or []
    provider = (tour.get("provider") or [{}])[0]
    return {
        "number": str(sm["route"]) if sm.get("route") is not None else None,
        "name": tour["name"],
        "start": [round(start[0], 5), round(start[1], 5)],
        "place": itinerary[0]["name"] if itinerary else None,
        "schweizmobil": sm.get("url"),
        "myswitzerland": tour.get("url"),
        "operator": provider.get("name"),
        "website": provider.get("url"),
        "km": (tour.get("specs") or {}).get("distance"),
        "line": MultiLineString([[lv95(*p) for p in line] for line in lines]) if lines else None,
    }


def routes(answer: dict[str, Any]) -> list[dict[str, Any]]:
    out = [route(t, answer["geo"].get(t["identifier"])) for t in answer["tours"]]
    return [r for r in out if r]


def match(rows: list[dict[str, Any]], found: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    """{trail id: the routes it's on}: most of its sample points near the route's line"""
    out: dict[str, list[dict[str, Any]]] = {}
    for r in found:
        if r["line"] is None:
            continue
        shapely.prepare(r["line"])
        for t in rows:
            samples = t.get("samples") or []
            if not samples:
                continue
            near = sum(r["line"].distance(Point(lv95(*s))) <= MATCH_M for s in samples)
            if near >= MATCH_SHARE * len(samples):
                out.setdefault(t["id"], []).append(public(r))
    return out


def public(r: dict[str, Any]) -> dict[str, Any]:
    """A route as written: without its line, without what's empty"""
    keep = ("number", "name", "schweizmobil", "myswitzerland")
    return {k: r[k] for k in keep if r.get(k)}


# --- OpenStreetMap: the named centres, and the services around the centres ---


def osm_query(points: list[XY]) -> str:
    around = "".join(
        f'  nwr["amenity"~"^(restaurant|cafe|toilets|parking|shower|dressing_room|ski_rental)$"]'
        f"(around:{SERVICE_M},{lat},{lon});\n"
        f'  nwr["shop"="ski"](around:{SERVICE_M},{lat},{lon});\n'
        f'  nwr["rental"~"ski|nordic"](around:{SERVICE_M},{lat},{lon});\n'
        for lon, lat in points
    )
    return f"""[out:json][timeout:240];
area["ISO3166-1"="CH"][admin_level=2]->.ch;
(
  nwr["name"~"{CENTRE_NAMES}",i](area.ch);
{around});
out center tags;"""


def overpass(query: str) -> dict[str, Any]:
    body = urllib.parse.urlencode({"data": query}).encode()
    for attempt in range(6):
        server = osm_places.SERVERS[attempt % len(osm_places.SERVERS)]
        request = urllib.request.Request(server, data=body, headers={"User-Agent": osm_places.USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=300) as response:
                return json.load(response)
        except (OSError, ValueError) as e:
            print(f"Overpass ({server}): {e}", file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise OSError("Overpass: no answer")


def load_osm(points: list[XY]) -> dict[str, Any]:
    try:
        answer = overpass(osm_query(points))
        OSM_RAW.parent.mkdir(parents=True, exist_ok=True)
        OSM_RAW.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
        return answer
    except OSError:
        if not OSM_RAW.is_file():
            raise
        print(f"Centres: Overpass failed, using {OSM_RAW.relative_to(ROOT)}", file=sys.stderr)
        return json.loads(OSM_RAW.read_text(encoding="utf-8"))


def where(element: dict[str, Any]) -> XY | None:
    if "lon" in element:
        return (element["lon"], element["lat"])
    c = element.get("center")
    return (c["lon"], c["lat"]) if c else None


def is_centre(tags: Tags) -> bool:
    import re

    name = tags.get("name", "")
    # its building, its parking or a café named after it all name the same centre; a trail isn't one
    return (
        bool(re.search(CENTRE_NAMES, name, re.I))
        and "piste:type" not in tags
        and tags.get("amenity") != "parking"
    )


def service(tags: Tags) -> str | None:
    """What a service near a centre is, or None"""
    if osm_places.ski_rental(tags):
        return "skirental"
    amenity = tags.get("amenity", "")
    if amenity in ("restaurant", "cafe"):
        return "food"
    if amenity in ("shower", "dressing_room"):
        return "changing"
    if amenity in ("toilets", "parking"):
        return amenity
    return None


# --- the centres ---


def groups(points: list[XY], within: float) -> list[list[int]]:
    """The points (LV95) in groups: each within `within` of another of its group"""
    parent = list(range(len(points)))

    def root(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i in range(len(points)):
        for j in range(i):
            if math.dist(points[i], points[j]) <= within:
                parent[root(i)] = root(j)
    out: dict[int, list[int]] = {}
    for i in range(len(points)):
        out.setdefault(root(i), []).append(i)
    return list(out.values())


def centres(
    found: list[dict[str, Any]],
    osm: dict[str, Any],
    rows: list[dict[str, Any]],
    webcams: list[dict[str, Any]],
    stops: winter_trails.Stops | None,
) -> list[dict[str, Any]]:
    named: list[tuple[XY, Tags]] = []
    services: list[tuple[XY, str, Tags]] = []
    seen: set[str] = set()
    for e in osm.get("elements", []):
        at, tags = where(e), e.get("tags") or {}
        key = f"{e['type']}{e['id']}"
        if not at or key in seen:
            continue
        seen.add(key)
        if is_centre(tags):
            named.append((at, tags))
        kind = service(tags)
        if kind:
            services.append((lv95(*at), kind, tags))
    # Named centres a few hundred metres apart (its building and its sign) are one
    named_groups = groups([lv95(*at) for at, _ in named], 500)
    named = [named[g[0]] for g in named_groups]

    starts = [lv95(*r["start"]) for r in found]
    out: list[dict[str, Any]] = []
    used: set[int] = set()
    for g in groups(starts, GROUP_M):
        middle = (sum(starts[i][0] for i in g) / len(g), sum(starts[i][1] for i in g) / len(g))
        near = [i for i, (at, _) in enumerate(named) if math.dist(lv95(*at), middle) <= GROUP_M]
        best = min(near, key=lambda i: math.dist(lv95(*named[i][0]), middle)) if near else None
        used.update(near)
        rs = [found[i] for i in g]
        if best is not None:
            point, tags = named[best][0], named[best][1]
            name = tags["name"]
        else:
            point, tags = middle_lonlat(rs), {}
            place = most([r["place"] for r in rs if r["place"]]) or rs[0]["name"]
            name = f"Cross-country skiing at {place}"
        out.append(centre(name, point, tags, rs, services, rows, webcams, stops))
    for i, (at, tags) in enumerate(named):
        if i not in used:
            out.append(centre(tags["name"], at, tags, [], services, rows, webcams, stops))
    out = [c for c in out if c.get("trails") or c.get("routes")]  # a centre without a trail is no use here
    out.sort(key=lambda c: c["name"])
    for i, c in enumerate(out):
        c["id"] = f"c{i + 1}"
    return out


def middle_lonlat(rs: list[dict[str, Any]]) -> XY:
    return (sum(r["start"][0] for r in rs) / len(rs), sum(r["start"][1] for r in rs) / len(rs))


def most(values: list[str]) -> str | None:
    return max(set(values), key=values.count) if values else None


def centre(
    name: str,
    point: XY,
    tags: Tags,
    rs: list[dict[str, Any]],
    services: list[tuple[XY, str, Tags]],
    rows: list[dict[str, Any]],
    webcams: list[dict[str, Any]],
    stops: winter_trails.Stops | None,
) -> dict[str, Any]:
    xy = lv95(*point)
    trails = [t["id"] for t in rows if t["kind"] == "ski" and near_trail(t, xy)]
    around = [(s, k, t) for s, k, t in services if math.dist(s, xy) <= SERVICE_M]
    rental = sorted(
        {
            t.get("name") or (osm_places.ski_rental(t) or "Ski rental")
            for _, k, t in around
            if k == "skirental"
        }
    )
    has = sorted({k for _, k, _ in around if k != "skirental"})
    stop = stops.nearest(xy) if stops else None
    cam = nearest_webcam(xy, webcams)
    website = (
        tags.get("website")
        or tags.get("contact:website")
        or next((r["website"] for r in rs if r.get("website")), None)
    )
    c: dict[str, Any] = {
        "name": name,
        "point": [round(point[0], 5), round(point[1], 5)],
        "trails": trails,
        "routes": [public(r) for r in rs],
        "rental": rental,
        "services": has,
        "stop": {"name": stop[0], "walk_min": walk_min(math.dist(stop[1], xy))} if stop else None,
        "webcam": cam,
        "website": website,
        "operator": next((r["operator"] for r in rs if r.get("operator")), None),
    }
    return {k: v for k, v in c.items() if v not in (None, [], "")}


def near_trail(t: dict[str, Any], xy: XY) -> bool:
    points = [t["point"], *(t.get("samples") or [])]
    return any(math.dist(lv95(*p), xy) <= TRAIL_M for p in points)


def walk_min(m: float) -> int:
    return max(1, round(m * DETOUR / 1000 / WALK_KMH * 60))


def nearest_webcam(xy: XY, webcams: list[dict[str, Any]]) -> dict[str, Any] | None:
    best, best_m = None, WEBCAM_M
    for f in webcams:
        d = math.dist(lv95(*f["geometry"]["coordinates"]), xy)
        if d <= best_m:
            best, best_m = f, d
    if not best:
        return None
    p = best["properties"]
    return {k: v for k, v in {"id": p.get("id"), "name": p.get("name"), "page": p.get("page")}.items() if v}


# --- the files ---


def write(out: Path) -> None:
    rows = json.loads((out / "winter_trails.json").read_text(encoding="utf-8"))
    webcams_file = out / "webcams.geojson"
    webcams = (
        json.loads(webcams_file.read_text(encoding="utf-8"))["features"] if webcams_file.is_file() else []
    )
    found = routes(load_tours())
    osm = load_osm([tuple(r["start"]) for r in found])
    try:
        stops: winter_trails.Stops | None = winter_trails.Stops(winter_trails.stations())
    except OSError:
        stops = None  # no timetable: no stations
    found_centres = centres(found, osm, rows, webcams, stops)
    by_trail = match(rows, found)
    (out / "xc_centres.json").write_text(
        json.dumps(found_centres, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    (out / "xc_routes.json").write_text(
        json.dumps(by_trail, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    ski = [t for t in rows if t["kind"] == "ski"]
    on_routes = [t for t in ski if t["id"] in by_trail]
    print(
        f"Centres: {len(found_centres)} centres from {len(found)} routes;"
        f" {len(on_routes)} of {len(ski)} ski trails on a route"
        f" ({sum(t['km'] for t in on_routes):.0f} of {sum(t['km'] for t in ski):.0f} km)"
    )


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
