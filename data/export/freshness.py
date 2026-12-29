"""How fresh the bundle's data is, for the Data dialog: freshness.json in the bundle, {what: YYYY-MM-DD}.

Each date is the day Walter last took the data from its source, the oldest one when it comes in several files:
- `trails`: the hiking routes, trails and lifts, the day they were exported from the build database (which
  doesn't keep when they were loaded into it);
- `places`: OpenStreetMap's huts, places, peaks, ski trails and lifts, the day of the answers kept in
  data/raw/osm/;
- `stops`: the public transport stops, the day of FOT's file kept in data/raw/bav/;
- `webcams`: the last whole crawl's end (data/webcam/raw/crawl.db).
One whose files aren't all here keeps the date the bundle has for it (a bundle from `just fetch-data`), or is
left out. The forecasts aren't in it: each has its run in its own
index.json, and the deploy makes them afresh.

`python3 data/export/freshness.py` writes it, asking no site anything; `just publish-data` runs it first.
"""

import datetime as dt
import json
import sqlite3
import sys
from contextlib import closing
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "data/processed/static"
OSM = ("places", "huts", "peaks", "sports", "xc_centres", "aerialways", "restaurants")
FILES = {
    "trails": [
        STATIC / name
        for name in (
            "routes.json",
            "stages.json",
            "stages.pmtiles",
            "lifts.geojson",
            "trail_lines.pmtiles",
            "trails/index.json",
        )
    ],
    "places": [ROOT / f"data/raw/osm/{name}.json" for name in OSM],
    "stops": [ROOT / "data/raw/bav/haltestellen-oev_2056_de.csv.zip"],
}
CRAWL = ROOT / "data/webcam/raw/crawl.db"
SWISS = ZoneInfo("Europe/Zurich")


def day(timestamp: float) -> str:
    return dt.datetime.fromtimestamp(timestamp, SWISS).date().isoformat()


def crawled(db: Path) -> float | None:
    """When the last whole webcam crawl ended, None without one."""
    if not db.is_file():
        return None
    with closing(sqlite3.connect(f"{db.as_uri()}?mode=ro", uri=True)) as conn:
        return conn.execute("SELECT max(finished) FROM runs WHERE whole = 1").fetchone()[0]


def freshness(files: dict[str, list[Path]], db: Path) -> dict[str, str]:
    found = {
        what: day(min(p.stat().st_mtime for p in paths))
        for what, paths in files.items()
        if all(p.is_file() for p in paths)
    }
    end = crawled(db)
    return found if end is None else {**found, "webcams": day(end)}


def main() -> None:
    file = STATIC / "freshness.json"
    before = json.loads(file.read_text(encoding="utf-8")) if file.is_file() else {}
    found = {**before, **freshness(FILES, CRAWL)}
    file.write_text(json.dumps(found), encoding="utf-8")
    print("Freshness: " + ", ".join(f"{what} {date}" for what, date in found.items()))
    if missing := {*FILES, "webcams"} - found.keys():
        print(f"Freshness: no date for {', '.join(sorted(missing))}", file=sys.stderr)


if __name__ == "__main__":
    main()
