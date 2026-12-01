"""Load the snowshoe and winter hiking trails into PostGIS as one-stage routes (sm_route, sm_stage, profiles).

Usage: .venv/bin/python data/preprocessing/load_winter.py   (or `just load-winter`)
Source: geo.admin STAC, ch.astra.schneeschuhwanderwege and ch.astra.winterwanderwege ("© FEDRO /
SchweizMobil", open use, source must be given): SchweizMobil's trails (IsCHM = 1, with a schweizmobil.ch
page) and the other signposted ones from the cantons. Downloaded into data/ref/ when missing (~25 MB).
Needs the build database (`just db-up`). Replaces the winter trails loaded before; the summer routes stay.

- Each trail is one route with one stage (nr 0), level `snowshoe` or `winter`. Route nr: S / W + NrR_ID
  (unique; cantonal trails often have no NrR); the number shown is SchweizMobil's NrR, none for cantonal ones.
- From and to come from the description ("A – B", "A - B" or "A-B"); see `ends`.
- Grades as in summer: fitness leicht / mittel / schwer and snowshoe technique blue / red / black ->
  easy / medium / difficult (winter hiking trails have no technique grade: easy).
- Connecting pieces (Zubringerroute, "Verbindungsstrecke") are left out: they aren't hikes.
"""

import json
import math
import os
import re
import urllib.request
from collections.abc import Iterable
from pathlib import Path
from typing import Any, cast

import geopandas as gpd
import psycopg
import shapely
from load_schweizmobil import PROFILE_STEP_M, join_parts, profile
from shapely.geometry.base import BaseGeometry

DB = os.environ.get("WALTER_DB", "postgresql://walter:walter@localhost:5432/walter")
REF = Path("data/ref")
SOURCES = {
    # level: (route nr prefix, collection, layer, name when there is none)
    "snowshoe": ("S", "schneeschuhwanderwege", "Schneeschuhwanderwege", "Snowshoe trail"),
    "winter": ("W", "winterwanderwege", "Winterwanderwege", "Winter hiking trail"),
}
GRADES = {"leicht": "easy", "mittel": "medium", "schwer": "difficult", "blue": "easy", "red": "medium"}
GRADES["black"] = "difficult"


def download(collection: str) -> Path:
    path = REF / f"{collection}_2056.gpkg"
    if not path.exists():
        url = f"https://data.geo.admin.ch/ch.astra.{collection}/{collection}/{collection}_2056.gpkg"
        REF.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(url, path)
    return path


def ends(description: str, fallback: str) -> tuple[str, str]:
    """From and to in a description: "A – B", "A - B" (or "A -B"), or "A-B" with hyphens in the names too."""
    text = description.strip()
    if not text:
        return fallback, fallback
    for sep in (r"\s*–\s*", r"\s+-\s*|\s*-\s+"):
        parts = [p for p in re.split(sep, text) if p.strip()]
        if len(parts) > 1:
            return parts[0].strip(), parts[-1].strip()
    hyphens = [i for i, c in enumerate(text) if c == "-"]
    if not hyphens:
        return text, text
    # A loop repeats its start at the end ("Morgins-Morgins"); else the hyphen nearest the middle, so a
    # name with a hyphen stays whole on either side ("Val-d'Illiez-Champoussin")
    for i in hyphens:
        if text[:i] == text[i + 1 :]:
            return text[:i], text[:i]
    i = min(hyphens, key=lambda i: abs(i - len(text) / 2))
    return text[:i].strip(), text[i + 1 :].strip()


def text(value: object) -> str | None:
    """A text field, None when empty (the GeoPackage gives NaN or None for missing ones)."""
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return None
    return str(value).strip() or None


def grade(value: str | None) -> str:
    return GRADES.get((value or "").strip().lower(), "easy")


def main() -> None:
    route_rows, stage_rows, profile_rows = [], [], []
    for level, (prefix, collection, layer, label) in SOURCES.items():
        trails = gpd.read_file(download(collection), layer=layer)
        connector = (trails["Routenart"] == "Zubringerroute") | (trails["BeschreibR"] == "Verbindungsstrecke")
        trails = trails[~connector]
        for t in cast(Iterable[Any], trails.itertuples()):  # rows carry no column types
            nr = f"{prefix}{t.NrR_ID}"
            name = text(t.NameR) or label
            from_name, to_name = ends(text(t.BeschreibR) or "", name)
            number = text(t.NrR) if t.IsCHM == 1 else None  # cantonal numbers are internal ids
            url = text(t.ChmURL_en)
            fitness = grade(text(t.KonditionR))
            technique = grade(text(getattr(t, "TechnikR_en", None)))
            xyz = join_parts(cast(BaseGeometry, t.geometry))
            line = shapely.LineString(xyz[:, :2])
            km = round(t.LaengeR or line.length / 1000, 1)
            time_h, time_back_h = t.ZeitStZiR / 60, (t.ZeitZiStR or t.ZeitStZiR) / 60
            route_rows.append(
                (
                    nr,
                    name,
                    level,
                    from_name,
                    to_name,
                    km,
                    t.HoeheAufR,
                    t.HoeheAbR,
                    fitness,
                    technique,
                    1,
                    number,
                    url,
                )
            )
            stage_rows.append(
                (
                    f"{nr}.00",
                    nr,
                    0,
                    level,
                    name,
                    from_name,
                    to_name,
                    km,
                    t.HoeheAufR,
                    t.HoeheAbR,
                    time_h,
                    time_back_h,
                    fitness,
                    technique,
                    line.wkb,
                )
            )
            profile_rows.append((f"{nr}.00", PROFILE_STEP_M, json.dumps(profile(xyz))))

    assert len({r[0] for r in route_rows}) == len(route_rows), "route nr not unique"
    with psycopg.connect(DB) as conn, conn.cursor() as cur:
        cur.execute("DELETE FROM sm_route WHERE level IN ('snowshoe', 'winter')")
        cur.executemany(
            "INSERT INTO sm_route VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)", route_rows
        )
        cur.executemany(
            "INSERT INTO sm_stage VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,"
            " ST_SetSRID(ST_GeomFromWKB(%s), 2056))",
            stage_rows,
        )
        cur.executemany("INSERT INTO sm_stage_profile VALUES (%s, %s, %s)", profile_rows)

    counts = {level: sum(r[2] == level for r in route_rows) for level in SOURCES}
    print(f"{counts['snowshoe']} snowshoe and {counts['winter']} winter hiking trails loaded")


if __name__ == "__main__":
    main()
