"""The sea of fog (Hochnebel) from MeteoSwiss's ICON-CH1 and ICON-CH2 weather models, for the static site's
Fog layer.

Usage: python3 data/weather/fog.py OUT_DIR   (`just fog`: OUT_DIR = data/processed/static/fog)
       python3 data/weather/fog.py --newest  (prints the newest complete run, downloads nothing: the Action
                                              deploys on its schedule only when the site's run is older)

ICON-CH1-EPS (open data, CC BY, "Source: MeteoSwiss"): ~1 km, a new run every 3 hours, 33 hours ahead, kept
online 24 hours; after its last hour, ICON-CH2-EPS: ~2 km, a new run every 6 hours, 120 hours ahead (days 3-5;
MODELS). Their control member (not the perturbed ones) gives per model cell and hour the low cloud cover
(CLCL, 800 hPa to the ground), the mid cloud cover (CLCM) and the top of the clouds (CDCT, m above sea level).
Fog, as the app shows it: low cloud with not much above it, its top above the ground and below FOG_MAX_TOP.
Its top is CDCT, smoothed over the neighbouring fog cells so the sea of fog is flat, as it is. Overcast: other
thick low or mid cloud (deep cloud from the ground up, or a layer above the fog): no sun higher up either.
Its cloud deck: the top of the overcast's clouds (CDCT), for the 3D map to draw the clouds at their height.

Writes, for each hour from FIRST_HOUR to LAST_HOUR (Swiss time) in the run, one 8-bit greyscale PNG on a
regular WGS84 grid: the fog top in STEP_M steps, 0 = no fog, OVERCAST = overcast; and index.json (the run,
the grid, the hours, each hour's model, fog top and overcast share on the Plateau for the map's note). Read by
app/src/data_providers/meteoswiss/fog.ts. Next to each, an hour's cloud deck (`deck` in the index,
<hour>-deck.png): the overcast's cloud top in STEP_M steps (capped at 254), 0 where not overcast or no top.

Runs unattended (later in a GitHub Action): everything is written to a new folder that replaces OUT_DIR only
when all of it worked, so a failed run leaves the files as they were; without an ICON-CH2 run it's ICON-CH1's
days only. The models' grids (37 MB and 11 MB, constant) are kept in data/raw/icon/; ~40 files of ~2.2 MB
(ICON-CH1) and ~140 of ~0.6 MB (ICON-CH2) are downloaded per run. With WALTER_ICON_FILES set to a folder,
the run's files are kept there and shared with snow.py, wind.py and clouds.py (FILES_ENV; `just weather`, the
deploy).
"""

import datetime as dt
import hashlib
import json
import os
import shutil
import struct
import sys
import tempfile
import time
import urllib.error
import urllib.request
import warnings
import zlib
from collections.abc import Callable
from pathlib import Path
from typing import NamedTuple, TypedDict
from zoneinfo import ZoneInfo

import numpy as np
from numpy.typing import NDArray

STAC = "https://data.geo.admin.ch/api/stac/v1"
CACHE = Path(__file__).resolve().parents[1] / "raw" / "icon"
USER_AGENT = "Walter/0.1 (hiking map, fog)"
SWISS = ZoneInfo("Europe/Zurich")


class Model(NamedTuple):
    name: str  # as the index names it
    collection: str  # MeteoSwiss's STAC collection
    constants: str  # its grid: cell centres and ground height
    steps: int  # hours ahead a complete run reaches


CH1 = Model(
    "ICON-CH1", "ch.meteoschweiz.ogd-forecasting-icon-ch1", "horizontal_constants_icon-ch1-eps.grib2", 33
)
CH2 = Model(
    "ICON-CH2", "ch.meteoschweiz.ogd-forecasting-icon-ch2", "horizontal_constants_icon-ch2-eps.grib2", 120
)
MODELS = (CH1, CH2)  # in order: each takes the hours after the one before's last
SOURCE = "MeteoSwiss ICON-CH1-EPS and ICON-CH2-EPS (control)"

VARIABLES = ("CLCL", "CLCM", "CDCT")
FIRST_HOUR, LAST_HOUR = 6, 18  # Swiss time: the hours a hiker cares about

