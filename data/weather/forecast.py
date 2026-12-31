"""MeteoSwiss's local forecast, hour by hour and per day, condensed for the panels, the filters and the map.

Usage: python3 data/weather/forecast.py OUT_DIR   (`just forecast`: OUT_DIR = data/processed/static/forecast)

MeteoSwiss's local forecast (open data, "Source: MeteoSwiss"): ~5,800 points (weather stations, postcode
centres, mountain points), 9 days, a new run every hour, one CSV per parameter with every point in it. The
hourly ones are ~32 MB each and sorted by time, so a browser can't read one place's: this script writes

- daily.json: per point and local day [symbol, precip_mm, tmin, tmax], the form the browser makes itself from
  MeteoSwiss's daily files when this one is missing or old (web/src/data_providers/meteoswiss/source.ts);
  then, only in this one, for the hiking hours (HIKING) [rain in mm, highest chance of rain in %, sunshine in
  minutes];
- hours/N.json, N = point id % SHARDS (the browser reads only its point's): per point a list per FIELDS, with
  a value per hour in HOURS (the hour's start, Swiss time) of each date, one date after the other; null where
  there's none.

A value's time in the files is the end of what it covers: the hour before it, or the 3 hours before it (the
symbol and the chance of rain: an hour takes the 3 hours around it); the freezing level is at that very time.

As fog.py: everything is written to a new folder that replaces OUT_DIR only when all of it worked. ~260 MB to
download.
"""

import csv
import datetime as dt
import io
import json
import shutil
import sys
import tempfile
import urllib.error
from collections import defaultdict
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import NamedTuple, TypedDict
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).parent))
import fog  # noqa: E402

COLLECTION = "ch.meteoschweiz.ogd-local-forecasting"
STAC = f"https://data.geo.admin.ch/api/stac/v1/collections/{COLLECTION}/items"
FILES = f"https://data.geo.admin.ch/{COLLECTION}"
SWISS = ZoneInfo("Europe/Zurich")
HOURS = range(6, 20)  # the hours kept, by their start: 6-7 to 19-20
HIKING = range(8, 18)  # the hiking hours, 8:00 to 18:00: what the filters go by (hours.ts has the same)
SHARDS = 127  # a prime: many postcodes' ids are multiples of 100

DAILY = ("jp2000d0", "rka150p0", "tre200pn", "tre200px")  # the values of a day in daily.json, in order


class Hourly(NamedTuple):
    field: str  # its name in hours/N.json
    end: int  # hours from an hour's start to the time of the value it takes
    digits: int  # decimals kept (-1: tens)


HOURLY = {
    "jww003i0": Hourly("symbol", 2, 0),
    "tre200h0": Hourly("temp", 1, 1),  # °C at the point's height
    "rre150h0": Hourly("rain", 1, 1),  # mm, rain and snow
    "rreq90h0": Hourly("rain_max", 1, 1),  # mm, the 90 % quantile
    "rp0003i0": Hourly("chance", 2, 0),  # % of any rain or snow
    "sre000h0": Hourly("sun", 1, 0),  # minutes
    "fu3010h1": Hourly("gust", 1, 0),  # km/h
    "zprfr0hs": Hourly("zero", 0, -1),  # the freezing level, m
}
FIELDS = [h.field for h in HOURLY.values()]

Key = tuple[int, int]  # point type id, point id
Values = dict[Key, list[float | None]]


class Point(TypedDict):
    kind: int
    id: int
    name: str
    height_m: int
    x: int
    y: int
    days: list[list[float | None] | None]


class Daily(TypedDict):
    run: str
    dates: list[str]
    points: list[Point]


class Shard(TypedDict):
    run: str
    dates: list[str]
    hours: list[int]
    fields: list[str]
    points: dict[str, list[list[float | None]]]  # "kind/id" -> per field


def latest_run(now: dt.datetime) -> tuple[dt.datetime, str]:
    """The newest run with every parameter we use, and its STAC item (one item per UTC day)."""
    today = now.astimezone(dt.UTC).date()
    for day in (today, today - dt.timedelta(days=1)):
        item = f"{day:%Y%m%d}-ch"
        try:
            assets = json.loads(fog.request(f"{STAC}/{item}"))["assets"]
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue
            raise
        params: dict[str, set[str]] = defaultdict(set)
        for name in assets:  # vnut12.lssw.202610252300.sre000h0.csv
            parts = name.split(".")
            if len(parts) == 5:
                params[parts[2]].add(parts[3])
        complete = [run for run, have in params.items() if {*DAILY, *HOURLY} <= have]
        if complete:
            return dt.datetime.strptime(max(complete), "%Y%m%d%H%M").replace(tzinfo=dt.UTC), item
    raise OSError("no complete MeteoSwiss forecast run in the last two days")


def rows(content: str) -> Iterator[tuple[Key, str, float]]:
    """`point_id;point_type_id;Date;<param>` lines; missing values skipped."""
    lines = iter(content.splitlines())
    next(lines, None)  # header
    for line in lines:
        point_id, kind, stamp, value = line.split(";")
        if value not in ("", "-"):
            yield (int(kind), int(point_id)), stamp, float(value)


def slot(stamp: str, end: int, dates: list[dt.date]) -> int | None:
    """Where the value of this time (UTC) goes among HOURS of the dates; None: not kept."""
    at = dt.datetime.strptime(stamp, "%Y%m%d%H%M").replace(tzinfo=dt.UTC) - dt.timedelta(hours=end)
    local = at.astimezone(SWISS)
    if local.hour not in HOURS or local.date() not in dates:
        return None
    return dates.index(local.date()) * len(HOURS) + HOURS.index(local.hour)


