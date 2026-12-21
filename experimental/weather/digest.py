"""Condense the latest MeteoSwiss local forecast into one small weather.json for the static site.

Not used now: the browser reads MeteoSwiss's daily files itself (app/src/data_providers/meteoswiss/source.ts).
Kept for a scheduled GitHub Action later, which would also allow sunshine hours and the freezing level
(hourly files, too big for the browser).

Usage: python3 experimental/weather/digest.py OUT.json [--fallback URL]

MeteoSwiss local forecasts (open data, "Source: MeteoSwiss"): ~5,800 points (weather stations, postcode
centres, mountain points), 9 days ahead. Per point and local day: sunshine hours, precipitation, minimum and
maximum temperature at the point's height, and the lowest freezing level in daytime (08-18). The browser
picks the point nearest to a stage or a drawn hike and shifts the temperatures to its heights.

Runs in GitHub Actions every 3 hours with the standard library only. If MeteoSwiss can't be reached or
its files don't parse, `--fallback` copies the weather.json the site is serving now, so a failed run never
leaves the site without a forecast.
"""

import csv
import datetime as dt
import io
import json
import sys
import urllib.error
import urllib.request
from collections import defaultdict
from collections.abc import Iterable, Iterator
from pathlib import Path
from typing import TypedDict
from zoneinfo import ZoneInfo

COLLECTION = "ch.meteoschweiz.ogd-local-forecasting"
STAC = f"https://data.geo.admin.ch/api/stac/v1/collections/{COLLECTION}/items"
FILES = f"https://data.geo.admin.ch/{COLLECTION}"
USER_AGENT = "Walter/0.1 (hiking map, weather digest)"
SWISS = ZoneInfo("Europe/Zurich")
DAYTIME = range(8, 18)  # local hours for the freezing level: when people are on the trail

# Daily values (local days, 00:00 - 24:00) and hourly ones (UTC timestamps), see the parameter metadata
DAILY = {"rka150p0": "precip_mm", "tre200pn": "tmin", "tre200px": "tmax"}
HOURLY = {"sre000h0": "sun_h", "zprfr0hs": "zero_m"}
FIELDS = ["sun_h", "precip_mm", "tmin", "tmax", "zero_m"]  # order of the values per day in weather.json

Key = tuple[str, str]  # (point type id, point id)


class Point(TypedDict, total=False):
    kind: int
    id: int
    name: str
    height_m: int
    x: int
    y: int
    days: list[list[float | None] | None]


class Forecast(TypedDict):
    run: str
    dates: list[str]
    fields: list[str]
    points: list[Point]


Row = tuple[Key, str, float]  # key, YYYYMMDDHHMM, value


def fetch(url: str) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read().decode("latin-1")  # the metadata has accents; the forecasts are ASCII


def latest_run(now: dt.datetime) -> tuple[dt.datetime, str]:
    """The newest run with every parameter we use, and its STAC item (one item per UTC day)."""
    today = now.astimezone(dt.UTC).date()
    for day in (today, today - dt.timedelta(days=1)):
        item = f"{day:%Y%m%d}-ch"
        try:
            assets = json.loads(fetch(f"{STAC}/{item}"))["assets"]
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
            run = max(complete)
            return dt.datetime.strptime(run, "%Y%m%d%H%M").replace(tzinfo=dt.UTC), item
    raise OSError("no complete MeteoSwiss forecast run in the last two days")


def rows(content: str) -> Iterator[Row]:
    """`point_id;point_type_id;Date;<param>` lines; missing values skipped."""
    lines = iter(content.splitlines())
    next(lines, None)  # header
    for line in lines:
        point_id, kind, stamp, value = line.split(";")
        if value not in ("", "-"):
            yield (kind, point_id), stamp, float(value)


def daily(values: Iterable[Row]) -> Iterator[tuple[Key, dt.date, float]]:
    for key, stamp, value in values:
        yield key, dt.date(int(stamp[:4]), int(stamp[4:6]), int(stamp[6:8])), value


def local_hours(values: Iterable[Row]) -> Iterator[tuple[Key, dt.datetime, float]]:
    local: dict[str, dt.datetime] = {}  # a few hundred distinct timestamps per file
    for key, stamp, value in values:
        if stamp not in local:
            utc = dt.datetime.strptime(stamp, "%Y%m%d%H%M").replace(tzinfo=dt.UTC)
            local[stamp] = utc.astimezone(SWISS)
        yield key, local[stamp], value


