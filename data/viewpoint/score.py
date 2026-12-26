"""How good a viewpoint is, 0 to 100, so the map shows the best first: its view, how known it is, how
touristic the place is. Each part is 0 to 1; the score is their weighted sum, and every part
is kept in the database.
"""

import math
from typing import NamedTuple

from view import View

WEIGHTS = {"view": 50, "known": 30, "touristic": 20}
VIEW_WEIGHTS = {"far": 0.4, "peaks": 0.3, "above": 0.3}
KNOWN_WEIGHTS = {"article": 0.4, "name": 0.3, "photo": 0.15, "about": 0.15}
# as good as it gets: about the best 3 in 100
FULL_FAR_KM = 35.0
FULL_PEAKS = 600
FULL_ABOVE_M = 600
FULL_TOURISM = 60.0


class Score(NamedTuple):
    score: float  # 0 to 100
    view: float  # the parts, 0 to 1
    known: float
    touristic: float


def part(value: float, full: float) -> float:
    return min(max(value / full, 0.0), 1.0)


def log_part(value: float, full: float) -> float:
    """The first few count the most: 10 peaks more matter over a wood, not on the Säntis."""
    return part(math.log1p(max(value, 0.0)), math.log1p(full))


def view_part(v: View) -> float:
    parts = {
        "far": part(v.far_km, FULL_FAR_KM),
        "peaks": log_part(v.peaks, FULL_PEAKS),
        "above": part(v.above_m, FULL_ABOVE_M),
    }
    return sum(VIEW_WEIGHTS[k] * p for k, p in parts.items())


def known_part(*, name: bool, article: bool, photo: bool, about: bool) -> float:
    """`article`: on Wikipedia; `photo`: named by OpenStreetMap; `about`: a website or a description."""
    has = {"name": name, "article": article, "photo": photo, "about": about}
    return sum(KNOWN_WEIGHTS[k] for k, yes in has.items() if yes)


def score(view: float, known: float, tourism: float) -> Score:
    """`tourism`: what the bundle has nearby (data/webcam/tourism.py)."""
    touristic = log_part(tourism, FULL_TOURISM)
    total = WEIGHTS["view"] * view + WEIGHTS["known"] * known + WEIGHTS["touristic"] * touristic
    return Score(round(total, 1), round(view, 3), round(known, 3), round(touristic, 3))
