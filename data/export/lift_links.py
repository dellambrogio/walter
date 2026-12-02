"""A link for each lift of lifts.geojson: its website, else its timetable on sbb.ch.

Usage: called by export_static.py (lift_links.add(lifts)); on its own it prints how many lifts got which link:
.venv/bin/python data/export/lift_links.py

- website: from OpenStreetMap's aerialways (Overpass API; the lift's `website`, else the official website on
  Wikidata of the lift or its operator), matched to our swissTLM3D lifts by their two ends.
- timetable: the lifts in the Swiss public timetable (the GTFS in data/ref/otp/): a cable car, gondola or
  funicular that runs between a stop at the lift's bottom and one at its top. The others get none, as sbb.ch
  would find no connection for them. The app adds the hiking day to the link.

The answers of Overpass and Wikidata are kept in data/raw/osm/: when a service fails, the last one is used.
Adds to each lift's properties: website (str | null), sbb_stops ("Name_I8501583~Name_I8531040" | null).
"""

import csv
import io
import json
import math
import sys
import time
import urllib.parse
import urllib.request
import zipfile
from collections import defaultdict
from collections.abc import Callable
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
OSM_RAW = ROOT / "data/raw/osm/aerialways.json"
WIKIDATA_RAW = ROOT / "data/raw/osm/aerialway_websites.json"
# The Swiss timetable (opentransportdata.swiss GTFS, downloaded for OpenTripPlanner): the whole year, else the
# summer weekend trimmed from it
GTFS = (ROOT / "data/ref/otp/gtfs.zip", ROOT / "data/ref/otp/graph/gtfs.zip")
OVERPASS = ("https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter")
WIKIDATA = "https://www.wikidata.org/w/api.php"
USER_AGENT = "Walter/0.1 (hiking map data export)"
QUERY = """[out:json][timeout:150];
area["ISO3166-1"="CH"][admin_level=2]->.ch;
way["aerialway"~"^(cable_car|gondola|mixed_lift|chair_lift)$"](area.ch);
out geom tags;"""
NEAR_M = 120  # a lift's end and a station (or OSM's end) this close are the same place

Point = tuple[float, float]  # lon, lat
Stop = tuple[int, str, Point]  # stop number, name, where


def get(url: str, data: bytes | None = None, timeout: int = 180) -> bytes:
    request = urllib.request.Request(url, data=data, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read()


def cached(path: Path, fetch: Callable[[], bytes]) -> bytes:
    """fetch()'s answer, kept in path; the kept one when fetch fails"""
    try:
        body = fetch()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body)
        return body
    except (OSError, ValueError) as e:
        if not path.is_file():
            raise
        print(f"Lift links: {e}, using {path.relative_to(ROOT)}", file=sys.stderr)
        return path.read_bytes()


