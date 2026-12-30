"""SchweizMobil's cycling, mountain bike and skating routes as lines, for the static bundle.

Usage: called by export_static.py; on its own: .venv/bin/python data/export/schweizmobil_routes.py

Source: geo.admin STAC, ch.astra.veloland, mountainbikeland and skatingland (© FEDRO / SchweizMobil, open use,
source must be given), downloaded into data/ref/ when missing (~200 MB; delete them there to get newer ones).

Writes sports/{cycling,mtb,skating}.geojson. The routes share many roads, and there and back often differ, so
a line isn't a route but a stretch with the same routes and the same way on it, drawn once:
{routes, unpaved?: true, singletrail?: true, transport?: "cable car"}, routes being text with a route per line
("1 Rhone-Route"), from national to local, as MapLibre keeps no lists. What the way is comes from the file's
network (its layer Weg); the parts of it on no route are left out: downhill trails without a number, which
SchweizMobil's map tiles don't show either.

And rides/{sport}.{number}.json ("cycling.1"), each route for its panel. As SchweizMobil gives them (the
file has fields for the times, but they're empty): name, from, to, km, ascent, descent, fitness,
technique?, oneway?: true, stages?: [{from, to, km, ascent, descent}] (none for a route of one stage).
From its line, start to end: line, profile: {step_m, elevations} (the line's own heights, swissTLM3D's),
surface: {paved?: km, unpaved?...} and ways: [[what it is, steps of the profile]...] along it. A route's
own geometry has its pieces in any order, its stages' are in the order travelled: the line is the stages
one after the other, less the variants (they don't go on from the last).
"""

import json
import urllib.request
from collections import defaultdict
from collections.abc import Iterable, Iterator
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from typing import Any, cast

import geopandas as gpd
import numpy as np
import shapely
from pyproj import Transformer
from shapely.geometry.base import BaseGeometry

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT / "data/ref"
SPORTS = {"cycling": "veloland", "mtb": "mountainbikeland", "skating": "skatingland"}  # ours: geo.admin.ch's
TRANSPORT = {
    "Bus": "bus",
    "Gondelbahn": "cable car",
    "Luftseilbahn": "cable car",
    "Sessellift": "chairlift",
    "Zahnrad- und Standseilbahn": "funicular",
    "boat": "boat",
    "railway": "train",
}
TOLERANCE_M = 3  # the lines' simplification
LINE_TOLERANCE_M = 20  # a route's own line's: only for the spot pointed at in its profile
PROFILE_POINTS = 300  # at most, about: the chart is as many pixels wide
JOIN_M = 3000  # a stage starting further from the last one's end is a variant or a branch

TO_WGS84 = Transformer.from_crs(2056, 4326, always_xy=True)

Point = tuple[float, float]
Segment = tuple[Point, Point]
Route = tuple[str, str]  # number, name
Way = tuple[str, Any] | None  # a property of the line, and its value


def segments(geom: BaseGeometry) -> Iterator[Segment]:
    """Each piece between two points, the same whichever way the line runs (LV95, to 10 cm)"""
    for part in getattr(geom, "geoms", [geom]):
        points = [(float(x), float(y)) for x, y in np.round(shapely.get_coordinates(part), 1)]
        for a, b in zip(points, points[1:], strict=False):
            if a != b:
                yield (a, b) if a < b else (b, a)


def order(route: Route) -> tuple[int, int, str]:
    """National (one digit), regional (two), local (three), each by number"""
    number = route[0]
    return len(number), int(number) if number.isdigit() else 0, number


def way(surface: object, singletrail: object, transport: object) -> Way:
    """What a way is: travelled by bus or train, a singletrail, unpaved, or none of these"""
    if transport:
        return "transport", TRANSPORT.get(str(transport), "public transport")
    if singletrail == 1:
        return "singletrail", True
    return ("unpaved", True) if surface == "unpaved" else None


