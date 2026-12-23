"""Which webcams the map shows at which zoom: a level of detail for each, worked out here for the app to read.

Level by level, from the whole country in, a camera joins if it's far enough on the screen (SPACING_PX) from
those already there: that spreads them evenly, and one that shows stays when zooming in. The best are asked
first: a better picture before a poorer one, then the more touristic place (tourism.py). From ALL_LEVEL in,
all show; those without a picture, only a link, not before, so they never take the room of one with a picture.
"""

import math
from typing import NamedTuple

FIRST_LEVEL = 6  # the map's own limit, zoomed out (app/src/ui/map/MapView.tsx)
ALL_LEVEL = 13
# between two cameras, at the zoom the level starts at (twice that just before the next): about two symbols
SPACING_PX = 44
WORLD_PX = 512  # the world's width at zoom 0
SHARP_WIDTH = 1200  # px: an image that fills the app's panel, and most of its carousel


class Candidate(NamedTuple):
    lon: float
    lat: float
    quality: int
    tourism: float


class Level(NamedTuple):
    level: int  # the zoom it shows from
    rank: int  # 0: the best


def quality(cam: str | None, image: str | None, width: int | None) -> int:
    """3: a 360° panorama, 2: a sharp image, 1: a smaller one (or its size unknown), 0: only a link."""
    if cam:
        return 3
    if not image:
        return 0
    return 2 if (width or 0) >= SHARP_WIDTH else 1


def mercator(lon: float, lat: float) -> tuple[float, float]:
    """The place on a Web Mercator world 1 wide."""
    return lon / 360, -math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) / (2 * math.pi)


def levels(cams: list[Candidate]) -> list[Level]:
    """Each camera's level and rank, in the order given."""
    order = sorted(range(len(cams)), key=lambda i: (-cams[i].quality, -cams[i].tourism, i))
    at = [mercator(c.lon, c.lat) for c in cams]
    level = [ALL_LEVEL] * len(cams)
    shown: list[int] = []
    waiting = [i for i in order if cams[i].quality > 0]
    for zoom in range(FIRST_LEVEL, ALL_LEVEL):
        apart = SPACING_PX / (WORLD_PX * 2**zoom)
        still = []
        for i in waiting:
            if any(math.dist(at[i], at[s]) < apart for s in shown):
                still.append(i)
            else:
                level[i] = zoom
                shown.append(i)
        waiting = still
    rank = {i: n for n, i in enumerate(order)}
    return [Level(level[i], rank[i]) for i in range(len(cams))]
