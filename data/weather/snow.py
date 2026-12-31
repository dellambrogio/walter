"""Snow depth from MeteoSwiss's ICON-CH1 and ICON-CH2 weather models, for the Snow depth layer's raster map.

Usage: python3 data/weather/snow.py OUT_DIR   (`just snow`: OUT_DIR = data/processed/static/snow)
       python3 data/weather/snow.py --newest  (prints the newest complete run, downloads nothing; as fog.py)

ICON-CH1-EPS (open data, CC BY, "Source: MeteoSwiss"), its control member: the snow depth (H_SNOW, m) per
model cell (~1 km), at HOUR (Swiss time) of each day the newest run reaches (today and tomorrow); then
ICON-CH2-EPS's (~2 km) for the days after, to the 5th. Downloads, the models' grids and runs are shared with
fog.py.

Writes per day one 8-bit greyscale PNG: the snow depth in STEP_CM steps (0: under STEP_CM / 2, 255: that much
or more). Its columns are equally spaced in longitude and its rows in Web Mercator y (not in latitude), so the
map can lay it over Switzerland as one image, without the up to ~1 km shift a latitude grid would have there;
and per model one with the height of its ground in HEIGHT_STEP_M steps, on the same grid: a cell can lie far
above a trail at the foot of its slope, and have far more snow. And index.json (the run, the grid, the days).
Read by web/src/data_providers/meteoswiss/snow.ts.

As fog.py: everything is written to a new folder that replaces OUT_DIR only when all of it worked; ~2 MB
downloaded per day.
"""

import datetime as dt
import json
import shutil
import sys
import tempfile
from pathlib import Path
from typing import TypedDict

import numpy as np
from numpy.typing import NDArray

sys.path.insert(0, str(Path(__file__).parent))
import fog  # noqa: E402

VARIABLE = "H_SNOW"
HOUR = 10  # Swiss time: the hour that stands for a day, as the fog's
STEP_CM = 2  # the PNG value × STEP_CM = snow depth (cm): up to 255 × 2 cm = 5.1 m
HEIGHT_STEP_M = 20  # the heights' PNG value × HEIGHT_STEP_M = metres: up to 5100 m
# Switzerland and a margin of ~10 km (smaller than the fog's grid): ~1 km cells, row 0 north
WEST, EAST, SOUTH, NORTH, WIDTH, HEIGHT = 5.8, 10.7, 45.7, 47.905, 392, 245

Field = NDArray[np.float64]


class Day(TypedDict):
    day: str  # YYYY-MM-DD, Swiss
    time: str  # UTC, ISO
    model: str  # fog.Model's name
    file: str


class Index(TypedDict):
    run: str  # ICON-CH1's
    runs: dict[str, str]  # each model's, by its name
    source: str
    step_cm: int
    grid: fog.Grid
    rows: str  # "mercator": the rows are equally spaced in Web Mercator y
    height_step_m: int
    heights: dict[str, str]  # each model's file, by its name
    days: list[Day]


def mercator(lat: Field | float) -> Field:
    """Web Mercator y of a latitude (degrees), unscaled."""
    return np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))


Y_NORTH, Y_SOUTH = float(mercator(NORTH)), float(mercator(SOUTH))


def grid() -> fog.Grid:
    return {"west": WEST, "south": SOUTH, "east": EAST, "north": NORTH, "width": WIDTH, "height": HEIGHT}


def cells(lon: Field, lat: Field) -> tuple[NDArray[np.intp], NDArray[np.bool_]]:
    """Each model cell's grid cell (flat index, row 0 north, rows even in Mercator y), and whether it's in."""
    col = np.floor((lon - WEST) / (EAST - WEST) * WIDTH).astype(np.intp)
    row = np.floor((Y_NORTH - mercator(lat)) / (Y_NORTH - Y_SOUTH) * HEIGHT).astype(np.intp)
    inside = (col >= 0) & (col < WIDTH) & (row >= 0) & (row < HEIGHT)
    return np.where(inside, row * WIDTH + col, 0), inside


def regrid(depth: Field, where: NDArray[np.intp], inside: NDArray[np.bool_]) -> Field:
    """The model cells' mean per grid cell; grid cells without a model cell take their neighbours'."""
    n = WIDTH * HEIGHT
    ok = inside & np.isfinite(depth)
    count = np.bincount(where[ok], minlength=n).astype(np.float64)
    total = np.bincount(where[ok], weights=depth[ok], minlength=n)
    for _ in range(3):
        empty = count == 0
        if not empty.any():
            break
        count, total = (np.where(empty, fog.neighbours(a, (HEIGHT, WIDTH)), a) for a in (count, total))
    with np.errstate(invalid="ignore", divide="ignore"):
        mean = np.where(count > 0, total / count, 0.0)
    return mean.reshape(HEIGHT, WIDTH)