def hourly(content: str, param: Hourly, dates: list[dt.date]) -> Values:
    slots: dict[str, int | None] = {}  # a few hundred distinct times per file
    out: Values = {}
    for key, stamp, value in rows(content):
        if stamp not in slots:
            slots[stamp] = slot(stamp, param.end, dates)
        i = slots[stamp]
        if i is None:
            continue
        if key not in out:
            out[key] = [None] * (len(dates) * len(HOURS))
        out[key][i] = round(value, 1) if param.digits > 0 else int(round(value, param.digits))
    return out


def daily(run: dt.datetime, meta: str, files: dict[str, str], today: dt.date) -> Daily:
    """daily.json from the point list and the DAILY files, from today on, less the points without values."""
    days: dict[Key, dict[str, list[float | None]]] = defaultdict(dict)
    for i, param in enumerate(DAILY):
        for key, stamp, value in rows(files[param]):
            date = f"{stamp[:4]}-{stamp[4:6]}-{stamp[6:8]}"
            if date >= today.isoformat():
                if date not in days[key]:
                    days[key][date] = [None] * len(DAILY)
                days[key][date][i] = value
    dates = sorted({date for by_date in days.values() for date in by_date})
    points: list[Point] = []
    for r in csv.DictReader(io.StringIO(meta), delimiter=";"):
        key = (int(r["point_type_id"]), int(r["point_id"]))
        if key not in days:
            continue
        points.append(
            {
                "kind": key[0],
                "id": key[1],
                "name": " ".join(filter(None, [r["postal_code"], r["point_name"]])),
                "height_m": round(float(r["point_height_masl"])),
                "x": round(float(r["point_coordinates_lv95_east"])),
                "y": round(float(r["point_coordinates_lv95_north"])),
                "days": [days[key].get(date) for date in dates],
            }
        )
    return {"run": utc(run), "dates": dates, "points": points}


def add_hiking(days: Daily, values: dict[str, Values]) -> None:
    """Adds each day's rain, chance of rain and sunshine in the hiking hours; not where an hour is missing."""
    params = {h.field: p for p, h in HOURLY.items()}
    first, last = HOURS.index(HIKING[0]), HOURS.index(HIKING[-1])
    for point in days["points"]:
        by_field = [values[params[f]].get((point["kind"], point["id"])) for f in ("rain", "chance", "sun")]
        for i, day in enumerate(point["days"]):
            start = i * len(HOURS)
            kept = [
                [v for v in (x or [])[start + first : start + last + 1] if v is not None] for x in by_field
            ]
            if day is None or any(len(k) < len(HIKING) for k in kept):
                continue
            rain, chance, sun = kept
            # a new list: MeteoSwiss's point list has some points twice, and they share their days
            point["days"][i] = [*day, round(sum(rain), 1), max(chance), sum(sun)]


def shards(run: dt.datetime, dates: list[str], values: dict[str, Values]) -> list[Shard]:
    """hours/N.json, N from 0, from each HOURLY parameter's values; a point without a field has nulls."""
    out: list[Shard] = [
        {"run": utc(run), "dates": dates, "hours": list(HOURS), "fields": FIELDS, "points": {}}
        for _ in range(SHARDS)
    ]
    none: list[float | None] = [None] * (len(dates) * len(HOURS))
    for kind, id_ in sorted({key for by_point in values.values() for key in by_point}):
        out[id_ % SHARDS]["points"][f"{kind}/{id_}"] = [values[p].get((kind, id_), none) for p in HOURLY]
    return out


def utc(time: dt.datetime) -> str:
    return f"{time.astimezone(dt.UTC):%Y-%m-%dT%H:%M:%SZ}"


def write(path: Path, data: Daily | Shard) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def convert(out: Path) -> None:
    now = dt.datetime.now(dt.UTC)
    run, item = latest_run(now)

    def fetch(name: str) -> str:
        return fog.request(f"{FILES}/{name}").decode("latin-1")  # the point names have accents

    def param(name: str) -> str:
        return fetch(f"{item}/vnut12.lssw.{run:%Y%m%d%H%M}.{name}.csv")

    today = now.astimezone(SWISS).date()
    days = daily(run, fetch("ogd-local-forecasting_meta_point.csv"), {p: param(p) for p in DAILY}, today)
    if not days["points"]:
        raise ValueError("no forecast values parsed")
    dates = [dt.date.fromisoformat(d) for d in days["dates"]]
    with ThreadPoolExecutor(4) as pool:  # the downloads side by side
        parsed = pool.map(lambda p: hourly(param(p), HOURLY[p], dates), HOURLY)
        values = dict(zip(HOURLY, parsed, strict=True))
    empty = [p for p, by_point in values.items() if not by_point]
    if empty:
        raise ValueError(f"no values parsed: {', '.join(empty)}")
    add_hiking(days, values)
    write(out / "daily.json", days)
    (out / "hours").mkdir()
    for n, shard in enumerate(shards(run, days["dates"], values)):
        write(out / "hours" / f"{n}.json", shard)
    print(f"run {utc(run)}: {len(days['points'])} points, {len(dates)} days", file=sys.stderr)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    target = Path(sys.argv[1])
    target.parent.mkdir(parents=True, exist_ok=True)
    new = Path(tempfile.mkdtemp(prefix=".forecast-", dir=target.parent))
    try:
        convert(new)
    except Exception:
        shutil.rmtree(new, ignore_errors=True)
        raise
    old = target.with_name(f".{target.name}-old")
    shutil.rmtree(old, ignore_errors=True)
    if target.exists():
        target.replace(old)
    new.replace(target)
    shutil.rmtree(old, ignore_errors=True)


if __name__ == "__main__":
    main()
