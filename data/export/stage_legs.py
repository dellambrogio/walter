"""The legs of a SchweizMobil stage that aren't walked: a boat, a cable car, a rack railway, funicular or bus.

Wanderland's `Weg` layer (data/ref/wanderland_2056.gpkg) marks its path segments with `VerkehrM` (empty: on
foot); the stages don't say which of their stretches those are, so they're found by geometry: the stretch of
the stage's line that runs along such a segment (within TOLERANCE_M). Written into stages/{id}.json as `legs`
(metres along the line), for the app to draw them dashed and leave them out of the profile.
"""

from pathlib import Path
from typing import TypedDict

import numpy as np
import pyogrio
import shapely
from shapely.geometry.base import BaseGeometry

SRC = Path("data/ref/wanderland_2056.gpkg")
MODES = {"boat": "boat", "Zahnrad- und Standseilbahn": "rail", "Luftseilbahn": "cable_car", "Bus": "bus"}
TOLERANCE_M = 25.0  # a stage's line and the segment it follows differ by a few metres
SAMPLE_M = 20.0  # the segment is checked every this many metres
MIN_LEG_M = 400.0  # shorter: a crossing, or a path beside the track (no stage has a shorter real leg)
GAP_M = 4 * SAMPLE_M  # a longer gap along the line between the segment's points: the line left it


class Leg(TypedDict):
    from_m: int
    to_m: int
    mode: str


def segments(src: Path = SRC) -> list[tuple[BaseGeometry, str]]:
    """The non-walking segments (LV95: lines, or multi-lines) and their mode."""
    weg = pyogrio.read_dataframe(src, layer="Weg", columns=["VerkehrM"])
    out = []
    for geom, mode in zip(weg.geometry, weg["VerkehrM"], strict=True):
        if mode in MODES:
            out.append((shapely.force_2d(geom), MODES[mode]))
    return out


def legs(line: BaseGeometry, segs: list[tuple[BaseGeometry, str]]) -> list[Leg]:
    """The stretches of `line` (a stage's line, as read from the database) that follow a non-walking segment,
    in order along it."""
    found: list[Leg] = []
    for seg, mode in segs:
        if line.distance(seg) > TOLERANCE_M:
            continue
        n = max(2, int(seg.length / SAMPLE_M) + 1)
        points = [seg.interpolate(d) for d in np.linspace(0, seg.length, n)]
        along = sorted(line.project(p) for p in points if line.distance(p) <= TOLERANCE_M)
        # Only where the line runs along it: a gap means it left and came back (a loop touching it twice)
        start = 0
        for i in range(1, len(along) + 1):
            if i == len(along) or along[i] - along[i - 1] > GAP_M:
                if along[i - 1] - along[start] >= MIN_LEG_M:
                    found.append({"from_m": round(along[start]), "to_m": round(along[i - 1]), "mode": mode})
                start = i
    found.sort(key=lambda leg: leg["from_m"])
    merged: list[Leg] = []
    for leg in found:  # a leg made of several segments
        if merged and merged[-1]["mode"] == leg["mode"] and leg["from_m"] <= merged[-1]["to_m"] + TOLERANCE_M:
            merged[-1]["to_m"] = max(merged[-1]["to_m"], leg["to_m"])
        else:
            merged.append(leg)
    return merged
