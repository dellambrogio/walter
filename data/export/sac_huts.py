"""The Swiss Alpine Club's huts and bivouacs from OpenStreetMap (Overpass API), for the static bundle.

Usage: called by export_static.py; on its own: .venv/bin/python data/export/sac_huts.py

SAC has no open data of its huts; OpenStreetMap has them with height, beds, website and booking link
(© OpenStreetMap contributors, ODbL). Asked at build time rather than by every visitor: the public Overpass
servers are often busy. Every alpine hut and bivouac in Switzerland is asked; kept are those whose operator
or name says SAC/CAS (the sections are "SAC Sektion Bern", "Section Monte Rosa CAS", ...).

The answer is kept in data/raw/osm/huts.json: when Overpass fails, the last one is used.
Writes sac_huts.geojson: points with {id, name, kind (hut | bivouac), height_m, section, beds, url, booking}.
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
RAW = ROOT / "data/raw/osm/huts.json"
SERVERS = ("https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter")
USER_AGENT = "Walter/0.1 (hiking map data export)"
QUERY = """[out:json][timeout:120];
area["ISO3166-1"="CH"][admin_level=2]->.ch;
nwr["tourism"~"^(alpine_hut|wilderness_hut)$"](area.ch);
out center tags;"""
CLUB = r"SAC|CAS|Schweizer Alpen-?Club|Club Alpin Suisse|Club Alpino Svizzero|Club Alpin Svizzer"
SAC = re.compile(rf"(?<![A-Za-z])({CLUB})(?![A-Za-z])")
GENERIC = re.compile(rf"\s*({CLUB})(\s*[-/,]?\s*({CLUB}))*\s*")  # the club, not a section: not worth showing
SAME_M = 100  # closer than this: the same hut mapped twice, or its winter room mapped apart


def fetch() -> dict[str, Any]:
    body = urllib.parse.urlencode({"data": QUERY}).encode()
    for attempt in range(6):
        server = SERVERS[attempt % len(SERVERS)]
        request = urllib.request.Request(server, data=body, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                return json.load(response)
        except (OSError, ValueError) as e:
            print(f"Overpass ({server}): {e}", file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise OSError("Overpass: no answer")


def number(text: str | None) -> int | None:
    """'2840', '2840 m', '2'840' -> 2840; anything else None"""
    match = re.match(r"\s*(\d[\d']*)", text or "")
    return int(match.group(1).replace("'", "")) if match else None


def hut(element: dict[str, Any]) -> dict[str, Any] | None:
    """An Overpass element as a GeoJSON point, or None if it isn't an SAC hut"""
    tags = element.get("tags") or {}
    name = tags.get("name")
    operator = tags.get("operator") or tags.get("owner") or ""
    if not name or not (SAC.search(operator) or SAC.search(name)):
        return None
    point = element.get("center") or element
    if "lat" not in point or "lon" not in point:
        return None
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(point["lon"], 5), round(point["lat"], 5)]},
        "properties": {
            "id": f"{element['type']}/{element['id']}",
            "name": name,
            "kind": "bivouac" if tags.get("tourism") == "wilderness_hut" else "hut",
            "height_m": number(tags.get("ele")),
            "section": None if not operator or GENERIC.fullmatch(operator) else operator,
            "beds": number(tags.get("capacity") or tags.get("beds")),
            "url": tags.get("website") or tags.get("contact:website"),
            "booking": tags.get("reservation:website"),
        },
    }


def distance_m(a: list[float], b: list[float]) -> float:
    """Roughly, fine for 100 m"""
    dx = (a[0] - b[0]) * 111_320 * math.cos(math.radians(a[1]))
    return math.hypot(dx, (a[1] - b[1]) * 110_570)


def huts(answer: dict[str, Any]) -> dict[str, Any]:
    found = [f for f in map(hut, answer["elements"]) if f]
    # of places mapped twice, the one that says most (not the winter room)
    found.sort(
        key=lambda f: (
            -sum(v is not None for v in f["properties"].values()),
            "winter" in f["properties"]["name"].lower(),
        )
    )
    features: list[dict[str, Any]] = []
    for f in found:
        point = f["geometry"]["coordinates"]
        if all(distance_m(point, kept["geometry"]["coordinates"]) >= SAME_M for kept in features):
            features.append(f)
    features.sort(key=lambda f: f["properties"]["name"])
    return {"type": "FeatureCollection", "features": features}


def write(out: Path) -> None:
    """Write out/sac_huts.geojson, from Overpass or, when it fails, its last answer"""
    try:
        answer = fetch()
        RAW.parent.mkdir(parents=True, exist_ok=True)
        RAW.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
    except OSError:
        if not RAW.is_file():
            raise
        print(f"SAC huts: Overpass failed, using {RAW.relative_to(ROOT)}", file=sys.stderr)
        answer = json.loads(RAW.read_text(encoding="utf-8"))
    collection = huts(answer)
    path = out / "sac_huts.geojson"
    path.write_text(json.dumps(collection, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"SAC huts: {len(collection['features'])} -> {path.relative_to(ROOT)}")


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