def encode(depth_m: Field) -> NDArray[np.uint8]:
    """The snow depth (m) in STEP_CM steps, 0 to 255."""
    return np.clip(np.round(depth_m * 100 / STEP_CM), 0, 255).astype(np.uint8)


def encode_heights(ground_m: Field) -> NDArray[np.uint8]:
    """The ground's height (m) in HEIGHT_STEP_M steps, 0 to 255."""
    return np.clip(np.round(ground_m / HEIGHT_STEP_M), 0, 255).astype(np.uint8)


def day_hours(times: set[dt.datetime]) -> list[dt.datetime]:
    """Per Swiss day of the run, the hour nearest HOUR in the daytime (FIRST_HOUR to LAST_HOUR), in order."""
    best: dict[dt.date, dt.datetime] = {}
    for t in sorted(times):
        if not fog.in_day(t):
            continue
        local = t.astimezone(fog.SWISS)
        known = best.get(local.date())
        if known is None or abs(local.hour - HOUR) < abs(known.astimezone(fog.SWISS).hour - HOUR):
            best[local.date()] = t
    return [best[d] for d in sorted(best)]


def days_of(found: list[fog.Run]) -> dict[dt.datetime, fog.Run]:
    """Each day's hour (day_hours) and its run: a day from the first model that reaches it, so a day the finer
    ICON-CH1 has, even in its first or last hours only, isn't taken from ICON-CH2."""
    out: dict[dt.datetime, fog.Run] = {}
    seen: set[dt.date] = set()
    for run in found:
        for t in day_hours({t for _, t in run.files}):
            day = t.astimezone(fog.SWISS).date()
            if day not in seen and (not seen or day > max(seen)):
                seen.add(day)
                out[t] = run
    return out


def newest_of(model: fog.Model) -> tuple[str, fog.Files]:
    return fog.newest_of(model, (VARIABLE,))


def newest() -> str:
    """The runs convert() would use now (fog.newest_key)"""
    return fog.newest_key(fog.runs(newest_of))


def convert(out: Path) -> Index:
    fog.use_definitions()
    found = fog.runs(newest_of)
    run_of = days_of(found)
    hours = sorted(run_of)
    if not hours:
        raise OSError(f"run {found[0].ref}: no daytime hour left")
    index: Index = {
        "run": found[0].ref,
        "runs": fog.run_names(found),
        "source": f"{fog.SOURCE}, {VARIABLE}",
        "step_cm": STEP_CM,
        "grid": grid(),
        "rows": "mercator",
        "height_step_m": HEIGHT_STEP_M,
        "heights": {},
        "days": [],
    }
    grids: dict[str, tuple[NDArray[np.intp], NDArray[np.bool_]]] = {}  # per model: where, inside
    with tempfile.TemporaryDirectory() as tmp:
        for time in hours:
            run = run_of[time]
            depth = fog.read_grib(fog.download(run.files[(VARIABLE, time)], Path(tmp) / "snow.grib2"))[
                VARIABLE
            ]
            if run.model.name not in grids:
                const = fog.constants(depth.size, run.model)
                grids[run.model.name] = cells(fog.degrees(const["CLON"]), fog.degrees(const["CLAT"]))
                ground = f"heights-{run.model.name}.png"
                (out / ground).write_bytes(
                    fog.png8(encode_heights(regrid(const["HSURF"], *grids[run.model.name])))
                )
                index["heights"][run.model.name] = ground
            where, inside = grids[run.model.name]
            name = fog.file_name(time)
            (out / name).write_bytes(fog.png8(encode(regrid(depth, where, inside))))
            day: Day = {
                "day": time.astimezone(fog.SWISS).date().isoformat(),
                "time": time.astimezone(dt.UTC).isoformat().replace("+00:00", "Z"),
                "model": run.model.name,
                "file": name,
            }
            index["days"].append(day)
            print(f"{name}: {day['day']} ({run.model.name})", file=sys.stderr)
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
    new = Path(tempfile.mkdtemp(prefix=".snow-", dir=target.parent))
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
        f"runs {fog.index_key(dict(index))}: {len(index['days'])} days, {size // 1024} kB in {target}",
        file=sys.stderr,
    )


if __name__ == "__main__":
    main()
