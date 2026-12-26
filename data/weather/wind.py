"""The wind and the peak gusts from MeteoSwiss's ICON-CH1 and ICON-CH2 weather models, for the Wind layer
(Cross-country skiing).

Usage: python3 data/weather/wind.py OUT_DIR   (`just wind`: OUT_DIR = data/processed/static/wind)
       python3 data/weather/wind.py --newest  (prints the newest complete run, downloads nothing; as fog.py)

ICON-CH1-EPS (open data, CC BY, "Source: MeteoSwiss"), its control member: per model cell (~1 km) the mean
wind at 10 m (U_10M east, V_10M north, m/s) and the peak gust at 10 m over the hour before (VMAX_10M, m/s),
at HOURS (Swiss time: every 2nd hour of a ski day) of each day the newest run reaches (today and tomorrow);
then ICON-CH2-EPS's (~2 km) for the days after, to the 5th. Downloads, the models' grids and runs are shared
with fog.py; the grid is snow.py's (rows even in Web
Mercator y, so the map lays an hour over Switzerland as one image) at half its resolution (~2 km: the wind
is noisy cell to cell, which PNG doesn't compress, and the arrows are far apart anyway).

Writes per hour one RGB PNG: R the mean wind's speed, G the direction it blows from (0 north, clockwise, in
360/256° steps), B the peak gust's speed; speeds in km/h (1 km/h steps, 255: that much or more). And
index.json: the run, the grid, the days and their hours, each hour with the highest gust on the grid. Read
by app/src/data_providers/meteoswiss/wind.ts.

As fog.py: everything is written to a new folder that replaces OUT_DIR only when all of it worked; 3 files
of ~2 MB are downloaded per hour from ICON-CH1, of ~0.6 MB from ICON-CH2 (~95 MB a run).
"""

import datetime as dt
import json
import shutil
import struct
import sys
import tempfile
import zlib
from pathlib import Path
from typing import TypedDict

import numpy as np
from numpy.typing import NDArray

sys.path.insert(0, str(Path(__file__).parent))
import fog  # noqa: E402
import snow  # noqa: E402

VARIABLES = ("U_10M", "V_10M", "VMAX_10M")
HOURS = (8, 10, 12, 14, 16)  # Swiss time: a ski day, every 2nd hour
KMH = 3.6  # m/s to km/h
# snow.py's grid in 2 × 2 blocks: its last row repeated to make the rows even, so the south edge moves one row
WIDTH, HEIGHT = snow.WIDTH // 2, (snow.HEIGHT + 1) // 2
_Y_SOUTH = snow.Y_NORTH - (snow.Y_NORTH - snow.Y_SOUTH) * HEIGHT * 2 / snow.HEIGHT
SOUTH = float(np.degrees(2 * np.arctan(np.exp(_Y_SOUTH)) - np.pi / 2))

Field = NDArray[np.float64]
Item = fog.Item


class Hour(TypedDict):
    hour: int  # Swiss
    time: str  # UTC, ISO
    model: str  # fog.Model's name
    file: str
    max_gust_kmh: int  # the highest gust on the grid


class Day(TypedDict):
    day: str  # YYYY-MM-DD, Swiss
    hours: list[Hour]


class Index(TypedDict):
    run: str  # ICON-CH1's
    runs: dict[str, str]  # each model's, by its name
    source: str
    step_kmh: int
    grid: fog.Grid
    rows: str  # "mercator", as the snow's
    days: list[Day]


def is_wind_hour(time: dt.datetime) -> bool:
    local = time.astimezone(fog.SWISS)
    return local.minute == 0 and local.hour in HOURS


def newest_run(
    items: list[Item], model: fog.Model = fog.CH1
) -> tuple[str, dict[tuple[str, dt.datetime], str], list[dt.datetime]]:
    """The newest complete run (+0 … +steps h of the mean wind) with every variable at each of its wind hours;
    its files by (variable, time) and those hours. (No gust at +0: it's the hour before's.)"""
    runs: dict[str, dict[tuple[str, dt.datetime], str]] = {}
    for variable, ref, valid, url in items:
        runs.setdefault(ref, {})[(variable, valid)] = url
    for ref in sorted(runs, reverse=True):
        files = runs[ref]
        times = {t for v, t in files if v == VARIABLES[0]}
        hours = sorted(t for t in times if is_wind_hour(t))
        if len(times) > model.steps and hours and all((v, t) in files for v in VARIABLES for t in hours):
            return ref, files, hours
    raise OSError(f"no complete {model.name} run with the wind online")


def wind(u: Field, v: Field) -> tuple[Field, Field]:
    """Speed (km/h) and the direction the wind blows from (degrees, 0 north, clockwise) of u (east) and v
    (north)."""
    speed = np.hypot(u, v) * KMH
    direction = np.degrees(np.arctan2(-u, -v)) % 360
    return speed, direction