def overpass() -> bytes:
    body = urllib.parse.urlencode({"data": QUERY}).encode()
    for attempt in range(6):
        try:
            answer = get(OVERPASS[attempt % len(OVERPASS)], body)
            json.loads(answer)  # a busy server answers with HTML
            return answer
        except (OSError, ValueError) as e:
            print(f"Overpass: {e}", file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise OSError("Overpass: no answer")


def distance_m(a: Point, b: Point) -> float:
    dx = (a[0] - b[0]) * 111_320 * math.cos(math.radians(a[1]))
    return math.hypot(dx, (a[1] - b[1]) * 110_570)


def same_ends(ends: tuple[Point, Point], other: tuple[Point, Point]) -> bool:
    """The same lift: both ends near, in either direction"""
    (a, b), (c, d) = ends, other
    return (distance_m(a, c) < NEAR_M and distance_m(b, d) < NEAR_M) or (
        distance_m(a, d) < NEAR_M and distance_m(b, c) < NEAR_M
    )


# --- websites (OpenStreetMap, Wikidata) ---


def osm_aerialways(answer: dict[str, Any]) -> list[dict[str, Any]]:
    """Each aerialway's two ends and the tags that may lead to a website"""
    ways = []
    for way in answer["elements"]:
        geometry = way.get("geometry") or []
        if len(geometry) < 2:
            continue
        tags = way.get("tags") or {}
        ways.append(
            {
                "ends": (
                    (geometry[0]["lon"], geometry[0]["lat"]),
                    (geometry[-1]["lon"], geometry[-1]["lat"]),
                ),
                "website": tags.get("website") or tags.get("contact:website") or tags.get("url"),
                "wikidata": [q for q in (tags.get("wikidata"), tags.get("operator:wikidata")) if q],
            }
        )
    return ways


def wikidata_websites(ids: list[str]) -> dict[str, str]:
    """The official website (P856) of each Wikidata item that has one"""
    sites: dict[str, str] = {}
    for start in range(0, len(ids), 50):
        params = {"action": "wbgetentities", "ids": "|".join(ids[start : start + 50]), "props": "claims"}
        answer = json.loads(
            get(f"{WIKIDATA}?{urllib.parse.urlencode({**params, 'format': 'json'})}", timeout=60)
        )
        for qid, entity in answer.get("entities", {}).items():
            for claim in entity.get("claims", {}).get("P856", []):
                value = claim.get("mainsnak", {}).get("datavalue", {}).get("value")
                if isinstance(value, str):
                    sites[qid] = value
                    break
    return sites


def website(ways: list[dict[str, Any]], ends: tuple[Point, Point], sites: dict[str, str]) -> str | None:
    for way in ways:
        if same_ends(ends, way["ends"]):
            found = way["website"] or next((sites[q] for q in way["wikidata"] if q in sites), None)
            if found:
                return found
    return None


# --- timetable (GTFS) ---

AERIAL = {"6", "7", "1300", "1400"} | {
    str(t) for t in range(1301, 1308)
}  # GTFS: gondolas, cable cars, funiculars


def timetable_stops(gtfs: Path) -> dict[tuple[int, int], tuple[Stop, Stop]]:
    """Every pair of stops a cable car or funicular of the timetable runs between, in its direction"""
    with zipfile.ZipFile(gtfs) as feed:
        routes = {r["route_id"] for r in table(feed, "routes.txt") if r["route_type"] in AERIAL}
        trips = {r["trip_id"] for r in table(feed, "trips.txt") if r["route_id"] in routes}
        runs: dict[str, list[tuple[int, str]]] = defaultdict(list)
        with feed.open("stop_times.txt") as f:
            lines = io.TextIOWrapper(f, encoding="utf-8-sig")
            header = next(csv.reader([next(lines)]))
            trip_i, stop_i, seq_i = (
                header.index("trip_id"),
                header.index("stop_id"),
                header.index("stop_sequence"),
            )
            for line in lines:
                if line[1 : line.index('"', 1)] not in trips:  # most lines: no need to parse them
                    continue
                row = next(csv.reader([line]))
                runs[row[trip_i]].append((int(row[seq_i]), row[stop_i]))
        used = {stop for run in runs.values() for _, stop in run}
        stops: dict[str, Stop] = {}
        for r in table(feed, "stops.txt"):
            if r["stop_id"] in used and r.get("didok", "").isdigit():
                stops[r["stop_id"]] = (
                    int(r["didok"]),
                    r["stop_name"],
                    (float(r["stop_lon"]), float(r["stop_lat"])),
                )
    pairs: dict[tuple[int, int], tuple[Stop, Stop]] = {}
    for run in runs.values():
        order = [stops[s] for _, s in sorted(run) if s in stops]
        for i, a in enumerate(order):
            for b in order[i + 1 :]:
                if a[0] != b[0]:
                    pairs[(a[0], b[0])] = (a, b)
    return pairs


def table(feed: zipfile.ZipFile, name: str) -> list[dict[str, str]]:
    with feed.open(name) as f:
        return list(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig")))


def sbb_stops(bottom: Stop, top: Stop) -> str:
    """sbb.ch's stops parameter, up the lift: "Ried-Mörel_I8501583~Moosfluh_I8531040" """
    return "~".join(f"{name}_I{number}" for number, name, _ in (bottom, top))


def timetable(pairs: dict[tuple[int, int], tuple[Stop, Stop]], bottom: Point, top: Point) -> str | None:
    """The stops at the lift's bottom and top that the timetable runs it between, up; else None"""
    for a, b in pairs.values():
        if distance_m(bottom, a[2]) < NEAR_M and distance_m(top, b[2]) < NEAR_M:
            return sbb_stops(a, b)
    return None


# --- together ---


def ends_of(feature: dict[str, Any]) -> tuple[Point, Point]:
    """Its bottom and top end"""
    line = feature["geometry"]["coordinates"]
    first, last = line[0], line[-1]
    if len(first) > 2 and len(last) > 2 and first[2] > last[2]:
        first, last = last, first
    return (first[0], first[1]), (last[0], last[1])


def add(lifts: dict[str, Any]) -> dict[str, Any]:
    """lifts with website and sbb_stops added to each one's properties"""
    ways = osm_aerialways(json.loads(cached(OSM_RAW, overpass)))
    qids = sorted({q for w in ways for q in w["wikidata"]})
    sites = json.loads(cached(WIKIDATA_RAW, lambda: json.dumps(wikidata_websites(qids)).encode()))
    gtfs = next((g for g in GTFS if g.is_file()), None)
    if gtfs:
        pairs = timetable_stops(gtfs)
    else:
        print("Lift links: no timetable (GTFS) in data/ref/otp/, so no timetable links", file=sys.stderr)
        pairs = {}
    for feature in lifts["features"]:
        ends = ends_of(feature)
        feature["properties"]["website"] = website(ways, ends, sites)
        feature["properties"]["sbb_stops"] = timetable(pairs, *ends)
    count = len(lifts["features"])
    with_site = sum(1 for f in lifts["features"] if f["properties"]["website"])
    with_timetable = sum(1 for f in lifts["features"] if f["properties"]["sbb_stops"])
    either = sum(1 for f in lifts["features"] if f["properties"]["website"] or f["properties"]["sbb_stops"])
    print(f"Lift links: {with_site} websites, {with_timetable} timetables, {either} of {count} lifts linked")
    return lifts


if __name__ == "__main__":
    bundle = json.loads((ROOT / "data/processed/static/lifts.geojson").read_text(encoding="utf-8"))
    add(bundle)
