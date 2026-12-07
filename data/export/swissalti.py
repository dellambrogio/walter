"""Heights from swisstopo's swissALTI3D at any LV95 point, for the trails' profiles (winter_trails.py).

swissALTI3D (© swisstopo, open data) comes as 1 km tiles, 2 m pixels, on data.geo.admin.ch (listed by its STAC
API, several years per tile: the newest is used). A tile is downloaded once and kept as a 10 m grid
(data/raw/swissalti3d/<east km>-<north km>.npy, in decimetres, ~20 kB): plenty for a profile every 25 m
and slopes over 100 m, ~50 MB for all the trails instead of the 2 m tiles' ~2.6 GB. A point is read from its
grid by bilinear interpolation; a point with no tile (abroad, or a failed download) is NaN.
"""

import io
import json
import sys
import time
import urllib.request
import warnings
from collections.abc import Iterable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "data/raw/swissalti3d"
STAC = "https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swissalti3d/items"
USER_AGENT = "Walter/0.1 (hiking map data export)"
CELL_M = 10  # the kept grid's pixel
PIXELS = 1000 // CELL_M
NODATA = 0  # in the kept grid (no point in Switzerland is at 0 m)

Tile = tuple[int, int]  # LV95 km of its south-west corner, e.g. (2662, 1146)


def tile_of(x: float, y: float) -> Tile:
    return int(x // 1000), int(y // 1000)


def path(tile: Tile) -> Path:
    return CACHE / f"{tile[0]}-{tile[1]}.npy"


def none(tile: Tile) -> Path:
    """Marks a tile swissALTI3D doesn't have (abroad)"""
    return CACHE / f"{tile[0]}-{tile[1]}.none"


# --- the tiles' addresses ---


def newest(features: Iterable[dict]) -> dict[Tile, str]:
    """{tile: its 2 m GeoTIFF's URL}, the newest year where a tile has several"""
    found: dict[Tile, tuple[str, str]] = {}
    for f in features:
        _, year, key = f["id"].split("_")  # swissalti3d_2024_2662-1146
        east, north = (int(v) for v in key.split("-"))
        href = next(
            (a["href"] for name, a in f["assets"].items() if name.endswith("_2_2056_5728.tif")),
            None,
        )
        if href and ((east, north) not in found or year > found[(east, north)][0]):
            found[(east, north)] = (year, href)
    return {tile: href for tile, (_, href) in found.items()}


def get(url: str, attempts: int = 4) -> bytes:
    for attempt in range(attempts):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except OSError as e:
            if attempt == attempts - 1:
                raise
            print(f"swissALTI3D: {e}, again", file=sys.stderr)
            time.sleep(2 * (attempt + 1))
    raise AssertionError


def addresses(tiles: set[Tile]) -> dict[Tile, str]:
    """The 2 m GeoTIFFs of these tiles, asked of the STAC API in 20 km blocks"""
    from pyproj import Transformer

    to_wgs84 = Transformer.from_crs("EPSG:2056", "EPSG:4326", always_xy=True)
    blocks = {(e // 20, n // 20) for e, n in tiles}
    features: list[dict] = []
    for be, bn in sorted(blocks):
        west, south = to_wgs84.transform(be * 20000 + 100, bn * 20000 + 100)
        east, north = to_wgs84.transform(be * 20000 + 19900, bn * 20000 + 19900)
        url: str | None = f"{STAC}?bbox={west:.5f},{south:.5f},{east:.5f},{north:.5f}&limit=100"
        while url:
            page = json.loads(get(url))
            features += page["features"]
            url = next((link["href"] for link in page.get("links", []) if link.get("rel") == "next"), None)
    return {t: href for t, href in newest(features).items() if t in tiles}


# --- the kept grids ---


def shrink(heights: np.ndarray) -> np.ndarray:
    """A 2 m tile (500 × 500, north up) as the kept 10 m grid: means of 5 × 5 pixels, in decimetres"""
    factor = heights.shape[0] // PIXELS
    blocks = heights[: PIXELS * factor, : PIXELS * factor].reshape(PIXELS, factor, PIXELS, factor)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)  # a cell with no data at all: NaN, kept as NODATA
        mean = np.nanmean(np.where(blocks < -1000, np.nan, blocks), axis=(1, 3))
    return np.where(np.isnan(mean), NODATA, np.round(mean * 10)).astype(np.uint16)


def fetch(tile: Tile, url: str) -> None:
    with rasterio.MemoryFile(io.BytesIO(get(url))) as memory, memory.open() as data:
        band = data.read(1).astype(np.float64)
        if data.nodata is not None:
            band[band == data.nodata] = np.nan
    path(tile).parent.mkdir(parents=True, exist_ok=True)
    np.save(path(tile), shrink(band))


def ensure(tiles: set[Tile]) -> None:
    """Download the tiles not kept yet (a few at a time)"""
    missing = {t for t in tiles if not path(t).is_file() and not none(t).is_file()}
    if not missing:
        return
    urls = addresses(missing)
    for tile in missing - urls.keys():  # abroad: not asked again
        none(tile).parent.mkdir(parents=True, exist_ok=True)
        none(tile).touch()
    print(f"swissALTI3D: {len(urls)} tiles to download ({len(missing) - len(urls)} not in swissALTI3D)")
    done = 0

    def one(item: tuple[Tile, str]) -> None:
        nonlocal done
        try:
            fetch(*item)
        except OSError as e:
            print(f"swissALTI3D {item[0]}: {e}", file=sys.stderr)
        done += 1
        if done % 100 == 0:
            print(f"swissALTI3D: {done}/{len(urls)}")

    with ThreadPoolExecutor(8) as pool:
        list(pool.map(one, sorted(urls.items())))


# --- heights ---


class Heights:
    """Heights at LV95 points from the kept grids (loaded as needed)"""

    def __init__(self) -> None:
        self.grids: dict[Tile, np.ndarray | None] = {}

    def grid(self, tile: Tile) -> np.ndarray | None:
        if tile not in self.grids:
            p = path(tile)
            self.grids[tile] = np.load(p).astype(np.float64) / 10 if p.is_file() else None
        return self.grids[tile]

    def at(self, x: float, y: float) -> float:
        """The height at a point, bilinear between the 10 m cells' centres; NaN without data"""
        # pixel coordinates from the tiles' grid, as one plane: column from the west, row from the north
        col = x / CELL_M - 0.5
        row_north = y / CELL_M - 0.5
        c0, r0 = int(np.floor(col)), int(np.floor(row_north))
        fc, fr = col - c0, row_north - r0
        corners = [[self.value(c0 + dc, r0 + dr) for dc in (0, 1)] for dr in (0, 1)]
        values = np.array(corners)
        if np.isnan(values).any():
            near = values[~np.isnan(values)]
            return float(near.mean()) if near.size else float("nan")
        south = values[0][0] * (1 - fc) + values[0][1] * fc
        north = values[1][0] * (1 - fc) + values[1][1] * fc
        return float(south * (1 - fr) + north * fr)

    def value(self, col: int, row: int) -> float:
        """One kept cell by its column (from the west) and row (from the south) over all of Switzerland"""
        tile = (col // PIXELS, row // PIXELS)
        grid = self.grid(tile)
        if grid is None:
            return float("nan")
        v = grid[PIXELS - 1 - row % PIXELS, col % PIXELS]  # the grid's rows go north to south
        return float("nan") if v == NODATA else float(v)

    def along(self, points: Iterable[tuple[float, float]]) -> list[float]:
        return [self.at(x, y) for x, y in points]
