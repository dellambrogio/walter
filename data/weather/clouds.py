"""Rain, snowfall, cloud cover and thunderstorms from MeteoSwiss's ICON-CH1 and ICON-CH2 weather
models, for the Clouds layer (the animated weather on the map).

Usage: python3 data/weather/clouds.py OUT_DIR   (`just clouds`: OUT_DIR = data/processed/static/clouds)
       python3 data/weather/clouds.py --newest  (prints the newest complete runs, downloads nothing)

ICON-CH1-EPS (open data, CC BY, "Source: MeteoSwiss"), its control member, then ICON-CH2-EPS's for the
days after, to the 5th (as wind.py). Per model cell:
- TOT_PREC, the total precipitation since the run's start (kg/m² = mm), and SNOW_GSP, its snow (grid
  scale: the models have no convective snow of their own at these resolutions): the rate at an hour is
  what fell over the 2 hours before it (the hour before in HOURS), in mm/h of water; rain is the total
  less the snow;
- CLCT, the total cloud cover (%), at the hour;
- LPI, the lightning potential index (J/kg), at the hour: a thunderstorm where it reaches LPI_STORM;
- CLCL, CLCM and CLCH, the low (up to ~2 km), mid (~2-7 km) and high (above) cloud cover (%), at the hour;
- CEILING, the cloud base (m above the ground) of the lowest layer covering more than half the sky, at the
  hour; NO_CEILING_M or more where there's none.

On wind.py's grid (~2 km, rows even in Web Mercator y), at its HOURS (Swiss time, 8 to 16 every 2nd
hour). Writes per hour one RGB PNG: R the rain, G the snow (both in STEP_MM mm/h steps, 255: that much
or more), B the cloud cover (0-100 %) plus STORM (128) where a thunderstorm is likely; one RGB PNG of the
layers, R low, G mid, B high cover (0-100 %); and one greyscale PNG of the cloud base above the ground, in
BASE_STEP_M steps (BASE_NONE: none). And index.json:
the run, the grid, the days and their hours, each with its heaviest rain and snow and whether it has a
storm. And ground.png, the model's ground height (8-bit, in GROUND_STEP_M steps) per cell, ICON-CH1's:
where the 3D rain and snow stop falling. Read by app/src/data_providers/meteoswiss/clouds.ts.

As fog.py: everything is written to a new folder that replaces OUT_DIR only when all of it worked. ~8
files of ~1-2 MB per hour from ICON-CH1, ~0.5 MB from ICON-CH2 (~180 MB a run).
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
import snow  # noqa: E402
import wind  # noqa: E402

ACCUMULATED = ("TOT_PREC", "SNOW_GSP")  # since the run's start: an hour's rate is a difference
AT_HOUR = ("CLCT", "LPI", "CLCL", "CLCM", "CLCH", "CEILING")
VARIABLES = ACCUMULATED + AT_HOUR
HOURS = wind.HOURS
STEP_MM = 0.1  # the PNG value × STEP_MM = mm/h: up to 25.5 mm/h
STORM = 128  # added to the cloud cover where a thunderstorm is likely
LPI_STORM = 2.0  # J/kg: lightning potential from which a storm is shown (MeteoSwiss's warnings start at ~1-5)
GROUND_STEP_M = 20  # ground.png's value × GROUND_STEP_M = m: up to 5,100 m
BASE_STEP_M = 50  # the base's value × BASE_STEP_M = m above the ground: up to 12,700 m
BASE_NONE = 255  # no cloud base: no layer covers more than half the sky
NO_CEILING_M = 20_000  # the model's CEILING from here on: none (it writes ~20,900 m)
WIDTH, HEIGHT = wind.WIDTH, wind.HEIGHT

Field = NDArray[np.float64]
Item = fog.Item


class Hour(TypedDict):
    hour: int  # Swiss
    time: str  # UTC, ISO
    model: str  # fog.Model's name
    file: str
    max_rain_mm: float  # the heaviest rain on the grid, mm/h
    max_snow_mm: float  # the heaviest snowfall, mm/h of water
    storm: bool  # a thunderstorm somewhere on the grid
    layers: str  # the low, mid and high cover's file
    base: str  # the cloud base's file


class Day(TypedDict):
    day: str  # YYYY-MM-DD, Swiss
    hours: list[Hour]


class Index(TypedDict):
    run: str  # ICON-CH1's
    runs: dict[str, str]  # each model's, by its name
    source: str
    step_mm: float
    storm: int
    ground: str  # the ground height's file
    ground_step_m: int
    base_step_m: int
    base_none: int
    grid: fog.Grid
    rows: str  # "mercator", as the snow's
    days: list[Day]


def is_clouds_hour(time: dt.datetime) -> bool:
    local = time.astimezone(fog.SWISS)
    return local.minute == 0 and local.hour in HOURS


def since(time: dt.datetime, ref: dt.datetime) -> dt.datetime:
    """The start of an hour's precipitation: the hour before in HOURS (2 h before), not before the run's
    start"""
    return max(time - dt.timedelta(hours=2), ref)


def newest_run(
    items: list[Item], model: fog.Model = fog.CH1
) -> tuple[str, dict[tuple[str, dt.datetime], str], list[dt.datetime]]:
    """The newest complete run (+0 … +steps h) with every variable at each of its hours and the
    precipitation 2 h before them; its files by (variable, time) and those hours."""
    runs: dict[str, dict[tuple[str, dt.datetime], str]] = {}
    for variable, ref, valid, url in items:
        runs.setdefault(ref, {})[(variable, valid)] = url
    for ref in sorted(runs, reverse=True):
        files = runs[ref]
        start = dt.datetime.fromisoformat(ref.replace("Z", "+00:00"))
        times = {t for v, t in files if v == VARIABLES[0]}
        hours = sorted(t for t in times if is_clouds_hour(t))
        needed = [(v, t) for v in AT_HOUR for t in hours] + [
            (v, at) for v in ACCUMULATED for t in hours for at in (t, since(t, start))
        ]
        if len(times) > model.steps and hours and all(k in files for k in needed):
            return ref, files, hours
    raise OSError(f"no complete {model.name} run with the precipitation online")


def rates(
    total: Field, total_before: Field, snowfall: Field, snow_before: Field, hours: float
) -> tuple[Field, Field]:
    """Rain and snow (mm/h of water) over `hours` from the accumulated total and snow at its end and start"""
    if hours <= 0:
        zero = np.zeros_like(total)
        return zero, zero
    all_ = np.maximum(total - total_before, 0) / hours
    snow_ = np.clip((snowfall - snow_before) / hours, 0, all_)
    return all_ - snow_, snow_


def encode(rain: Field, snow_: Field, cloud: Field, lpi: Field) -> NDArray[np.uint8]:
    """An hour on the grid as RGB bytes (height × width × 3): rain, snow, cloud cover + STORM"""
    r = np.clip(np.round(rain / STEP_MM), 0, 255)
    g = np.clip(np.round(snow_ / STEP_MM), 0, 255)
    b = np.clip(np.round(cloud), 0, 100) + np.where(lpi >= LPI_STORM, STORM, 0)
    return np.stack([r, g, b], axis=-1).astype(np.uint8)


def encode_layers(low: Field, mid: Field, high: Field) -> NDArray[np.uint8]:
    """The low, mid and high cloud cover (%) as RGB bytes (height × width × 3)"""
    return np.stack([np.clip(np.round(f), 0, 100) for f in (low, mid, high)], axis=-1).astype(np.uint8)


def has_base(ceiling: Field) -> Field:
    """1 where the model has a cloud base, else 0 (to be averaged: the share of cells with one)"""
    return (np.isfinite(ceiling) & (ceiling < NO_CEILING_M)).astype(np.float64)


def encode_base(share: Field, base_sum: Field) -> NDArray[np.uint8]:
    """The cloud base as bytes from the share of cells with one (0-1) and the mean of their bases times that
    share: the base where more than half the cells have one, in BASE_STEP_M steps (at most BASE_NONE - 1);
    else BASE_NONE"""
    with np.errstate(invalid="ignore", divide="ignore"):
        base = np.where(share > 0, base_sum / share, 0.0)
    steps = np.clip(np.round(np.maximum(base, 0) / BASE_STEP_M), 0, BASE_NONE - 1)
    return np.where(share > 0.5, steps, BASE_NONE).astype(np.uint8)


def ground(hsurf: Field) -> NDArray[np.uint8]:
    return np.clip(np.round(hsurf / GROUND_STEP_M), 0, 255).astype(np.uint8)


def add_hour(
    index: Index, time: dt.datetime, name: str, pixels: NDArray[np.uint8], model: str, layers: str, base: str
) -> None:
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
            "max_rain_mm": round(float(pixels[..., 0].max()) * STEP_MM, 1),
            "max_snow_mm": round(float(pixels[..., 1].max()) * STEP_MM, 1),
            "storm": bool((pixels[..., 2] >= STORM).any()),
            "layers": layers,
            "base": base,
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
    hours = fog.plan(found, is_clouds_hour)  # newest_run made sure each run has what these need
    index: Index = {
        "run": found[0].ref,
        "runs": fog.run_names(found),
        "source": f"{fog.SOURCE}, {', '.join(VARIABLES)}",
        "step_mm": STEP_MM,
        "storm": STORM,
        "ground": "ground.png",
        "ground_step_m": GROUND_STEP_M,
        "base_step_m": BASE_STEP_M,
        "base_none": BASE_NONE,
        "grid": wind.grid(),
        "rows": "mercator",
        "days": [],
    }
    grids: dict[str, tuple[NDArray[np.intp], NDArray[np.bool_]]] = {}  # per model: where, inside
    with tempfile.TemporaryDirectory() as tmp:
        # (model, variable, time): a field. Not by the run: both models can have the same (00Z)
        cache: dict[tuple[str, str, dt.datetime], Field] = {}

        def field(run: fog.Run, variable: str, time: dt.datetime) -> Field:
            key = (run.model.name, variable, time)
            if key not in cache:
                path = fog.download(run.files[(variable, time)], Path(tmp) / f"{variable}.grib2")
                cache[key] = wind.first(fog.read_grib(path))
            return cache[key]

        for time, run in hours:
            start = dt.datetime.fromisoformat(run.ref.replace("Z", "+00:00"))
            before = since(time, start)
            total, snowfall, cloud, lpi, low, mid, high, ceiling = (field(run, v, time) for v in VARIABLES)
            total_before, snow_before = (field(run, v, before) for v in ACCUMULATED)
            rain, snow_ = rates(
                total, total_before, snowfall, snow_before, (time - before).total_seconds() / 3600
            )
            for key in [k for k in cache if k[2] < before]:  # only the hours still ahead are needed again
                del cache[key]
            if run.model.name not in grids:
                const = fog.constants(total.size, run.model)
                grids[run.model.name] = snow.cells(fog.degrees(const["CLON"]), fog.degrees(const["CLAT"]))
                if run.model == fog.MODELS[0]:
                    where, inside = grids[run.model.name]
                    height = wind.halve(snow.regrid(const["HSURF"], where, inside))
                    (out / index["ground"]).write_bytes(fog.png8(ground(height)))
            where, inside = grids[run.model.name]
            rain, snow_, cloud = (wind.halve(snow.regrid(f, where, inside)) for f in (rain, snow_, cloud))
            lpi = wind.halve(snow.regrid(lpi, where, inside), "max")
            low, mid, high = (wind.halve(snow.regrid(f, where, inside)) for f in (low, mid, high))
            # the base: the share of model cells with one, and their bases' mean times that share
            present = has_base(ceiling)
            share = wind.halve(snow.regrid(present, where, inside))
            base_sum = wind.halve(snow.regrid(np.where(present > 0, ceiling, 0.0), where, inside))
            pixels = encode(rain, snow_, cloud, lpi)
            name = fog.file_name(time)
            layers, base = name.replace(".png", "-layers.png"), name.replace(".png", "-base.png")
            (out / name).write_bytes(wind.png_rgb(pixels))
            (out / layers).write_bytes(wind.png_rgb(encode_layers(low, mid, high)))
            (out / base).write_bytes(fog.png8(encode_base(share, base_sum)))
            add_hour(index, time, name, pixels, run.model.name, layers, base)
            h = index["days"][-1]["hours"][-1]
            print(
                f"{name} ({run.model.name}): rain up to {h['max_rain_mm']} mm/h, "
                f"snow up to {h['max_snow_mm']} mm/h" + (", storms" if h["storm"] else ""),
                file=sys.stderr,
            )
    if not (out / index["ground"]).exists():
        raise OSError("no ICON-CH1 hour: no ground height")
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
    new = Path(tempfile.mkdtemp(prefix=".clouds-", dir=target.parent))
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
