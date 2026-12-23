"""How touristic a place is, for the webcams of the best-known ones to show first on the map (levels.py).

No list of destinations: what the bundle has within AROUND_KM says it: hotels (the 4 and 5 star ones twice),
lifts, sights and viewpoints.
"""

import json
import math
import re
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import numpy as np

AROUND_KM = 3.0
KM_PER_DEG = 111.32
WEIGHTS = {
    "places/hotels.geojson": 1.0,
    "places/sights.geojson": 0.5,
    "places/viewpoints.geojson": 0.25,
    "lifts.geojson": 1.5,  # each end
}
GOOD_HOTEL = re.compile(r"[45] stars")


def points(path: Path) -> Iterator[tuple[float, float, dict[str, Any]]]:
    """Each feature's place: a point's own, a lift's two ends."""
    for f in json.loads(path.read_text())["features"]:
        g, props = f["geometry"], f["properties"] or {}
        if g["type"] == "Point":
            yield g["coordinates"][0], g["coordinates"][1], props
        elif g["type"] == "LineString":
            for end in (g["coordinates"][0], g["coordinates"][-1]):
                yield end[0], end[1], props


class Tourism:
    """The bundle's places (`static`: its folder; a file it lacks counts for nothing)."""

    def __init__(self, static: Path) -> None:
        rows = [
            (lon, lat, weight * (2 if GOOD_HOTEL.search(props.get("detail") or "") else 1))
            for name, weight in WEIGHTS.items()
            if (static / name).exists()
            for lon, lat, props in points(static / name)
        ]
        self.places = np.array(rows, dtype=float).reshape(-1, 3)

    def at(self, lon: float, lat: float) -> float:
        x, y, weight = self.places.T
        east = (x - lon) * math.cos(math.radians(lat))
        near = np.hypot(east, y - lat) * KM_PER_DEG < AROUND_KM
        return round(float(weight[near].sum()), 2)
