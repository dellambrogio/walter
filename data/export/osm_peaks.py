"""Named peaks with a height from OpenStreetMap (Overpass API), for the static bundle: Look at's labels.

Usage: called by export_static.py; on its own: .venv/bin/python data/export/osm_peaks.py

© OpenStreetMap contributors, ODbL. Asked at build time rather than by every visitor: the public Overpass
servers are often busy. Every `natural=peak` node with a name and a height in Switzerland and a band around it
(BBOX: Mont Blanc, Aosta, the Grisons' and Tyrol's Alps, the Black Forest), so that peaks up to 150 km away
from a Swiss viewpoint are known. The answer is kept in data/raw/osm/peaks.json: when Overpass fails, the
last one is used.

Writes peaks.json: compact rows [lon, lat, height_m, name], lon/lat rounded to 5 decimals (~1 m), the height
to whole metres, the name as mapped (`name`, the local language), sorted by height, highest first. A peak
mapped twice (two named nodes within SAME_M and SAME_HEIGHT_M of each other) is kept once: the higher, then
the lower OSM id.
"""

import json
import math
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data/raw/osm/peaks.json"
SERVERS = ("https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter")
USER_AGENT = "Walter/0.1 (hiking map data export)"
BBOX = (45.2, 5.0, 48.2, 11.6)  # south, west, north, east (Overpass' order)
QUERY = f"""[out:json][timeout:180];
node["natural"="peak"]["name"]["ele"]({",".join(map(str, BBOX))});
out;"""
SAME_M = 50
SAME_HEIGHT_M = 20
LOWEST_M, HIGHEST_M = 100, 4810  # outside: a typo or another unit (Mont Blanc is 4806 m)

Row = list[Any]  # [lon, lat, height_m, name]


def fetch() -> dict[str, Any]:
    body = urllib.parse.urlencode({"data": QUERY}).encode()
    for attempt in range(6):
        server = SERVERS[attempt % len(SERVERS)]
        request = urllib.request.Request(server, data=body, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=240) as response:
                return json.load(response)
        except (OSError, ValueError) as e:
            print(f"Overpass ({server}): {e}", file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise OSError("Overpass: no answer")


def height(text: str | None) -> int | None:
    """'4478', '4478 m', "4'478", '3967.7', '3967,7' -> whole metres; in feet, out of range or else None"""
    match = re.fullmatch(r"\s*(\d[\d']*(?:[.,]\d+)?)\s*(m|M|müM|m ü\. ?M\.?)?\s*", text or "")
    if not match:
        return None
    value = round(float(match.group(1).replace("'", "").replace(",", ".")))
    return value if LOWEST_M <= value <= HIGHEST_M else None


def row(element: dict[str, Any]) -> tuple[int, Row] | None:
    """An Overpass node as (its OSM id, its row), or None when it lacks a usable name or height"""
    tags = element.get("tags") or {}
    name = (tags.get("name") or "").strip()
    ele = height(tags.get("ele"))
    if not name or ele is None or "lat" not in element or "lon" not in element:
        return None
    return element["id"], [round(element["lon"], 5), round(element["lat"], 5), ele, name]


def distance_m(a: Row, b: Row) -> float:
    """Roughly, fine for 50 m"""
    dx = (a[0] - b[0]) * 111_320 * math.cos(math.radians(a[1]))
    return math.hypot(dx, (a[1] - b[1]) * 110_570)


def peaks(answer: dict[str, Any]) -> list[Row]:
    found = [r for r in map(row, answer["elements"]) if r]
    found.sort(key=lambda r: (-r[1][2], r[0]))  # highest first, then the older node
    kept: list[Row] = []
    # a grid of ~1 km cells, so that a peak is compared with its neighbours only
    cells: dict[tuple[int, int], list[Row]] = {}
    for _, peak in found:
        cx, cy = int(peak[0] * 100), int(peak[1] * 100)
        near = (p for dx in (-1, 0, 1) for dy in (-1, 0, 1) for p in cells.get((cx + dx, cy + dy), ()))
        if any(distance_m(peak, p) < SAME_M and p[2] - peak[2] <= SAME_HEIGHT_M for p in near):
            continue
        kept.append(peak)
        cells.setdefault((cx, cy), []).append(peak)
    return kept


def write(out: Path) -> None:
    """Write out/peaks.json, from Overpass or, when it fails, its last answer"""
    try:
        answer = fetch()
        RAW.parent.mkdir(parents=True, exist_ok=True)
        RAW.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
    except OSError:
        if not RAW.is_file():
            raise
        print(f"Peaks: Overpass failed, using {RAW.relative_to(ROOT)}", file=sys.stderr)
        answer = json.loads(RAW.read_text(encoding="utf-8"))
    rows = peaks(answer)
    path = out / "peaks.json"
    path.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Peaks: {len(rows)} -> {path.relative_to(ROOT)} ({path.stat().st_size / 1e3:.0f} kB)")


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