def halve(field: Field, how: str = "mean") -> Field:
    """A field on snow.py's grid in 2 × 2 blocks: their mean, or their max (the gusts)."""
    rows = np.concatenate([field, field[-1:]]) if field.shape[0] % 2 else field
    blocks = rows[:, : WIDTH * 2].reshape(HEIGHT, 2, WIDTH, 2)
    return blocks.max(axis=(1, 3)) if how == "max" else blocks.mean(axis=(1, 3))


def grid() -> fog.Grid:
    return {**snow.grid(), "south": round(SOUTH, 6), "width": WIDTH, "height": HEIGHT}


def encode(u: Field, v: Field, gust: Field) -> NDArray[np.uint8]:
    """An hour on the grid (u, v, gust in m/s) as RGB bytes (height × width × 3): speed, direction, gust."""
    speed, direction = wind(u, v)
    r = np.clip(np.round(speed), 0, 255)
    g = np.round(direction / 360 * 256) % 256
    b = np.clip(np.round(np.maximum(gust * KMH, speed)), 0, 255)  # a gust is never under the mean wind
    return np.stack([r, g, b], axis=-1).astype(np.uint8)


def png_rgb(pixels: NDArray[np.uint8]) -> bytes:
    """An 8-bit RGB PNG (height × width × 3), each row filtered by the left neighbour's difference (Sub)."""

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    h, w, _ = pixels.shape
    flat = pixels.reshape(h, w * 3).astype(np.int16)
    left = np.concatenate([np.zeros((h, 3), np.int16), flat[:, :-3]], axis=1)
    sub = ((flat - left) % 256).astype(np.uint8)
    raw = b"".join(b"\x01" + sub[r].tobytes() for r in range(h))
    header = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    body = chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    return b"\x89PNG\r\n\x1a\n" + body


def first(fields: dict[str, Field]) -> Field:
    """A file's field (one per file; its short name may not be the variable's)."""
    return next(iter(fields.values()))


def add_hour(index: Index, time: dt.datetime, name: str, max_gust: int, model: str = fog.CH1.name) -> None:
    local = time.astimezone(fog.SWISS)
    day = local.date().isoformat()
    if not index["days"] or index["days"][-1]["day"] != day:
        index["days"].append({"day": day, "hours": []})
    index["days"][-1]["hours"].append(
        {
            "hour": local.hour,
            "time": time.astimezone(dt.UTC).isoformat().replace("+00:00", "Z"),
            "model": model,
            "file": name,
            "max_gust_kmh": max_gust,
        }
    )


def search(model: fog.Model = fog.CH1) -> list[Item]:
    return [item for v in VARIABLES for item in fog.search(v, model)]


def newest_of(model: fog.Model) -> tuple[str, fog.Files]:
    ref, files, _ = newest_run(search(model), model)
    return ref, files


def newest() -> str:
    """The runs convert() would use now (fog.newest_key)"""
    return fog.newest_key(fog.runs(newest_of))


def convert(out: Path) -> Index:
    fog.use_definitions()
    found = fog.runs(newest_of)
    hours = fog.plan(found, is_wind_hour)  # newest_run made sure each run has every variable at these
    index: Index = {
        "run": found[0].ref,
        "runs": fog.run_names(found),
        "source": f"{fog.SOURCE}, U_10M, V_10M, VMAX_10M",
        "step_kmh": 1,
        "grid": grid(),
        "rows": "mercator",
        "days": [],
    }
    grids: dict[str, tuple[NDArray[np.intp], NDArray[np.bool_]]] = {}  # per model: where, inside
    with tempfile.TemporaryDirectory() as tmp:
        for time, run in hours:
            u, v, gust = (
                first(fog.read_grib(fog.download(run.files[(var, time)], Path(tmp) / f"{var}.grib2")))
                for var in VARIABLES
            )
            if run.model.name not in grids:
                const = fog.constants(u.size, run.model)
                grids[run.model.name] = snow.cells(fog.degrees(const["CLON"]), fog.degrees(const["CLAT"]))
            where, inside = grids[run.model.name]
            u, v, gust = (snow.regrid(f, where, inside) for f in (u, v, gust))
            pixels = encode(halve(u), halve(v), halve(gust, "max"))
            name = fog.file_name(time)
            (out / name).write_bytes(png_rgb(pixels))
            add_hour(index, time, name, int(pixels[..., 2].max()), run.model.name)
            print(f"{name} ({run.model.name}): gusts up to {int(pixels[..., 2].max())} km/h", file=sys.stderr)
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
    new = Path(tempfile.mkdtemp(prefix=".wind-", dir=target.parent))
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
    hours = sum(len(d["hours"]) for d in index["days"])
    print(f"runs {fog.index_key(dict(index))}: {hours} hours, {size // 1024} kB in {target}", file=sys.stderr)


if __name__ == "__main__":
    main()