def sum_hours(values: Iterable[Row]) -> Iterator[tuple[Key, dt.date, float]]:
    """Sunshine minutes per hour -> hours per local day; only whole days (the last one is cut off)."""
    total: dict[tuple[Key, dt.date], float] = defaultdict(float)
    hours: dict[tuple[Key, dt.date], int] = defaultdict(int)
    for key, when, minutes in local_hours(values):
        total[key, when.date()] += minutes
        hours[key, when.date()] += 1
    for (key, date), minutes in total.items():
        if hours[key, date] >= 23:  # 23 on the day clocks go forward
            yield key, date, round(minutes / 60, 1)


def daytime_min(values: Iterable[Row]) -> Iterator[tuple[Key, dt.date, int]]:
    lowest: dict[tuple[Key, dt.date], float] = {}
    hours: dict[tuple[Key, dt.date], int] = defaultdict(int)
    for key, when, value in local_hours(values):
        if when.hour in DAYTIME:
            k = (key, when.date())
            lowest[k] = min(value, lowest.get(k, value))
            hours[k] += 1
    for (key, date), value in lowest.items():
        if hours[key, date] == len(DAYTIME):
            yield key, date, round(value)


def points(content: str) -> list[Point]:
    return [
        {
            "kind": int(r["point_type_id"]),
            "id": int(r["point_id"]),
            "name": " ".join(filter(None, [r["postal_code"], r["point_name"]])),
            "height_m": round(float(r["point_height_masl"])),
            "x": round(float(r["point_coordinates_lv95_east"])),
            "y": round(float(r["point_coordinates_lv95_north"])),
        }
        for r in csv.DictReader(io.StringIO(content), delimiter=";")
    ]


def digest(run: dt.datetime, meta: str, files: dict[str, str], today: dt.date) -> Forecast:
    """weather.json from the point metadata and the five parameter files (param -> CSV text).

    {"run", "dates": [YYYY-MM-DD], "fields": FIELDS, "points": [{kind, id, name, height_m, x, y,
    "days": [[sun_h, precip_mm, tmin, tmax, zero_m] | null per date]}]}.
    Points without any forecast are left out.
    """
    days: dict[Key, dict[dt.date, dict[str, float]]] = defaultdict(lambda: defaultdict(dict))
    for param, field in DAILY.items():
        for key, date, value in daily(rows(files[param])):
            days[key][date][field] = value
    for param, field in HOURLY.items():
        combine = sum_hours if field == "sun_h" else daytime_min
        for key, date, value in combine(rows(files[param])):
            days[key][date][field] = value
    dates = sorted({d for by_date in days.values() for d in by_date if d >= today})
    out: list[Point] = []
    for p in points(meta):
        by_date = days.get((str(p["kind"]), str(p["id"])))
        if not by_date:
            continue
        p["days"] = [[by_date[d].get(f) for f in FIELDS] if d in by_date else None for d in dates]
        out.append(p)
    return {"run": run.isoformat(), "dates": [d.isoformat() for d in dates], "fields": FIELDS, "points": out}


def build(now: dt.datetime) -> Forecast:
    run, item = latest_run(now)
    base = f"{FILES}/{item}/vnut12.lssw.{run:%Y%m%d%H%M}"
    files = {param: fetch(f"{base}.{param}.csv") for param in [*DAILY, *HOURLY]}
    meta = fetch(f"{FILES}/ogd-local-forecasting_meta_point.csv")
    return digest(run, meta, files, now.astimezone(SWISS).date())


def main(argv: list[str]) -> int:
    out = Path(argv[0])
    fallback = argv[argv.index("--fallback") + 1] if "--fallback" in argv else None
    try:
        weather = build(dt.datetime.now(dt.UTC))
        if not weather["points"]:
            raise ValueError("no forecast values parsed")
    except (OSError, ValueError, KeyError) as e:
        if not fallback:
            raise
        print(f"MeteoSwiss failed ({e}); keeping the forecast from {fallback}", file=sys.stderr)
        try:
            out.write_text(fetch(fallback), encoding="utf-8")
        except OSError as e2:
            print(f"no previous forecast either ({e2}); the site will have no weather", file=sys.stderr)
        return 0
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(weather, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"run {weather['run']}: {len(weather['points'])} points, {len(weather['dates'])} days -> {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