# The fog rule (tuned on 4-5 Dec 2026: Plateau under fog, top ~850 m; Valais and Ticino clear)
FOG_MIN_LOW = 50.0  # % low cloud cover (CLCL) at least
FOG_MAX_MID = 50.0  # % mid cloud cover (CLCM) below: a layer above is overcast, not a sea of fog
FOG_MAX_TOP = 2500.0  # m: a higher top is a cloud deck, not fog
OVERCAST_MIN = 50.0  # % low or mid cloud cover that, without a sea of fog, makes it overcast
SMOOTH = 3  # the top is the median of the fog cells within ±SMOOTH grid cells

STEP_M = 20  # the PNG value × STEP_M = fog top (m): up to 254 × 20 m = 5,080 m
OVERCAST = 255  # the PNG value for overcast
# ~1 km cells: west and south edges, cell size, columns, rows (row 0: north). Switzerland and ~50 km around it
# (as SWISS_BOUNDS in the app), so the map can fade the fog out softly past the border (rim in layers/fog.ts)
WEST, SOUTH, DLON, DLAT, WIDTH, HEIGHT = 5.1375, 45.394, 0.0125, 0.009, 508, 315
NORTH, EAST = SOUTH + DLAT * HEIGHT, WEST + DLON * WIDTH
# The Plateau, roughly (lon, lat box): the note's "fog top ~850 m" is the median there
PLATEAU = (6.3, 46.6, 9.6, 47.7)

Field = NDArray[np.float64]


class Grid(TypedDict):
    west: float
    south: float
    east: float
    north: float
    width: int
    height: int


class Hour(TypedDict):
    time: str  # UTC, ISO
    model: str  # the Model's name
    file: str
    deck: str  # the overcast's cloud top, same grid and steps
    plateau_m: int | None  # the fog top on the Plateau, None when there's no fog there
    overcast: float  # the share of the Plateau that is overcast, 0-1


class Index(TypedDict):
    run: str  # ICON-CH1's run (the first model's)
    runs: dict[str, str]  # each model's run, by its name
    source: str
    step_m: int
    grid: Grid
    hours: list[Hour]


# --- the fog, on the model's cells and on our grid ---


def fog_top(clcl: Field, clcm: Field, cdct: Field, hsurf: Field) -> Field:
    """Per model cell: the fog top (m above sea level), NaN where there's no fog."""
    fog = (clcl >= FOG_MIN_LOW) & (clcm < FOG_MAX_MID) & (cdct > hsurf) & (cdct <= FOG_MAX_TOP)
    return np.where(fog, cdct, np.nan)


def overcast(clcl: Field, clcm: Field, top: Field) -> NDArray[np.bool_]:
    """Per model cell: overcast (thick low or mid cloud) where there's no sea of fog (`top` NaN)."""
    return np.isnan(top) & ((clcl >= OVERCAST_MIN) | (clcm >= OVERCAST_MIN))


def deck_top(cloudy: NDArray[np.bool_], cdct: Field, hsurf: Field) -> Field:
    """Per model cell: the overcast's cloud top (m above sea level), NaN where not overcast or no top."""
    return np.where(cloudy & (cdct > hsurf), cdct, np.nan)


def cells(lon: Field, lat: Field) -> tuple[NDArray[np.intp], NDArray[np.bool_]]:
    """Each model cell's grid cell (flat index, row 0 north) and whether it's inside the grid."""
    col = np.floor((lon - WEST) / DLON).astype(np.intp)
    row = np.floor((NORTH - lat) / DLAT).astype(np.intp)
    inside = (col >= 0) & (col < WIDTH) & (row >= 0) & (row < HEIGHT)
    return np.where(inside, row * WIDTH + col, 0), inside


