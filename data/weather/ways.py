"""What each stage's way goes through, for the sort Best for this day

Usage: python3 data/weather/ways.py OUT_DIR
       (`just ways`: OUT_DIR = data/processed/static/ways; reads the lines beside it, OUT_DIR/../stages/
       and rides/)

The list has no stage's line, and the cantons' closures are ~6.6 MB: too much for a phone. So the deploy
matches them here, as a hike's panel does for the one open (web/src/ui/route/closedWay.ts: the same
distances, keep them alike). The avalanche danger isn't worked out here, as an old one must never show: the
app does it, from the line and the bulletin in force.

Writes index.json: `retrieved` (when the closures were asked) and `stages`, by id:
    way     [east, north, lowest, highest, ...] about every 500 m, LV95 metres; east and north from the
            point before
    closed  the closures and detours on it (none: left out): kind, title, duration as the canton wrote it,
            and the durations of the official detours around it (`detours`)

And rides.json, for Plan's suggested rides, which has no list to go by: `retrieved` and `rides`, the cycling,
mountain bike and skating routes of one stage and the stages of the others, by the app's id ("cycling.104",
"cycling.1.2"): the same two (the way about every 1 km), the route's name, from, to, km, ascent and
descent, and for the filters its grades (`fitness`, `technique`; a stage without its own has its route's),
the km of each `surface` and those on `busy` roads (left out when not known).

As the forecasts' scripts, it replaces OUT_DIR only when all of it worked.
"""

import datetime as dt
import json
import re
import shutil
import sys
import tempfile
import urllib.parse
from pathlib import Path
from typing import Any

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import fog  # noqa: E402

URL = "https://api3.geo.admin.ch/rest/services/api/MapServer/identify"
LAYER = "ch.astra.wanderland-sperrungen_umleitungen"
RIDE_LAYERS = {
    "cycling": "ch.astra.veloland-sperrungen_umleitungen",
    "mtb": "ch.astra.mountainbikeland-sperrungen_umleitungen",
    "skating": "ch.astra.skatingland-sperrungen_umleitungen",
}
SWISS = "2480000,1070000,2840000,1300000"  # LV95
PAGE = 200  # the service's most at once
MOST_PAGES = 50

NEAR_M = 20  # from the stage's line: the same path
ALONG_M = 100  # closed for this long on the way...
MOST = 0.8  # ...or most of a shorter one: a bridge
STEP_M = 10
WAY_M = 500
RIDE_WAY_M = 1000  # rides are longer, and the snow's model is no finer

Closure = dict[str, Any]  # kind, title, duration, line (n x 2, LV95)


def text(p: dict[str, Any], field: str) -> str | None:
    value = (p.get(f"{field}_en") or "").strip() or (p.get(f"{field}_de") or "").strip()
    return re.sub(r"\s+", " ", value) or None


def closures(features: list[dict[str, Any]]) -> list[Closure]:
    """One for each line, as the service has them in parts"""
    found = []
    for f in features:
        g = f.get("geometry") or {}
        lines = {"LineString": lambda c: [c], "MultiLineString": lambda c: c}.get(
            g.get("type"), lambda c: []
        )(g.get("coordinates"))
        p = f["properties"]
        for line in lines:
            if len(line) > 1:
                found.append(
                    {
                        "kind": "detour" if p.get("sperrungen_type") == "detour" else "closure",
                        "title": text(p, "title") or "Hiking trail",
                        "duration": text(p, "duration"),
                        "line": np.array([c[:2] for c in line], dtype=float),
                    }
                )
    return found


def fetch(layer: str = LAYER) -> list[Closure]:
    features: list[dict[str, Any]] = []
    for page in range(MOST_PAGES):
        query = {
            "geometryType": "esriGeometryEnvelope",
            "geometry": SWISS,
            "sr": "2056",
            "layers": f"all:{layer}",
            "mapExtent": SWISS,
            "imageDisplay": "1000,1000,96",
            "tolerance": "0",
            "returnGeometry": "true",
            "geometryFormat": "geojson",
            "lang": "en",
            "limit": str(PAGE),
            "offset": str(page * PAGE),
        }
        results = json.loads(fog.request(f"{URL}?{urllib.parse.urlencode(query)}"))["results"]
        features += results
        if len(results) < PAGE:
            break
    else:
        raise ValueError("the closures never end: the service has changed")
    if not features and layer == LAYER:  # the rides' can have none
        raise ValueError("no closure in all of Switzerland: the service has changed")
    return closures(features)


