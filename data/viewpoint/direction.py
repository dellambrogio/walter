"""OpenStreetMap's `direction` of a viewpoint: the ways one looks from it, as the rays the best view may face.

"180", "SW", "90-270" (clockwise), "W-NE", or several, "60;120;180". What can't be read, or is the whole
circle, is None: any way.
"""

import re

import numpy as np
from view import ACROSS, RAYS, Array

POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
AROUND = 15.0  # degrees either side of a single direction: it's rarely mapped to the degree


def degrees(text: str) -> float | None:
    text = text.strip().upper().removesuffix("°")
    if text in POINTS:
        return POINTS.index(text) * 22.5
    return float(text) % 360 if re.fullmatch(r"\d{1,3}(\.\d+)?", text) and float(text) <= 360 else None


def allowed(tag: str | None) -> Array | None:
    """The rays (view.py) the middle of the view may be on: in a range, so that the view stays inside it."""
    rays = np.arange(RAYS) * 360 / RAYS
    found = np.zeros(RAYS, dtype=bool)
    for one in re.split(r"[;,]", tag or ""):
        ends = [degrees(end) for end in one.split("-")]
        if len(ends) == 1 and ends[0] is not None:
            start, width = ends[0] - AROUND, 2 * AROUND
        elif len(ends) == 2 and ends[0] is not None and ends[1] is not None:
            width = (ends[1] - ends[0]) % 360
            if width == 0:
                return None
            inside = min(ACROSS / 2, width / 2)
            start, width = ends[0] + inside, width - 2 * inside
        else:
            return None
        found |= (rays - start) % 360 <= width + 360 / RAYS / 2
    return found if found.any() else None