def regrid(
    top: Field, cloudy: NDArray[np.bool_], where: NDArray[np.intp], inside: NDArray[np.bool_]
) -> tuple[Field, NDArray[np.bool_]]:
    """The model cells onto the grid: fog where most of a grid cell's model cells are fog, the mean of their
    tops; else overcast where most are overcast. Grid cells without a model cell (the model's cells are a
    little bigger) take their neighbours'."""
    n = WIDTH * HEIGHT
    fog = inside & np.isfinite(top)
    grey = inside & cloudy
    count = np.bincount(where[inside], minlength=n).astype(np.float64)
    foggy = np.bincount(where[fog], minlength=n).astype(np.float64)
    total = np.bincount(where[fog], weights=top[fog], minlength=n)
    dull = np.bincount(where[grey], minlength=n).astype(np.float64)
    for _ in range(3):  # fill the empty cells from their 3×3 neighbours
        empty = count == 0
        if not empty.any():
            break
        count, foggy, total, dull = (np.where(empty, neighbours(a), a) for a in (count, foggy, total, dull))
    with np.errstate(invalid="ignore", divide="ignore"):
        is_fog = (count > 0) & (foggy * 2 >= count)
        out = np.where(is_fog, total / foggy, np.nan)
    is_grey = ~is_fog & (count > 0) & (dull * 2 >= count)
    return out.reshape(HEIGHT, WIDTH), is_grey.reshape(HEIGHT, WIDTH)


def regrid_mean(values: Field, where: NDArray[np.intp], inside: NDArray[np.bool_]) -> Field:
    """The mean of the model cells' values (NaN: none) in each grid cell, NaN where none has one; grid cells
    without a model cell take their neighbours', as in regrid."""
    n = WIDTH * HEIGHT
    some = inside & np.isfinite(values)
    count = np.bincount(where[some], minlength=n).astype(np.float64)
    total = np.bincount(where[some], weights=values[some], minlength=n)
    for _ in range(3):
        empty = count == 0
        if not empty.any():
            break
        count, total = (np.where(empty, neighbours(a), a) for a in (count, total))
    with np.errstate(invalid="ignore", divide="ignore"):
        return np.where(count > 0, total / count, np.nan).reshape(HEIGHT, WIDTH)


def deck(
    cell_deck: Field, grey: NDArray[np.bool_], where: NDArray[np.intp], inside: NDArray[np.bool_]
) -> Field:
    """The cloud deck on the grid: the overcast cells' cloud top, smoothed like the fog's; NaN elsewhere."""
    return np.where(grey, smooth(regrid_mean(cell_deck, where, inside)), np.nan)


def neighbours(flat: Field, shape: tuple[int, int] | None = None) -> Field:
    """The sum over each cell's 3×3 neighbourhood (on a grid of shape rows × columns, the fog's unless given,
    as a flat array)."""
    height, width = shape or (HEIGHT, WIDTH)
    a = np.pad(flat.reshape(height, width), 1)
    total = np.zeros((height, width))
    for r in range(3):
        for c in range(3):
            total += a[r : r + height, c : c + width]
    return total.reshape(-1)


def despeckle(grey: NDArray[np.bool_]) -> NDArray[np.bool_]:
    """Overcast only where most of the 3×3 cells around are: single cells would be grey specks on the map."""
    around = neighbours(grey.astype(np.float64).reshape(-1)).reshape(HEIGHT, WIDTH)
    return grey & (around >= 5)


def smooth(top: Field) -> Field:
    """Each fog cell's top: the median of the fog cells around it, so the sea of fog is flat."""
    size = 2 * SMOOTH + 1
    padded = np.pad(top, SMOOTH, constant_values=np.nan)
    windows = np.lib.stride_tricks.sliding_window_view(padded, (size, size))
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)  # all-NaN windows: no fog there anyway
        median = np.nanmedian(windows.reshape(HEIGHT, WIDTH, -1), axis=2)
    return np.where(np.isfinite(top), median, np.nan)


def encode(top: Field, grey: NDArray[np.bool_]) -> NDArray[np.uint8]:
    """The fog top in STEP_M steps (1 to 254), OVERCAST where overcast, 0 where neither."""
    steps = np.clip(np.round(np.nan_to_num(top, nan=0.0) / STEP_M), 1, OVERCAST - 1)
    return np.where(np.isfinite(top), steps, np.where(grey, OVERCAST, 0)).astype(np.uint8)


def on_plateau(a: NDArray[np.generic]) -> NDArray[np.generic]:
    w, s, e, n = PLATEAU
    c0, c1 = int((w - WEST) / DLON), int((e - WEST) / DLON)
    r0, r1 = int((NORTH - n) / DLAT), int((NORTH - s) / DLAT)
    return a[r0:r1, c0:c1]


