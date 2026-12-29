"""SchweizMobil's cycling routes (Veloland Schweiz) as lines, for the static bundle.

Usage: called by export_static.py; on its own: .venv/bin/python data/export/cycling_routes.py

Source: geo.admin STAC, ch.astra.veloland (© FEDRO / SchweizMobil, open use, source must be given),
downloaded into data/ref/ when missing (~96 MB; delete it there to get a newer one).

Writes sports/cycling.geojson. The routes share many roads, and there and back often differ, so a line isn't a
route but a stretch with the same routes on it, drawn once: {routes: "1 Rhone-Route\\n9 Seen-Route", unpaved?:
true}, a route per line, from national to local (text, as MapLibre keeps no lists). Which stretches
are unpaved comes from the file's network (its layer Weg).
"""

import json
import urllib.request
from collections import defaultdict
from collections.abc import Iterable, Iterator
from pathlib import Path
from typing import Any, cast

import geopandas as gpd
import numpy as np
import shapely
from pyproj import Transformer
from shapely.geometry.base import BaseGeometry

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "data/ref/veloland_2056.gpkg"
URL = "https://data.geo.admin.ch/ch.astra.veloland/veloland/veloland_2056.gpkg"
TOLERANCE_M = 3  # the lines' simplification

Point = tuple[float, float]
Segment = tuple[Point, Point]
Route = tuple[str, str]  # number, name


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


def collection(
    routes: Iterable[tuple[Route, BaseGeometry]], unpaved: Iterable[BaseGeometry]
) -> dict[str, Any]:
    """The stretches with the same routes and surface, as GeoJSON"""
    on: dict[Segment, set[Route]] = defaultdict(set)
    for route, geom in routes:
        for segment in segments(geom):
            on[segment].add(route)
    rough = {segment for geom in unpaved for segment in segments(geom)}
    stretches: dict[tuple[tuple[Route, ...], bool], list[Segment]] = defaultdict(list)
    for segment, found in on.items():
        stretches[tuple(sorted(found, key=order)), segment in rough].append(segment)

    to_wgs84 = Transformer.from_crs(2056, 4326, always_xy=True)
    features = []
    for (found, is_rough), pieces in stretches.items():
        merged = shapely.line_merge(shapely.MultiLineString(pieces)).simplify(TOLERANCE_M)
        lines = []
        for part in getattr(merged, "geoms", [merged]):
            lon, lat = to_wgs84.transform(*shapely.get_coordinates(part).T)
            lines.append([[round(x, 5), round(y, 5)] for x, y in zip(lon, lat, strict=True)])
        properties = {
            "routes": "\n".join(" ".join(r) for r in found),
            **({"unpaved": True} if is_rough else {}),
        }
        geometry = {"type": "MultiLineString", "coordinates": lines}
        features.append({"type": "Feature", "geometry": geometry, "properties": properties})
    return {"type": "FeatureCollection", "features": features}


def download() -> None:
    SRC.parent.mkdir(parents=True, exist_ok=True)
    part = SRC.with_suffix(".part")  # so a download cut short isn't taken for the file
    urllib.request.urlretrieve(URL, part)
    part.replace(SRC)


def write(out: Path) -> None:
    """Write out/sports/cycling.geojson"""
    if not SRC.is_file():
        download()
    routes = gpd.read_file(SRC, layer="Route")
    ways = gpd.read_file(SRC, layer="Weg")
    found = collection(
        (((str(r.NrR), str(r.NameR)), cast(BaseGeometry, r.geometry)) for r in routes.itertuples()),
        ways[ways["BelagTLM"] == "unpaved"].geometry,
    )
    file = out / "sports/cycling.geojson"
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(json.dumps(found, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(
        f"Cycling: {routes['NrR'].nunique()} routes, {len(found['features'])} stretches"
        f" -> {file.relative_to(ROOT)}"
    )


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
