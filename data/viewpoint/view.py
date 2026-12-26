"""What can be seen from a viewpoint, worked out from the ground's heights: swissALTIRegio at 80 m,
Switzerland and some 50 km around it.

From the eye, rays go out every half degree to 60 km, with the Earth's curvature and the usual refraction. A
point on a ray is seen when no nearer one stands higher in the view; a peak, when nothing before it on its
ray does.

Bare ground, in steps of 80 m: woods, houses and a small cliff in front aren't in it. So a clearing's view may
be better than the real one, and a rock's over a gorge worse.
"""

import math
from pathlib import Path
from typing import NamedTuple

import numpy as np
import rasterio
from pyproj import Transformer

DEM = Path(__file__).resolve().parents[1] / "ref" / "swissaltiregio_80m.tif"
DEM_URL = "https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio/swissaltiregio_2056_5728.tif"
CELL_M = 80.0
RAYS = 720  # one every half degree
SECTORS = 72  # kept for the database: the farthest ground seen per 5°
FIRST_M = 160.0  # nearer, the cells are the viewpoint's own
FAR_M = 60_000.0
EYE_M = 2.0
FAR_VIEW_M = 10_000.0  # a direction is open when ground this far is seen
AROUND_M = 3_000.0  # how high it stands: over the ground in this circle
PEAK_SLACK_M = 15.0  # a summit is a little higher or lower than its cell
MAPPED_OFF_M = 100.0  # a mapped height further than this from the ground's is a mistake
ACROSS = 60  # degrees the app's panorama shows when it opens (app/src/ui/panorama/view.ts)
STAND_OUT = 0.6  # of a direction's worth: the peaks standing out there; the rest, how far one sees
NEAR_PEAK_M = 3_000.0  # a hump this near counts half: the far mountains over it
EARTH_M = 6_371_000.0
REFRACTION = 0.13

Array = np.ndarray


class View(NamedTuple):
    ground_m: int  # the height counted from: the mapped one, or the ground's
    above_m: int  # over the average ground within AROUND_M (less than 0: in a hollow)
    far_km: float  # how far the ground is seen, averaged over all directions
    farthest_km: float
    farthest_deg: int  # which way that is, 0 north, 90 east
    open: float  # the part of the circle with a far view (FAR_VIEW_M), 0 to 1
    peaks: int  # the named peaks in sight
    facing_deg: int  # the middle of the best view, ACROSS wide (facing())
    rose: list[float]  # km seen in each of the SECTORS, from north, clockwise


def distances() -> Array:
    """The points on a ray: every cell at first, then every 2% of the distance."""
    d = [FIRST_M]
    while d[-1] < FAR_M:
        d.append(d[-1] + max(CELL_M, d[-1] * 0.02))
    return np.array(d[:-1])


def drop(d: Array) -> Array:
    """How far below the level line the ground is at that distance: the Earth's curve, less the refraction."""
    return d * d * (1 - REFRACTION) / (2 * EARTH_M)