def plateau(top: Field) -> int | None:
    """The median fog top over the Plateau's fog cells, to STEP_M; None without fog there."""
    area = on_plateau(top)
    fog = area[np.isfinite(area)]
    # A few foggy cells are no sea of fog
    if fog.size < 0.02 * area.size:
        return None
    return int(round(float(np.median(fog)) / STEP_M) * STEP_M)


def plateau_overcast(grey: NDArray[np.bool_]) -> float:
    """The share of the Plateau that is overcast."""
    area = on_plateau(grey)
    return round(float(np.count_nonzero(area)) / area.size, 2)


def png8(pixels: NDArray[np.uint8]) -> bytes:
    """An 8-bit greyscale PNG."""

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    h, w = pixels.shape
    raw = b"".join(b"\x00" + pixels[r].tobytes() for r in range(h))  # filter 0 on each row
    header = struct.pack(">IIBBBBB", w, h, 8, 0, 0, 0, 0)
    body = chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    return b"\x89PNG\r\n\x1a\n" + body


def grid() -> Grid:
    return {
        "west": WEST,
        "south": SOUTH,
        "east": round(EAST, 6),
        "north": round(NORTH, 6),
        "width": WIDTH,
        "height": HEIGHT,
    }


def file_name(time: dt.datetime) -> str:
    return f"{time.astimezone(dt.UTC):%Y%m%dT%H%MZ}.png"


def in_day(time: dt.datetime) -> bool:
    """An hour a hiker cares about (Swiss time)."""
    return FIRST_HOUR <= time.astimezone(SWISS).hour <= LAST_HOUR


# --- MeteoSwiss: finding the run, downloading, reading GRIB ---


# s to wait before each new try: MeteoSwiss's servers reset a connection now and then
RETRIES = (2, 5, 15, 30)


def request(url: str, body: dict[str, object] | None = None, waits: tuple[float, ...] = RETRIES) -> bytes:
    """The response's body; a reset connection, a timeout or a server error (5xx) is tried again after each of
    `waits`"""
    data = json.dumps(body).encode() if body is not None else None
    headers = {"User-Agent": USER_AGENT, **({"Content-Type": "application/json"} if data else {})}
    for wait in (*waits, None):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, headers), timeout=300) as response:
                return response.read()
        except urllib.error.HTTPError as e:
            if e.code < 500 or wait is None:
                raise
        except (urllib.error.URLError, ConnectionError, TimeoutError):
            if wait is None:
                raise
        print(f"{url}: no answer, trying again in {wait:g} s", file=sys.stderr)
        time.sleep(wait)
    raise AssertionError("unreachable")


Item = tuple[str, str, dt.datetime, str]  # variable, reference time, valid time, file url


def search(variable: str, model: Model = CH1) -> list[Item]:
    """Every control-member file of a variable online now (all runs of the last 24 h)."""
    body: dict[str, object] = {
        "collections": [model.collection],
        "forecast:variable": variable,
        "forecast:perturbed": False,
        "limit": 100,
    }
    items: list[Item] = []
    while True:
        page = json.loads(request(f"{STAC}/search", body))
        for f in page["features"]:
            p = f["properties"]
            if not f["assets"]:  # listed a moment before its file is there: the run isn't complete yet
                continue
            (asset,) = f["assets"].values()
            valid = dt.datetime.fromisoformat(p["datetime"].replace("Z", "+00:00"))
            items.append((variable, p["forecast:reference_datetime"], valid, asset["href"]))
        following = [link for link in page.get("links", []) if link.get("rel") == "next"]
        if not following:
            return items
        body = {**body, **following[0].get("body", {})}


def newest_run(
    items: list[Item], variables: tuple[str, ...] = VARIABLES, model: Model = CH1
) -> tuple[str, dict[tuple[str, dt.datetime], str]]:
    """The newest run with every variable at every hour of its forecast, and its files by (variable, time)."""
    runs: dict[str, dict[tuple[str, dt.datetime], str]] = {}
    for variable, ref, valid, url in items:
        runs.setdefault(ref, {})[(variable, valid)] = url
    for ref in sorted(runs, reverse=True):
        times = {t for _, t in runs[ref]}
        if len(times) > model.steps and all(
            (v, t) in runs[ref] for v in variables for t in times
        ):  # +0 … +steps h
            return ref, runs[ref]
    raise OSError(f"no complete {model.name} run online")


