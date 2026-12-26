"""Export my hikes and my travel times: personal, never published, not used by the app.

Usage: .venv/bin/python experimental/export/export_personal.py   (or `just export-personal`)
Needs the build database, with `just load-hikes` and `just travel-times` run.
Writes to experimental/processed/:
- hikes.geojson   my hikes from the Google Timeline (my_hike, from detect_hikes.py + load_hikes.py)
- travel.json     public transport from my start station per stage (sm_stage_travel, from travel_times.py)
"""

import datetime as dt
import json
import os
import sys
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import psycopg

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "data/export"))
from export_static import rows, write_json  # noqa: E402

DB = os.environ.get("WALTER_DB", "postgresql://walter:walter@localhost:5432/walter")
OUT = ROOT / "experimental/processed"
SWISS = ZoneInfo("Europe/Zurich")


def hours(start: dt.datetime, end: dt.datetime) -> float:
    return round((end - start).total_seconds() / 3600, 2)


def trip(
    depart: dt.datetime | None, arrive: dt.datetime | None, transfers: int | None, legs: object
) -> dict[str, Any] | None:
    if depart is None or arrive is None or transfers is None or legs is None:
        return None
    return {
        "depart": depart.astimezone(SWISS).isoformat(),
        "arrive": arrive.astimezone(SWISS).isoformat(),
        "transfers": transfers,
        "legs": legs,
    }


def export_personal() -> None:
    """My hikes and my travel times, from the build database."""
    with psycopg.connect(DB) as conn, conn.cursor() as cur:
        hikes = [
            {
                "type": "Feature",
                "geometry": json.loads(r["geometry"]),
                "properties": {
                    "id": r["id"],
                    "date": r["date"].isoformat(),
                    "certain": r["kind"] == "hike",
                    "km": r["km"],
                    "hours": r["hours"],
                    "gain_m": r["gain_m"],
                    "top_m": r["top_m"],
                },
            }
            for r in rows(
                cur,
                "SELECT id, date, kind, km, hours, gain_m, top_m,"
                " ST_AsGeoJSON(ST_Transform(geom, 4326), 6) AS geometry FROM my_hike ORDER BY date",
            )
        ]
        write_json(OUT / "hikes.geojson", {"type": "FeatureCollection", "features": hikes})

        travel: dict[str, list[dict[str, Any]]] = {}
        for t in rows(cur, "SELECT * FROM sm_stage_travel ORDER BY stage_id, date"):
            out = trip(t["out_depart"], t["out_arrive"], t["out_transfers"], t["out_legs"])
            back = trip(t["back_depart"], t["back_arrive"], t["back_transfers"], t["back_legs"])
            travel_h = day_h = None
            if out and back:
                travel_h = max(
                    hours(t["out_depart"], t["out_arrive"]), hours(t["back_depart"], t["back_arrive"])
                )
                day_h = hours(t["out_depart"], t["back_arrive"])
            travel.setdefault(t["stage_id"], []).append(
                {
                    "day": t["day"],
                    "date": t["date"].isoformat(),
                    "out": out,
                    "back": back,
                    "travel_h": travel_h,
                    "day_h": day_h,
                }
            )
        write_json(OUT / "travel.json", travel)
    print(f"{len(hikes)} hikes, travel for {len(travel)} stages -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    export_personal()
