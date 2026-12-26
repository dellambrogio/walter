"""Names for the viewpoints OpenStreetMap has none for, from swissNAMES3D (© swisstopo, open government data).

1. On the spot: a summit, pass, rock or swisstopo's own viewpoint within ON_M (a tower within TOWER_M) gives
   its name as it is, to the closest viewpoint only.
2. Else the closest name within NEAR_M, those and the names of fields and places: "Viewpoint near Wissiflue",
   as the viewpoint itself isn't called that.
3. Else the same within FAR_M, with the hamlets and villages. Farther, none.
"""

import csv
import io
import sys
import zipfile
from collections.abc import Collection
from pathlib import Path
from typing import NamedTuple

import shapely

sys.path.append(str(Path(__file__).resolve().parents[1] / "export"))
import mountain_restaurants  # noqa: E402  (it downloads swissNAMES3D)

SPOTS = {
    "Aussichtspunkt", "Hauptgipfel", "Gipfel", "Alpiner Gipfel", "Haupthuegel", "Huegel", "Felskopf", "Pass",
    "Strassenpass",
}  # fmt: skip
TOWERS = {"Turm"}
FIELDS = {"Flurname swisstopo", "Lokalname swisstopo"}
SETTLEMENTS = {"Ort", "Ortsteil", "Quartier", "Quartierteil"}
KINDS = SPOTS | TOWERS | FIELDS | SETTLEMENTS
ON_M = 100.0
TOWER_M = 30.0
NEAR_M = 300.0
FAR_M = 500.0


class Place(NamedTuple):
    name: str
    kind: str  # swissNAMES3D's OBJEKTART
    x: float  # Swiss coordinates (LV95)
    y: float


class Given(NamedTuple):
    name: str  # as the app shows it
    kind: str
    distance_m: int


def load(path: Path = mountain_restaurants.NAMES_RAW) -> list[Place]:
    """swissNAMES3D's points of these kinds; a place with a name in two languages gives its first."""
    if not path.exists():
        mountain_restaurants.names()
    found: dict[str, Place] = {}
    with zipfile.ZipFile(path) as z:
        file = next(n for n in z.namelist() if n.endswith("_PKT.csv"))
        with z.open(file) as f:
            for row in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"), delimiter=";"):
                if row["OBJEKTART"] in KINDS and row["NAME"].strip():
                    place = Place(row["NAME"].strip(), row["OBJEKTART"], float(row["E"]), float(row["N"]))
                    found.setdefault(row["UUID"], place)
    return list(found.values())


def closest(
    points: list[tuple[float, float]], places: list[Place], kinds: Collection[str], within: float
) -> dict[int, tuple[float, Place]]:
    """For each point (by its index) with one of these kinds within reach: how far, and which."""
    some = [p for p in places if p.kind in kinds]
    if not some or not points:
        return {}
    tree = shapely.STRtree(shapely.points([(p.x, p.y) for p in some]))
    (which, place), away = tree.query_nearest(
        shapely.points(points), max_distance=within, return_distance=True, all_matches=False
    )
    return {int(i): (float(d), some[int(p)]) for i, p, d in zip(which, place, away, strict=True)}


def give(points: list[tuple[float, float]], places: list[Place]) -> list[Given | None]:
    """A name for each point, in Swiss coordinates; None when there's nothing close."""
    given: list[Given | None] = [None] * len(points)
    taken: set[Place] = set()
    spots = [
        (d, i, p)
        for kinds, within in ((SPOTS, ON_M), (TOWERS, TOWER_M))
        for i, (d, p) in closest(points, places, kinds, within).items()
    ]
    for d, i, p in sorted(spots):
        if given[i] is None and p not in taken:
            taken.add(p)
            given[i] = Given(p.name, p.kind, round(d))
    for kinds, within in ((SPOTS | FIELDS, NEAR_M), (SPOTS | FIELDS | SETTLEMENTS, FAR_M)):
        for i, (d, p) in closest(points, places, kinds, within).items():
            if given[i] is None:
                given[i] = Given(f"Viewpoint near {p.name}", p.kind, round(d))
    return given