Files = dict[tuple[str, dt.datetime], str]


class Run(NamedTuple):
    model: Model
    ref: str
    files: Files


def runs(newest: Callable[[Model], tuple[str, Files]]) -> list[Run]:
    """Each model's newest complete run (newest(model) finds it), in MODELS' order: the first one's is needed
    (OSError without it), a later one's only adds days, so without one the others are the forecast."""
    found: list[Run] = []
    for model in MODELS:
        try:
            found.append(Run(model, *newest(model)))
        except OSError as e:
            if model == MODELS[0]:
                raise
            print(f"{model.name}: {e}; its days left out", file=sys.stderr)
    return found


def plan(found: list[Run], keep: Callable[[dt.datetime], bool]) -> list[tuple[dt.datetime, Run]]:
    """The times to make (those keep() wants), each from its run: a model's times after the last of the one
    before."""
    out: list[tuple[dt.datetime, Run]] = []
    last: dt.datetime | None = None
    for run in found:
        times = sorted({t for _, t in run.files if keep(t) and (last is None or t > last)})
        out += [(t, run) for t in times]
        every = [t for _, t in run.files]
        last = max(every) if last is None else max(last, max(every))
    return out


def run_names(found: list[Run]) -> dict[str, str]:
    return {r.model.name: r.ref for r in found}


def newest_key(found: list[Run]) -> str:
    """What --newest prints and the deploy compares with the site's index (index_key): each model's run"""
    return " ".join(r.ref for r in found)


def index_key(index: dict[str, object]) -> str:
    """An index's runs, as newest_key says them (an index from before ICON-CH2: its one run)"""
    runs_by_model = index.get("runs")
    return " ".join(runs_by_model.values()) if isinstance(runs_by_model, dict) else str(index["run"])


def use_definitions() -> None:
    """MeteoSwiss's GRIB keys: its COSMO definitions (a full set), set before ecCodes is first loaded, else
    ecCodes' own names are used (CLCL is "ccl")."""
    from eccodes_cosmo_resources import get_definitions_path

    os.environ["ECCODES_DEFINITION_PATH"] = str(get_definitions_path())


def read_grib(path: Path) -> dict[str, Field]:
    """The fields of a GRIB file by short name (the first of each)."""
    import eccodes

    out: dict[str, Field] = {}
    with path.open("rb") as f:
        while (h := eccodes.codes_grib_new_from_file(f)) is not None:
            try:
                name = str(eccodes.codes_get(h, "shortName"))
                if name not in out:
                    out[name] = np.asarray(eccodes.codes_get_values(h), dtype=np.float64)
            finally:
                eccodes.codes_release(h)
    return out


# A folder to share the run's files between the scripts run one after the other (the deploy, `just weather`):
# fog.py and clouds.py both need CLCL and CLCM. Unset: each script downloads its own into a temporary folder.
FILES_ENV = "WALTER_ICON_FILES"


def download(url: str, path: Path) -> Path:
    """The file at url: written to path, or with FILES_ENV set, kept in that folder (named by its url without
    the query, MeteoSwiss's signature, so a newer run's file is a new one) and read from there when a script
    before has downloaded it."""
    shared = os.environ.get(FILES_ENV)
    if not shared:
        path.write_bytes(request(url))
        return path
    folder = Path(shared)
    folder.mkdir(parents=True, exist_ok=True)
    file = url.split("?", 1)[0]
    kept = folder / f"{hashlib.sha256(file.encode()).hexdigest()[:16]}-{file.rsplit('/', 1)[-1]}"
    if not kept.exists():
        part = kept.with_name(kept.name + ".part")
        part.write_bytes(request(url))
        part.replace(kept)
    return kept