def samples(line: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Points about every STEP_M along a line, and the metres each stands for"""
    points, metres = [], []
    for a, b in zip(line[:-1], line[1:], strict=True):
        m = float(np.hypot(*(b - a)))
        n = max(1, int(np.ceil(m / STEP_M)))
        t = (np.arange(n) + 0.5) / n
        points.append(a + (b - a) * t[:, None])
        metres.append(np.full(n, m / n))
    return np.concatenate(points), np.concatenate(metres)


def on_way(closed: np.ndarray, way: np.ndarray) -> bool:
    """Whether a closure's line runs along the way, not only across it"""
    points, metres = samples(closed)
    a, b = way[:-1], way[1:]
    low, high = closed.min(axis=0) - NEAR_M, closed.max(axis=0) + NEAR_M
    around = np.all((np.maximum(a, b) >= low) & (np.minimum(a, b) <= high), axis=1)
    if not around.any():
        return False
    a, d = a[around], (b - a)[around]
    length2 = np.maximum((d**2).sum(axis=1), 1e-9)
    t = np.clip(((points[:, None] - a) * d).sum(axis=2) / length2, 0, 1)
    away = np.hypot(*np.moveaxis(points[:, None] - a - d * t[..., None], 2, 0)).min(axis=1)
    on, length = float(metres[away <= NEAR_M].sum()), float(metres.sum())
    return on >= ALONG_M or (length > 0 and on >= MOST * length)


def place(title: str) -> str:
    """ "Beatenberg: Bireflue II" is a part of the closure at "Beatenberg: Bireflue" """
    return re.sub(r"\s+[IVX]+$", "", title)


def boxes(all_closures: list[Closure]) -> np.ndarray:
    """Each closure's west, south, east, north, so that a stage only looks at those around it"""
    around = [[*c["line"].min(axis=0), *c["line"].max(axis=0)] for c in all_closures]
    return np.array(around, dtype=float).reshape(-1, 4)


def closed_on(
    way: np.ndarray, all_closures: list[Closure], box: np.ndarray, detours: dict[str, list[str | None]]
) -> list[dict[str, Any]]:
    low, high = way.min(axis=0) - NEAR_M, way.max(axis=0) + NEAR_M
    near = np.all((box[:, 2:] >= low) & (box[:, :2] <= high), axis=1)
    found: list[dict[str, Any]] = []
    for i in np.flatnonzero(near):
        c = all_closures[i]
        if not on_way(c["line"], way):
            continue
        one = {"kind": c["kind"], "title": place(c["title"]), "duration": c["duration"]}
        if c["kind"] == "closure" and (around := detours.get(one["title"])):
            one["detours"] = around
        if one not in found:
            found.append(one)
    return found


def rough(way: np.ndarray, elevations: list[float], every_m: int = WAY_M) -> list[int]:
    """The way about every `every_m`, each point with the lowest and highest height around it"""
    at = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(way, axis=0).T))])
    n = max(2, int(np.ceil(at[-1] / every_m)) + 1)
    stops = np.linspace(0, at[-1], n)
    points = np.column_stack([np.interp(stops, at, way[:, i]) for i in (0, 1)]).round().astype(int)
    e = np.asarray(elevations, dtype=float)
    of = np.rint(np.linspace(0, n - 1, len(e))).astype(int)  # the profile is at even steps along the line
    out: list[int] = []
    before = np.zeros(2, dtype=int)
    for i, p in enumerate(points):
        near = e[of == i]
        if not len(near):  # fewer heights than points
            near = e[[round(i / (n - 1) * (len(e) - 1))]]
        out += [int(v) for v in (*(p - before), round(near.min()), round(near.max()))]
        before = p
    return out


def by_place(all_closures: list[Closure]) -> dict[str, list[str | None]]:
    """The official detours' durations, by their place"""
    detours: dict[str, list[str | None]] = {}
    for c in all_closures:
        if c["kind"] == "detour" and c["duration"] not in detours.setdefault(place(c["title"]), []):
            detours[place(c["title"])].append(c["duration"])
    return detours


