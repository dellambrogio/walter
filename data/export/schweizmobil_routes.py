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
technique?, oneway?: true, stages?: [{nr, from, to, km, ascent, descent}] (none for a route of one stage).
From its line, start to end: line, profile: {step_m, elevations} (the line's own heights, swissTLM3D's),
surface: {paved?: km, unpaved?...} and ways: [[what it is, steps of the profile]...] along it. A route's
own geometry has its pieces in any order, its stages' are in the order travelled: the line is the stages
one after the other, less the variants (they don't go on from the last). Each stage has its own line,
profile, surface, ways and traffic too: a long route is ridden a stage at a time.

How busy its roads are, traffic: {km: {quiet?, moderate?, busy?, small?, beside?, transport?}, runs: as
ways, busiest?: [vehicles, lorries]}, a day: from ARE's traffic model
(ch.are.belastung-personenverkehr-strasse, 2023, © ARE, open use), whose roads run on swissTLM3D's as
the routes do. Its figures are both directions together.
"""

import json
import urllib.request
from collections import defaultdict
from collections.abc import Iterable, Iterator
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass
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
LINE_TOLERANCE_M = 20  # a route of several stages': only for the spot pointed at in its profile
STAGE_TOLERANCE_M = 5  # a stage's, or a route of one: on the map too, its outline and its rider
PROFILE_POINTS = 300  # at most, about: the chart is as many pixels wide
ON_ROAD_M = 4  # a road of the traffic model this near and running the same way is the one the route is on
BESIDE_M = 25  # one further, up to this: beside the route, which may be on a path of its own
SAME_WAY_DEG = 25
BUSIEST_M = 300
# Vehicles a day on the road, up to
TRAFFIC = (("quiet", 1000), ("moderate", 5000), ("busy", float("inf")))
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


def shares(of: list[str], lengths: np.ndarray, count: int) -> tuple[dict[str, float], list[list[Any]]]:
    """Of what each segment is: the km of each, and along the route [[what, steps]...], by most of a step"""
    at = np.concatenate([[0], np.cumsum(lengths)])
    steps = np.linspace(0, at[-1], count + 1)
    names = sorted(set(of))
    km: dict[str, float] = {}
    share = []  # of each, the metres in each step
    for name in names:
        done = np.concatenate([[0], np.cumsum(np.where(np.array(of) == name, lengths, 0))])
        km[name] = float(done[-1]) / 1000
        share.append(np.diff(np.interp(steps, at, done)))
    runs: list[list[Any]] = []
    for i in np.argmax(share, axis=0):
        if runs and runs[-1][0] == names[i]:
            runs[-1][1] += 1
        else:
            runs.append([names[i], 1])
    return {name: round(v, 1) for name, v in km.items() if v >= 0.05}, runs


@dataclass
class Roads:
    """The traffic model's roads: their lines, and the vehicles and lorries a day on each, both ways"""

    tree: shapely.STRtree
    vehicles: np.ndarray
    lorries: np.ndarray


def nearest_roads(points: np.ndarray, roads: Roads) -> tuple[np.ndarray, np.ndarray]:
    """For each segment, the nearest road running its way (-1: none within BESIDE_M) and how far it is"""
    a, b = points[:-1, :2], points[1:, :2]
    middles = shapely.points((a + b) / 2)
    segment, road = roads.tree.query(middles, predicate="dwithin", distance=BESIDE_M)
    lines = roads.tree.geometries[road]
    along_m = shapely.line_locate_point(lines, middles[segment])
    ends = [
        shapely.get_coordinates(shapely.line_interpolate_point(lines, np.maximum(along_m + d, 0)))
        for d in (-5, 5)
    ]
    course, own = ends[1] - ends[0], (b - a)[segment]
    norm = np.hypot(*course.T) * np.hypot(*own.T)
    parallel = np.abs((course * own).sum(axis=1)) >= np.cos(np.radians(SAME_WAY_DEG)) * norm
    segment, road, lines = segment[parallel], road[parallel], lines[parallel]
    away = shapely.distance(lines, middles[segment])
    found, distance = np.full(len(middles), -1), np.full(len(middles), np.inf)
    for i in np.argsort(-away):  # the nearest last: it stays
        found[segment[i]], distance[segment[i]] = road[i], away[i]
    return found, distance


def traffic(
    points: np.ndarray, of: list[str], lengths: np.ndarray, count: int, roads: Roads
) -> dict[str, Any]:
    """How busy a route's roads are: the km of each kind (TRAFFIC; small: not in the model; beside: one next
    to it, so it may be on a path of its own; transport), the kinds along it and its busiest road"""
    road, distance = nearest_roads(points, roads)
    on = (road >= 0) & (distance <= ON_ROAD_M) & (np.array(of) != "transport")
    kinds = []
    for i, what in enumerate(of):
        if what == "transport":
            kinds.append(what)
        elif on[i]:
            kinds.append(next(name for name, top in TRAFFIC if roads.vehicles[road[i]] < top))
        else:
            kinds.append("small" if road[i] < 0 else "beside")
    km, runs = shares(kinds, lengths, count)
    found: dict[str, Any] = {"km": km, "runs": runs}
    # The busiest: what at least BUSIEST_M of it has, so a crossing or a wrong match doesn't make it
    order = np.flatnonzero(on)[np.argsort(-roads.vehicles[road[on]], kind="stable")]
    enough = np.flatnonzero(np.cumsum(lengths[order]) >= BUSIEST_M)
    if len(enough):
        busiest = road[order[enough[0]]]
        found["busiest"] = [round(float(roads.vehicles[busiest])), round(float(roads.lorries[busiest]))]
    return found


def along(
    points: np.ndarray, kinds: dict[Segment, str], roads: Roads, tolerance_m: float = LINE_TOLERANCE_M
) -> dict[str, Any]:
    """A route's or stage's line, profile, surfaces and traffic, from its points and what each segment is"""
    lengths = np.hypot(*np.diff(points[:, :2], axis=0).T)
    at = np.concatenate([[0], np.cumsum(lengths)])
    total = float(at[-1])
    step = max(50, 50 * int(np.ceil(total / PROFILE_POINTS / 50)))
    count = max(1, round(total / step))
    heights = np.interp(np.linspace(0, total, count + 1), at, points[:, 2])

    xy = [(float(x), float(y)) for x, y in np.round(points[:, :2], 1)]
    of = [kinds.get((a, b) if a < b else (b, a), "unknown") for a, b in zip(xy, xy[1:], strict=False)]
    surface_km, ways = shares(of, lengths, count)

    line = shapely.LineString(points[:, :2]).simplify(tolerance_m)
    lon, lat = TO_WGS84.transform(*shapely.get_coordinates(line).T)
    return {
        "line": [[round(x, 5), round(y, 5)] for x, y in zip(lon, lat, strict=True)],
        "profile": {"step_m": round(total / count, 1), "elevations": [round(float(z)) for z in heights]},
        "surface": surface_km,
        "ways": ways,
        "traffic": traffic(points, of, lengths, count, roads),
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
            found[number]["stages"] = [{"nr": nr} | s for nr, s in sorted(by_route[number].items())]
    return found


def download(name: str, topic: str = "ch.astra") -> Path:
    path = REF / f"{name}_2056.gpkg"
    if not path.is_file():
        REF.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".part")  # so a download cut short isn't taken for the file
        urllib.request.urlretrieve(f"https://data.geo.admin.ch/{topic}.{name}/{name}/{name}_2056.gpkg", part)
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


def read_roads() -> Roads:
    """The traffic model's roads, average day (DTV)"""
    model = gpd.read_file(download("belastung-personenverkehr-strasse", "ch.are"))
    return Roads(
        shapely.STRtree(model.geometry.values),
        model["DTV_FZG"].to_numpy(dtype=float),
        (model["DTV_LW"] + model["DTV_LZ"]).to_numpy(dtype=float),
    )


def write_rides(
    out: Path, sport: str, known: dict[str, dict[str, Any]], stages: gpd.GeoDataFrame, ways: gpd.GeoDataFrame
) -> None:
    kinds = {
        segment: surface(w.BelagTLM, w.IsSTrail, w.VerkehrM)
        for w in ways.itertuples()
        for segment in segments(cast(BaseGeometry, w.geometry))
    }
    roads = read_roads()
    there = stages[stages["Abwicklung"] != "Rückweg"].sort_values("NrEtappe")
    for number, own in there.groupby("NrR"):
        if str(number) not in known:  # stages of no route (mountain bike's 10001)
            continue
        ride = known[str(number)]
        tolerance_m = LINE_TOLERANCE_M if "stages" in ride else STAGE_TOLERANCE_M
        ride |= along(travelled(own.geometry), kinds, roads, tolerance_m)
        for stage in ride.get("stages", []):
            points = travelled(own.geometry[own["NrEtappe"] == stage["nr"]])
            stage |= along(points, kinds, roads, STAGE_TOLERANCE_M)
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
