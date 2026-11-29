"""Save the planned hikes of the old planned_hike table as a file to import in the app's Settings.

Usage: .venv/bin/python data/db/export_planned.py [OUT.json]
(default: data/processed/personal/planned-hikes.json)

Planned hikes used to be stored by the API; they now live in the browser. This writes them in the app's
export format ({"walter": "planned-hikes", "version": 1, "hikes": [...]}) with the geometry and profile the
app needs, read straight from the build database. Personal data: the default folder is git-ignored.
"""

import json
import math
import os
import sys
from itertools import pairwise
from pathlib import Path

import psycopg

DB = os.environ.get("WALTER_DB", "postgresql://walter:walter@localhost:5432/walter")
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "data/processed/personal/planned-hikes.json")
STEP_M = 25


def profile(lv95: list[list[float]]) -> list[int]:
    """Heights every STEP_M along the line plus the end point (as the app's router computes them)."""
    dist = [0.0]
    for (x1, y1, _), (x2, y2, _) in pairwise(lv95):
        dist.append(dist[-1] + math.hypot(x2 - x1, y2 - y1))
    z = [c[2] for c in lv95]
    out, i = [], 0
    for k in range(math.floor(dist[-1] / STEP_M) + 1):
        d = k * STEP_M
        while i < len(dist) - 2 and dist[i + 1] < d:
            i += 1
        span = dist[i + 1] - dist[i]
        t = (d - dist[i]) / span if span else 0
        out.append(round(z[i] + t * (z[i + 1] - z[i])))
    if dist[-1] % STEP_M:
        out.append(round(z[-1]))
    return out


def main() -> None:
    with psycopg.connect(DB) as conn, conn.cursor() as cur:
        cur.execute(
            "SELECT id, name, waypoints, km, ascent, descent, time_h, updated_at,"
            " ST_AsGeoJSON(geom, 1), ST_AsGeoJSON(ST_Transform(geom, 4326), 6) FROM planned_hike ORDER BY id"
        )
        hikes = []
        for hike_id, name, waypoints, km, ascent, descent, time_h, updated_at, lv95, wgs84 in cur.fetchall():
            geometry = json.loads(wgs84)
            lons = [c[0] for c in geometry["coordinates"]]
            lats = [c[1] for c in geometry["coordinates"]]
            hikes.append(
                {
                    "id": hike_id,
                    "name": name,
                    "waypoints": waypoints,
                    "geometry": geometry,
                    "km": km,
                    "ascent": ascent,
                    "descent": descent,
                    "time_h": time_h,
                    "bbox": [min(lons), min(lats), max(lons), max(lats)],
                    "profile": {"step_m": STEP_M, "elevations": profile(json.loads(lv95)["coordinates"])},
                    "updated_at": updated_at.isoformat(),
                }
            )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"walter": "planned-hikes", "version": 1, "hikes": hikes}), encoding="utf-8")
    print(f"{len(hikes)} planned hike(s) -> {OUT}: import it in the app (⚙ Settings, Planned hikes, Import)")


if __name__ == "__main__":
    main()