def collection(
    routes: Iterable[tuple[Route, BaseGeometry]], ways: Iterable[tuple[Way, BaseGeometry]]
) -> dict[str, Any]:
    """The stretches with the same routes and way, as GeoJSON"""
    on: dict[Segment, set[Route]] = defaultdict(set)
    for route, geom in routes:
        for segment in segments(geom):
            on[segment].add(route)
    kinds = {segment: kind for kind, geom in ways if kind for segment in segments(geom)}
    stretches: dict[tuple[tuple[Route, ...], Way], list[Segment]] = defaultdict(list)
    for segment, found in on.items():
        stretches[tuple(sorted(found, key=order)), kinds.get(segment)].append(segment)

    features = []
    for (found, kind), pieces in stretches.items():
        merged = shapely.line_merge(shapely.MultiLineString(pieces)).simplify(TOLERANCE_M)
        lines = []
        for part in getattr(merged, "geoms", [merged]):
            lon, lat = TO_WGS84.transform(*shapely.get_coordinates(part).T)
            lines.append([[round(x, 5), round(y, 5)] for x, y in zip(lon, lat, strict=True)])
        properties = {
            "routes": "\n".join(" ".join(r) for r in found),
            **dict([kind] if kind else []),
        }
        geometry = {"type": "MultiLineString", "coordinates": lines}
        features.append({"type": "Feature", "geometry": geometry, "properties": properties})
    return {"type": "FeatureCollection", "features": features}


def surface(belag: object, singletrail: object, transport: object) -> str:
    """What a way is, as way(), but told apart where it's paved and where it isn't known"""
    kind = way(belag, singletrail, transport)
    return kind[0] if kind else "paved" if belag == "paved" else "unknown"


def travelled(stages: Iterable[BaseGeometry]) -> np.ndarray:
    """A route's points (x, y, height) from start to end, from its stages in order"""
    line: list[np.ndarray] = []
    for geom in stages:
        points = shapely.get_coordinates(geom, include_z=True)
        if line and np.hypot(*(points[0, :2] - line[-1][-1, :2])) > JOIN_M:
            continue
        line.append(points)
    return np.vstack(line)


def along(points: np.ndarray, kinds: dict[Segment, str]) -> dict[str, Any]:
    """A route's line, profile and surfaces, from its points and what each segment is"""
    lengths = np.hypot(*np.diff(points[:, :2], axis=0).T)
    at = np.concatenate([[0], np.cumsum(lengths)])
    total = float(at[-1])
    step = max(50, 50 * int(np.ceil(total / PROFILE_POINTS / 50)))
    count = max(1, round(total / step))
    heights = np.interp(np.linspace(0, total, count + 1), at, points[:, 2])

    xy = [(float(x), float(y)) for x, y in np.round(points[:, :2], 1)]
    of = [kinds.get((a, b) if a < b else (b, a), "unknown") for a, b in zip(xy, xy[1:], strict=False)]
    names = sorted(set(of))
    km: dict[str, float] = {}
    share = []  # of each kind, the metres in each step
    for name in names:
        done = np.concatenate([[0], np.cumsum(np.where(np.array(of) == name, lengths, 0))])
        km[name] = float(done[-1]) / 1000
        share.append(np.diff(np.interp(np.linspace(0, total, count + 1), at, done)))
    ways: list[list[Any]] = []
    for i in np.argmax(share, axis=0):
        if ways and ways[-1][0] == names[i]:
            ways[-1][1] += 1
        else:
            ways.append([names[i], 1])

    line = shapely.LineString(points[:, :2]).simplify(LINE_TOLERANCE_M)
    lon, lat = TO_WGS84.transform(*shapely.get_coordinates(line).T)
    return {
        "line": [[round(x, 5), round(y, 5)] for x, y in zip(lon, lat, strict=True)],
        "profile": {"step_m": round(total / count, 1), "elevations": [round(float(z)) for z in heights]},
        "surface": {name: round(v, 1) for name, v in km.items() if v >= 0.05},
        "ways": ways,
    }


