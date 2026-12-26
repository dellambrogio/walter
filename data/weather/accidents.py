"""This season's avalanche accidents in Switzerland (SLF), for the Avalanches layer.

Usage: python3 data/weather/accidents.py OUT_DIR
       (`just accidents`: OUT_DIR = data/processed/static/accidents)

The SLF's list of the reported avalanches of the current season (from 1 October) that caught someone, a CSV
without the CORS header a browser needs, so the deploy fetches it. CC BY 4.0; the SLF asks for its name and
the date of the download, and says that places may be inaccurate and that the list isn't updated daily.

Writes index.json: GeoJSON points, the newest last, and when the list was fetched (`retrieved`). Read by
app/src/data_providers/slf/accidents.ts. As the forecasts' scripts, it replaces OUT_DIR only when all of it
worked; a file in another form than expected is an error, a season without accidents isn't.
"""

import csv
import datetime as dt
import json
import shutil
import sys
import tempfile
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
import fog  # noqa: E402

URL = "https://www.slf.ch/avalanche/accidents/avalanche_accidents_all_switzerland_current_season.csv"
SUBDIVISIONS = "-=+"  # within a level, from low to high; "=" is written as the level alone


def danger(row: dict[str, str]) -> str:
    """The danger forecast there that day as the SLF writes it ("3+"), the higher of two; '' without"""
    ratings = [
        (level, row[f"forecasted.dangerlevel.rating{n}.subdivision"])
        for n in (1, 2)
        if (level := row[f"forecasted.dangerlevel.rating{n}"])
    ]
    if not ratings:
        return ""
    level, subdivision = max(ratings, key=lambda r: (int(r[0]), SUBDIVISIONS.find(r[1])))
    return level + subdivision.replace("=", "")


def number(text: str) -> int | None:
    return round(float(text)) if text else None


def feature(row: dict[str, str]) -> dict[str, Any] | None:
    """An accident as a GeoJSON point; None without coordinates"""
    lat, lon = (row[f"start.zone.coordinates.{c}"] for c in ("latitude", "longitude"))
    if not lat or not lon:
        return None
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(float(lon), 5), round(float(lat), 5)]},
        "properties": {
            "date": dt.date.fromisoformat(row["date"]).isoformat(),
            "place": row["municipality"],
            "canton": row["canton"],
            "height_m": number(row["start.zone.elevation"]),
            "aspect": row["start.zone.slope.aspect"],
            "danger": danger(row),
            "dead": number(row["number.dead"]),
            "caught": number(row["number.caught"]),
            "buried": number(row["number.fully.buried"]),
            "activity": row["activity"],
        },
    }


def parse(text: str) -> list[dict[str, Any]]:
    """The accidents on the map, by date. The table starts at its header, after a few lines about the file"""
    lines = text.splitlines()
    start = next(
        (i for i, line in enumerate(lines) if line.replace('"', "").startswith("avalanche.id,")), None
    )
    if start is None:
        raise ValueError("no header line: the SLF's file has changed")
    rows = list(csv.DictReader(lines[start:]))
    features = [f for row in rows if (f := feature(row))]
    if len(features) < len(rows):
        print(f"{len(rows) - len(features)} accidents without coordinates left out", file=sys.stderr)
    return sorted(features, key=lambda f: f["properties"]["date"])


def convert(out: Path) -> None:
    features = parse(fog.request(URL).decode("utf-8-sig"))
    data = {
        "type": "FeatureCollection",
        "retrieved": dt.datetime.now(fog.SWISS).date().isoformat(),
        "features": features,
    }
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (out / "index.json").write_text(text + "\n", encoding="utf-8")
    print(f"{len(features)} avalanche accidents this season", file=sys.stderr)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    target = Path(sys.argv[1])
    target.parent.mkdir(parents=True, exist_ok=True)
    new = Path(tempfile.mkdtemp(prefix=".accidents-", dir=target.parent))
    try:
        convert(new)
        new.chmod(0o755)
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
