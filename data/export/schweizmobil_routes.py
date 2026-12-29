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

    to_wgs84 = Transformer.from_crs(2056, 4326, always_xy=True)
    features = []
    for (found, kind), pieces in stretches.items():
        merged = shapely.line_merge(shapely.MultiLineString(pieces)).simplify(TOLERANCE_M)
        lines = []
        for part in getattr(merged, "geoms", [merged]):
            lon, lat = to_wgs84.transform(*shapely.get_coordinates(part).T)
            lines.append([[round(x, 5), round(y, 5)] for x, y in zip(lon, lat, strict=True)])
        properties = {
            "routes": "\n".join(" ".join(r) for r in found),
            **dict([kind] if kind else []),
        }
        geometry = {"type": "MultiLineString", "coordinates": lines}
        features.append({"type": "Feature", "geometry": geometry, "properties": properties})
    return {"type": "FeatureCollection", "features": features}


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
    found = collection(
        (((str(r.NrR), str(r.NameR)), cast(BaseGeometry, r.geometry)) for r in routes.itertuples()),
        (
            (way(w.BelagTLM, w.IsSTrail, w.VerkehrM), cast(BaseGeometry, w.geometry))
            for w in ways.itertuples()
        ),
    )
    text = json.dumps(found, ensure_ascii=False, separators=(",", ":"))
    (out / f"sports/{sport}.geojson").write_text(text, encoding="utf-8")
    return f"{routes['NrR'].nunique()} {sport} routes in {len(found['features'])} stretches"


def write(out: Path) -> None:
    """Write out/sports/{sport}.geojson"""
    (out / "sports").mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(len(SPORTS)) as pool:
        print("SchweizMobil:", ", ".join(pool.map(write_sport, [out] * len(SPORTS), SPORTS)))


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