def facts(routes: Iterable[Any], stages: Iterable[Any]) -> dict[str, dict[str, Any]]:
    """{number: a route's facts}, from the file's rows (its layers Route and Etappe): a route or stage has a
    row for there and one for back, with the same facts"""
    by_route: dict[str, dict[int, dict[str, Any]]] = defaultdict(dict)
    for s in stages:
        by_route[str(s.NrR)][int(s.NrEtappe)] = {
            "from": s.NameS.strip(),
            "to": s.NameZ.strip(),
            "km": int(s.DistanzE),
            "ascent": int(s.HoeheAufE),
            "descent": int(s.HoeheAbE),
        }
    found: dict[str, dict[str, Any]] = {}
    for r in routes:
        number = str(r.NrR)
        if number in found:
            continue
        found[number] = {
            "name": r.NameR.strip(),
            "from": r.AOrt.strip(),
            "to": r.ZOrt.strip(),
            "km": int(r.LaengeR),
            "ascent": int(r.HoeheAufR),
            "descent": int(r.HoeheAbR),
            "fitness": r.KonditionR,
        }
        if isinstance(r.TechnikR, str) and r.TechnikR:
            found[number]["technique"] = r.TechnikR
        if r.Richtung == "nur in Richtung Start - Ziel":
            found[number]["oneway"] = True
        if len(by_route[number]) > 1:
            found[number]["stages"] = [stage for _, stage in sorted(by_route[number].items())]
    return found


def download(name: str) -> Path:
    path = REF / f"{name}_2056.gpkg"
    if not path.is_file():
        REF.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".part")  # so a download cut short isn't taken for the file
        urllib.request.urlretrieve(f"https://data.geo.admin.ch/ch.astra.{name}/{name}/{name}_2056.gpkg", part)
        part.replace(path)
    return path


def write_sport(out: Path, sport: str) -> str:
    source = download(SPORTS[sport])
    routes = gpd.read_file(source, layer="Route")
    ways = gpd.read_file(source, layer="Weg")
    stages = gpd.read_file(source, layer="Etappe")
    found = collection(
        (((str(r.NrR), str(r.NameR)), cast(BaseGeometry, r.geometry)) for r in routes.itertuples()),
        (
            (way(w.BelagTLM, w.IsSTrail, w.VerkehrM), cast(BaseGeometry, w.geometry))
            for w in ways.itertuples()
        ),
    )
    text = json.dumps(found, ensure_ascii=False, separators=(",", ":"))
    (out / f"sports/{sport}.geojson").write_text(text, encoding="utf-8")
    write_rides(out, sport, facts(routes.itertuples(), stages.itertuples()), stages, ways)
    return f"{routes['NrR'].nunique()} {sport} routes in {len(found['features'])} stretches"


def write_rides(
    out: Path, sport: str, known: dict[str, dict[str, Any]], stages: gpd.GeoDataFrame, ways: gpd.GeoDataFrame
) -> None:
    kinds = {
        segment: surface(w.BelagTLM, w.IsSTrail, w.VerkehrM)
        for w in ways.itertuples()
        for segment in segments(cast(BaseGeometry, w.geometry))
    }
    there = stages[stages["Abwicklung"] != "Rückweg"].sort_values("NrEtappe")
    for number, own in there.groupby("NrR"):
        if str(number) not in known:  # stages of no route (mountain bike's 10001)
            continue
        ride = known[str(number)] | along(travelled(own.geometry), kinds)
        text = json.dumps(ride, ensure_ascii=False, separators=(",", ":"))
        (out / f"rides/{sport}.{number}.json").write_text(text, encoding="utf-8")


def write(out: Path) -> None:
    """Write out/sports/{sport}.geojson and out/rides/{sport}.{number}.json"""
    (out / "sports").mkdir(parents=True, exist_ok=True)
    (out / "rides").mkdir(parents=True, exist_ok=True)
    for old in (out / "rides").glob("*.json"):  # a route that's gone
        old.unlink()
    with ProcessPoolExecutor(len(SPORTS)) as pool:
        print("SchweizMobil:", ", ".join(pool.map(write_sport, [out] * len(SPORTS), SPORTS)))


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