def stamp(now: dt.datetime) -> str:
    return now.astimezone(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def ways(stages: Path, all_closures: list[Closure], now: dt.datetime) -> dict[str, Any]:
    detours, box = by_place(all_closures), boxes(all_closures)
    out: dict[str, Any] = {}
    for file in sorted(stages.glob("*.json")):
        s = json.loads(file.read_text(encoding="utf-8"))
        heights = (s.get("profile") or {}).get("elevations") or []
        if len(s["line"]) < 2:
            continue
        way = np.array(s["line"], dtype=float)
        one: dict[str, Any] = {"way": rough(way, heights) if heights else []}
        if closed := closed_on(way, all_closures, box, detours):
            one["closed"] = closed
        out[s["id"]] = one
    if not out:
        raise ValueError(f"no stages in {stages}")
    return {"retrieved": stamp(now), "stages": out}


def to_lv95(lon: np.ndarray, lat: np.ndarray) -> np.ndarray:
    """swisstopo's approximate formula, right to about 1 m (the deploy has no pyproj)"""
    y, x = (lon * 3600 - 26782.5) / 10000, (lat * 3600 - 169028.66) / 10000
    east = 2600072.37 + 211455.93 * y - 10938.51 * y * x - 0.36 * y * x**2 - 44.54 * y**3
    north = 1200147.07 + 308807.95 * x + 3745.25 * y**2 + 76.63 * x**2 - 194.56 * y**2 * x + 119.79 * x**3
    return np.column_stack([east, north])


def rides(folder: Path, all_closures: dict[str, list[Closure]], now: dt.datetime) -> dict[str, Any]:
    """The rides of a day: a route of one stage, or each stage of the others. all_closures: by sport"""
    around = {sport: (found, boxes(found), by_place(found)) for sport, found in all_closures.items()}
    out: dict[str, Any] = {}
    for file in sorted(folder.glob("*.json")):
        route = json.loads(file.read_text(encoding="utf-8"))
        found, box, detours = around[file.stem.split(".")[0]]
        stages = route.get("stages")
        parts = [(f"{file.stem}.{s['nr']}", s) for s in stages] if stages else [(file.stem, route)]
        for ride_id, part in parts:
            heights = part["profile"]["elevations"]
            if len(part["line"]) < 2 or not heights:
                continue
            lon, lat = np.array(part["line"], dtype=float).T
            way = to_lv95(lon, lat)
            one = {
                "name": route["name"],
                **{k: part[k] for k in ("from", "to", "km", "ascent", "descent")},
                "way": rough(way, heights, RIDE_WAY_M),
            }
            for grade in ("fitness", "technique"):
                if value := part.get(grade) or route.get(grade):
                    one[grade] = value
            if "surface" in part:
                one["surface"] = part["surface"]
            if "traffic" in part:
                one["busy"] = part["traffic"]["km"].get("busy", 0)
            if closed := closed_on(way, found, box, detours):
                one["closed"] = closed
            out[ride_id] = one
    return {"retrieved": stamp(now), "rides": out}


def write(file: Path, data: dict[str, Any]) -> None:
    file.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def convert(bundle: Path, out: Path) -> None:
    now = dt.datetime.now(dt.UTC)  # before asking: never taken for newer than it is
    data = ways(bundle / "stages", fetch(), now)
    write(out / "index.json", data)
    closed = sum("closed" in s for s in data["stages"].values())
    print(f"ways: {len(data['stages'])} stages, {closed} with a closure or detour on them", file=sys.stderr)
    if not (bundle / "rides").is_dir():
        print("ways: no rides/ in the bundle, so no rides.json", file=sys.stderr)
        return
    data = rides(bundle / "rides", {sport: fetch(layer) for sport, layer in RIDE_LAYERS.items()}, now)
    write(out / "rides.json", data)
    closed = sum("closed" in r for r in data["rides"].values())
    print(f"ways: {len(data['rides'])} rides, {closed} with a closure or detour on them", file=sys.stderr)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    target = Path(sys.argv[1])
    target.parent.mkdir(parents=True, exist_ok=True)
    new = Path(tempfile.mkdtemp(prefix=".ways-", dir=target.parent))
    try:
        convert(target.parent, new)
        new.chmod(0o755)
    except Exception:
        shutil.rmtree(new, ignore_errors=True)
        raise
    old = target.with_name(f".{target.name}-old")
    shutil.rmtree(old, ignore_errors=True)
    if target.exists():
        target.replace(old)
    new.replace(target)
    shutil.rmtree(old, ignore_errors=True)


if __name__ == "__main__":
    main()
