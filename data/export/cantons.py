"""Each stage's canton, for the results list's Group by: the canton its start is in (its end's when the start
is outside Switzerland, e.g. Vaduz in Liechtenstein; none when both are).

Usage: called by export_static.py; on its own, to add the cantons to the stages.json already in the bundle
(no database needed): .venv/bin/python data/export/cantons.py

Source: swissBOUNDARIES3D (`ch.swisstopo.swissboundaries3d`), the cantons' areas (layer tlm_kantonsgebiet),
© swisstopo (open government data). Downloaded into data/ref/ when missing (~37 MB zipped).
"""

import io
import json
import sys
import urllib.request
import zipfile
from pathlib import Path
from typing import Any

import geopandas as gpd
import shapely

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT / "data/ref"
GPKG = REF / "swissboundaries3d_2056.gpkg"
URL = (
    "https://data.geo.admin.ch/ch.swisstopo.swissboundaries3d/swissboundaries3d_2026-01/"
    "swissboundaries3d_2026-01_2056_5728.gpkg.zip"
)
STAGES = ROOT / "data/processed/static/stages.json"
USER_AGENT = "Walter/0.1 (hiking map data export)"

# The cantons' official numbers (kantonsnummer) and their usual abbreviations
ORDER = "ZH BE LU UR SZ OW NW GL ZG FR SO BS BL SH AR AI SG GR AG TG TI VD VS NE GE JU"
CODES = {nr: code for nr, code in enumerate(ORDER.split(), start=1)}


def download() -> Path:
    if not GPKG.exists():
        request = urllib.request.Request(URL, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(request, timeout=300) as response:
            archive = zipfile.ZipFile(io.BytesIO(response.read()))
        name = next(n for n in archive.namelist() if n.endswith(".gpkg"))
        REF.mkdir(parents=True, exist_ok=True)
        GPKG.write_bytes(archive.read(name))
    return GPKG


def load() -> gpd.GeoDataFrame:
    """The cantons' areas in LV95, flat, each with its code"""
    areas = gpd.read_file(download(), layer="tlm_kantonsgebiet", columns=["kantonsnummer"])
    areas["code"] = areas["kantonsnummer"].map(CODES)
    areas["geometry"] = shapely.force_2d(areas.geometry.values)
    return areas[areas["code"].notna()]


def canton_of(areas: gpd.GeoDataFrame, ends: list[list[int]]) -> str | None:
    """The canton of the first end (LV95) that lies in one"""
    for x, y in ends:
        hit = areas.sindex.query(shapely.Point(x, y), predicate="intersects")
        if len(hit):
            return str(areas.iloc[hit[0]]["code"])
    return None


def add(stages: list[dict[str, Any]], areas: gpd.GeoDataFrame | None = None) -> list[dict[str, Any]]:
    """Sets each stage's `canton` (a code, e.g. "BE", or None) from its `ends`"""
    areas = load() if areas is None else areas
    for stage in stages:
        stage["canton"] = canton_of(areas, stage["ends"])
    return stages


if __name__ == "__main__":
    if not STAGES.exists():
        sys.exit(f"no {STAGES.relative_to(ROOT)}: run `just export-static` first")
    stages = add(json.loads(STAGES.read_text(encoding="utf-8")))
    STAGES.write_text(json.dumps(stages, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    missing = sum(1 for s in stages if s["canton"] is None)
    print(f"{len(stages)} stages, {missing} outside Switzerland -> {STAGES.relative_to(ROOT)}")