class Terrain:
    """The heights, a square grid in Swiss coordinates (LV95): `west`, `north` its corner."""

    def __init__(self, heights: Array, west: float, north: float) -> None:
        self.heights = heights
        self.west, self.north = west, north
        self.d = distances()
        angles = np.radians(np.arange(RAYS) * 360 / RAYS)
        self.dx, self.dy = np.outer(np.sin(angles), self.d), np.outer(np.cos(angles), self.d)
        self.fall = drop(self.d)
        reach = np.arange(-AROUND_M, AROUND_M + 1, CELL_M)
        x, y = np.meshgrid(reach, reach)
        near = np.hypot(x, y) <= AROUND_M
        self.around_x, self.around_y = x[near], y[near]

    def at(self, x: Array, y: Array) -> Array:
        """The ground's height; -inf outside the grid, which hides nothing and isn't seen."""
        col = np.floor((x - self.west) / CELL_M).astype(np.int64)
        row = np.floor((self.north - y) / CELL_M).astype(np.int64)
        rows, cols = self.heights.shape
        inside = (row >= 0) & (row < rows) & (col >= 0) & (col < cols)
        found = np.full(x.shape, -np.inf)
        found[inside] = self.heights[row[inside], col[inside]]
        return found

    def view(
        self,
        x: float,
        y: float,
        peaks: Array,
        mapped_m: float | None = None,
        tower_m: float = 0,
        allowed: Array | None = None,
    ) -> View:
        """The view from a place in Swiss coordinates; `peaks`: rows of x, y, height;
        `allowed`: the rays the best view may face, all without it."""
        ground = float(self.at(np.array([x]), np.array([y]))[0])
        if not math.isfinite(ground):
            raise ValueError(f"outside the terrain model: {x:.0f}, {y:.0f}")
        # a summit's cell is lower than the summit: its mapped height is the better one
        height = mapped_m if mapped_m is not None and abs(mapped_m - ground) <= MAPPED_OFF_M else ground
        eye = height + EYE_M + tower_m
        slope = (self.at(x + self.dx, y + self.dy) - self.fall - eye) / self.d
        highest = np.maximum.accumulate(slope, axis=1)
        before = np.hstack([np.full((RAYS, 1), -np.inf), highest[:, :-1]])
        seen = np.isfinite(slope) & (slope >= before)
        far = np.where(seen, self.d, 0).max(axis=1)
        around = self.at(x + self.around_x, y + self.around_y)
        way = int(far.argmax())
        rays, worth = self.peaks_seen(x, y, eye, peaks, before)
        return View(
            ground_m=round(height),
            above_m=round(height - float(around[np.isfinite(around)].mean())),
            far_km=round(float(far.mean()) / 1000, 1),
            farthest_km=round(float(far.max()) / 1000, 1),
            farthest_deg=round(way * 360 / RAYS),
            open=round(float((far >= FAR_VIEW_M).mean()), 2),
            peaks=len(rays),
            facing_deg=facing(far, rays, worth, allowed),
            rose=[round(float(km), 1) for km in far.reshape(SECTORS, -1).max(axis=1) / 1000],
        )

    def peaks_seen(self, x: float, y: float, eye: float, peaks: Array, before: Array) -> tuple[Array, Array]:
        """The peaks in sight: the ray each is on, and how much it stands out in the view."""
        east, north = peaks[:, 0] - x, peaks[:, 1] - y
        d = np.hypot(east, north)
        near = (d > FIRST_M) & (d < FAR_M)
        east, north, d, top = east[near], north[near], d[near], peaks[near, 2]
        ray = np.round(np.degrees(np.arctan2(east, north)) * RAYS / 360).astype(int) % RAYS
        # up to two cells before it: those next to it are the mountain itself
        step = np.maximum(np.searchsorted(self.d, d - 2 * CELL_M) - 1, 0)
        slope = (top - drop(d) - eye) / d
        seen = slope + PEAK_SLACK_M / d >= before[ray, step]
        # its angle over the horizon, from a little below it (from a summit all are); high ones count more
        tall = np.clip(np.degrees(slope[seen]) + 2, 0.2, 12)
        return ray[seen], tall * top[seen] / 1000 * d[seen] / (d[seen] + NEAR_PEAK_M)


def facing(far: Array, rays: Array, worth: Array, allowed: Array | None = None) -> int:
    """The way to look: the middle of the ACROSS degrees with the most to see, high peaks and the far ground,
    what's in the middle counting more than at the sides."""
    half = RAYS * ACROSS // 720
    window = np.cos(np.linspace(-1, 1, 2 * half + 1) * math.pi / 2 * 0.8)
    at = (np.arange(RAYS)[:, None] + np.arange(-half, half + 1)) % RAYS
    best = np.zeros(SECTORS)  # each sector's best peak only: a crowd of small far ones isn't a view
    np.maximum.at(best, rays * SECTORS // RAYS, worth)
    best = np.repeat(best, RAYS // SECTORS)
    peaks, ground = best[at] @ window, np.sqrt(far / FAR_M)[at] @ window
    total = STAND_OUT * peaks / (peaks.max() or 1) + (1 - STAND_OUT) * ground / (ground.max() or 1)
    if allowed is not None and allowed.any():
        total = np.where(allowed, total, -1)
    return round(int(total.argmax()) * 360 / RAYS) % 360


def swiss() -> Transformer:
    """From lon, lat to Swiss coordinates."""
    return Transformer.from_crs(4326, 2056, always_xy=True)


def load(path: Path = DEM) -> Terrain:
    """The country's terrain, downloaded when missing (its 80 m overview, about 100 MB)."""
    if not path.exists():
        print(f"downloading the terrain model → {path}")
        path.parent.mkdir(parents=True, exist_ok=True)
        with rasterio.open(DEM_URL) as src:
            shape = (round(src.height * src.res[0] / CELL_M), round(src.width * src.res[0] / CELL_M))
            heights = src.read(1, out_shape=shape)
            profile = {
                "driver": "GTiff",
                "height": shape[0],
                "width": shape[1],
                "count": 1,
                "dtype": "float32",
                "crs": src.crs,
                "transform": rasterio.Affine(CELL_M, 0, src.bounds.left, 0, -CELL_M, src.bounds.top),
                "compress": "deflate",
            }
        part = path.with_suffix(".part")
        with rasterio.open(part, "w", **profile) as dst:
            dst.write(heights.astype("float32"), 1)
        part.replace(path)
    with rasterio.open(path) as src:
        if src.res != (CELL_M, CELL_M):
            raise ValueError(f"{path}: cells of {src.res}, not {CELL_M:.0f} m")
        return Terrain(src.read(1), src.bounds.left, src.bounds.top)