def constants(cells_in_run: int, model: Model = CH1) -> dict[str, Field]:
    """The model's grid: cell centres (CLON, CLAT, radians or degrees) and ground height (HSURF), cached;
    downloaded again when the run's cells don't match it."""
    path = CACHE / model.constants
    if path.exists():
        fields = read_grib(path)
        if fields["HSURF"].size == cells_in_run:
            return fields
    CACHE.mkdir(parents=True, exist_ok=True)
    collection = json.loads(request(f"{STAC}/collections/{model.collection}"))
    tmp = path.with_suffix(".part")
    got = download(collection["assets"][model.constants]["href"], tmp)
    if got != tmp:  # kept in the shared folder (FILES_ENV), not written to tmp
        shutil.copyfile(got, tmp)
    tmp.replace(path)
    return read_grib(path)


def degrees(a: Field) -> Field:
    return np.degrees(a) if np.nanmax(np.abs(a)) < 2 * np.pi else a


def newest_of(model: Model, variables: tuple[str, ...] = VARIABLES) -> tuple[str, Files]:
    return newest_run([item for v in variables for item in search(v, model)], variables, model)


def newest() -> str:
    """The runs convert() would use now: ICON-CH1's and ICON-CH2's, e.g.
    "2026-12-06T09:00:00Z 2026-12-06T06:00:00Z"
    """
    return newest_key(runs(newest_of))


def convert(out: Path) -> Index:
    use_definitions()
    found = runs(newest_of)
    hours = plan(found, in_day)
    if not hours:
        raise OSError(f"run {found[0].ref}: no daytime hour left")
    index: Index = {
        "run": found[0].ref,
        "runs": run_names(found),
        "source": SOURCE,
        "step_m": STEP_M,
        "grid": grid(),
        "hours": [],
    }
    grids: dict[
        str, tuple[NDArray[np.intp], NDArray[np.bool_], Field]
    ] = {}  # per model: where, inside, hsurf
    with tempfile.TemporaryDirectory() as tmp:
        for time, run in hours:
            fields = {
                v: read_grib(download(run.files[(v, time)], Path(tmp) / f"{v}.grib2"))[v] for v in VARIABLES
            }
            low, mid, cloud_top = fields["CLCL"], fields["CLCM"], fields["CDCT"]
            if run.model.name not in grids:
                const = constants(low.size, run.model)
                grids[run.model.name] = (
                    *cells(degrees(const["CLON"]), degrees(const["CLAT"])),
                    const["HSURF"],
                )
            where, inside, hsurf = grids[run.model.name]
            cell_top = fog_top(low, mid, cloud_top, hsurf)
            cloudy = overcast(low, mid, cell_top)
            top, grey = regrid(cell_top, cloudy, where, inside)
            top, grey = smooth(top), despeckle(grey)
            clouds = deck(deck_top(cloudy, cloud_top, hsurf), grey, where, inside)
            name = file_name(time)
            deck_name = name.replace(".png", "-deck.png")
            (out / name).write_bytes(png8(encode(top, grey)))
            (out / deck_name).write_bytes(png8(encode(clouds, np.zeros_like(grey))))
            utc = time.astimezone(dt.UTC).isoformat().replace("+00:00", "Z")
            hour: Hour = {
                "time": utc,
                "model": run.model.name,
                "file": name,
                "deck": deck_name,
                "plateau_m": plateau(top),
                "overcast": plateau_overcast(grey),
            }
            index["hours"].append(hour)
            print(
                f"{name} ({run.model.name}): plateau fog top {hour['plateau_m']} m,"
                f" overcast {hour['overcast']}",
                file=sys.stderr,
            )
    (out / "index.json").write_text(json.dumps(index, separators=(",", ":")) + "\n")
    return index


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    if sys.argv[1] == "--newest":
        print(newest())
        return
    target = Path(sys.argv[1])
    target.parent.mkdir(parents=True, exist_ok=True)
    new = Path(tempfile.mkdtemp(prefix=".fog-", dir=target.parent))
    try:
        index = convert(new)
    except Exception:
        shutil.rmtree(new, ignore_errors=True)
        raise
    old = target.with_name(f".{target.name}-old")
    shutil.rmtree(old, ignore_errors=True)
    if target.exists():
        target.replace(old)
    new.replace(target)
    shutil.rmtree(old, ignore_errors=True)
    size = sum(f.stat().st_size for f in target.iterdir())
    print(
        f"runs {index_key(dict(index))}: {len(index['hours'])} hours, {size // 1024} kB in {target}",
        file=sys.stderr,
    )


if __name__ == "__main__":
    main()
