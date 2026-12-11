"""Cross-country ski trails and sledge runs as whole trails, for the static bundle's list, filters and panel.

Usage: called by export_static.py with osm_sports.py's Overpass answer; on its own, from its last answer:
.venv/bin/python data/export/winter_trails.py [out folder]   (default: data/processed/static)

© OpenStreetMap contributors, ODbL. OSM draws a trail as many short ways (pieces): a piste route
(route=piste) groups some of them into a named trail; the rest are joined here into trails of touching pieces.
- A route with at least MIN_M of line is a trail (id r<relation id>).
- The pieces in no route: pieces of one sport that touch (an end within TOUCH_M of the other's line) form a
  trail (id w<smallest way id>) when they add up to MIN_M; shorter groups stay plain lines on the map, as do
  unnamed groups under SPUR_M that touch a route (its connectors and variants).
- Name: the route's; else the pieces' trail name (piste:name, or name on a piece that isn't a road: a road's
  name is the road's) when one covers most of the length; else "Ski trails near <stop>" / "Sledge run near
  <stop>", after the nearest public transport station.
- Shape: a line when the pieces chain into one path or loop (gaps up to GAP_M between loose ends bridged),
  else a network (km and the height range only).
- From OSM, by most length: style (classic, skating, both, backcountry), difficulty (easy, medium, difficult),
  one-way; lit when any piece is (piste:lit=yes); website and operator from the route.
- Heights from swissALTI3D (swissalti.py), every SAMPLE_M along the pieces, smoothed over SMOOTH samples:
  every trail's lowest and highest point; a line's ascent, descent, steepest slope (over SLOPE_M) and average
  slope, and its profile every PROFILE_STEP_M (as the stages').
- A sledge run's line goes downhill (from its higher end).
- Time: ski, km at 10 km/h skating or 8 km/h otherwise, plus 1 h per 600 m of ascent (a network's ascent isn't
  known: km only); sledge run, the walk up (hiking time, DIN 33466, for its descent as ascent) plus the ride
  down at 15 km/h. Lifts aren't known: the walk up always counts.

Writes winter_trails.json (one row per trail: the list, filters and map), winter_trails/<id>.json (a trail
in full: its panel), and gives each way the shortest trail it belongs to, for the map's lines (osm_sports.py).
"""

import csv
import io
import json
import math
import re
import sys
import zipfile
from collections import Counter, defaultdict
from collections.abc import Callable
from dataclasses import dataclass, field
from itertools import pairwise
from pathlib import Path
from typing import Any

import numpy as np
import shapely
from pyproj import Transformer

sys.path.insert(0, str(Path(__file__).parent))
import swissalti  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data/raw/osm/sports.json"
GTFS = ROOT / "data/ref/otp/gtfs.zip"

MIN_M = 300  # a shorter route or group of pieces isn't listed
TOUCH_M = 15  # pieces this close touch
SPUR_M = 2000  # an unnamed group this short touching a route is its connector or variant: not listed
GAP_M = 50  # a gap this small between two loose ends is bridged in a line
BIG_M = 60_000  # a trail this long gets a coarser line in its detail file
KINDS = {"nordic": "ski", "sled": "sledge"}
STYLE = {
    "classic": "classic",
    "skating": "skating",
    "classic+skating": "both",
    "classic;skating": "both",
    "skating;classic": "both",
    "backcountry": "backcountry",
}
DIFFICULTY = {
    "novice": "easy",
    "easy": "easy",
    "intermediate": "medium",
    "medium": "medium",
    "advanced": "difficult",
    "expert": "difficult",
    "freeride": "difficult",
}
SAMPLE_M = 10
SMOOTH = 5  # samples in the moving mean: 50 m
SLOPE_M = 100
PROFILE_STEP_M = 20  # a whole number of samples (SAMPLE_M): the step the profile says is the one it has
SPEED_KMH = {"skating": 10.0}  # else 8
SKI_KMH, SLEDGE_KMH, CLIMB_M_PER_H = 8.0, 15.0, 600
NEAR = {"ski": "Ski trails near {}", "sledge": "Sledge run near {}"}

Tags = dict[str, str]
XY = tuple[float, float]
Route = tuple[str, Tags, list["Piece"]]  # kind, the route's tags, its pieces

_to_lv95 = Transformer.from_crs("EPSG:4326", "EPSG:2056", always_xy=True)


@dataclass
class Piece:
    """One OSM way: its line in LV95 metres and WGS84, its own tags (none if only known as a route member)"""

    id: int
    xy: list[XY]
    lonlat: list[XY]
    tags: Tags = field(default_factory=dict)

    @property
    def m(self) -> float:
        return sum(math.dist(a, b) for a, b in pairwise(self.xy))


@dataclass
class Trail:
    id: str
    kind: str  # ski | sledge
    pieces: list[Piece]
    tags: Tags  # the route's, {} for joined pieces
    name: str | None = None
    path: list[XY] | None = None  # WGS84, in order, when the pieces chain into one line
    loop: bool = False

    @property
    def m(self) -> float:
        return sum(p.m for p in self.pieces)


# --- pieces ---


def piece(element: dict[str, Any], tags: Tags) -> Piece | None:
    """A way's line, rounded to ~1 m; None with fewer than two points"""
    lonlat = [(round(p["lon"], 5), round(p["lat"], 5)) for p in element.get("geometry") or [] if p]
    lonlat = [p for i, p in enumerate(lonlat) if i == 0 or p != lonlat[i - 1]]
    if len(lonlat) < 2:
        return None
    xs, ys = _to_lv95.transform([p[0] for p in lonlat], [p[1] for p in lonlat])
    return Piece(element.get("id") or element.get("ref") or 0, list(zip(xs, ys, strict=True)), lonlat, tags)


_CLOSED_NAME = re.compile(r"stillgelegt|geschlossen|aufgehoben|ehemalig|alter verlauf", re.IGNORECASE)
_CLOSED_NOTE = re.compile(r"closed|geschlossen|ferm[ée]|chiuso", re.IGNORECASE)


def closed(tags: dict[str, str]) -> bool:
    """A trail that's no more: tagged abandoned or disused, noted closed, or its name says so
    (e.g. "(stillgelegt) Rodelbahn Rellerli", "Marathonloipe (Alter Verlauf bis 2021)")"""
    gone = any(
        tags.get(k) == "yes" or tags.get(f"{k}:piste") or tags.get(f"piste:{k}") == "yes"
        for k in ("abandoned", "disused", "razed")
    )
    note = any(_CLOSED_NOTE.search(tags.get(k, "")) for k in ("access:note", "note", "piste:note"))
    named = any(_CLOSED_NAME.search(tags.get(k, "")) for k in ("name", "piste:name"))
    return gone or note or named


def collect(answer: dict[str, Any]) -> tuple[dict[str, dict[int, Piece]], list[Route]]:
    """{kind: {way id: piece}} for the tagged ways, and the routes as (kind, tags, their pieces)"""
    ways: dict[str, dict[int, Piece]] = {k: {} for k in KINDS.values()}
    routes: list[Route] = []
    for e in answer["elements"]:
        tags = e.get("tags") or {}
        kind = KINDS.get(tags.get("piste:type", ""))
        if not kind or closed(tags):
            continue
        if e["type"] == "way" and (one := piece(e, tags)):
            ways[kind][one.id] = one
        elif e["type"] == "relation" and tags.get("route") == "piste":
            by_ref: dict[int, Piece] = {}
            for m in e.get("members") or []:
                if m.get("type") == "way" and m["ref"] not in by_ref and (member := piece(m, {})):
                    by_ref[m["ref"]] = member
            routes.append((kind, tags | {"_id": str(e["id"])}, list(by_ref.values())))
    # a member that's also a tagged way of the same sport has its own tags; one closed is left out
    gone = {
        e["id"]
        for e in answer["elements"]
        if e["type"] == "way" and KINDS.get((e.get("tags") or {}).get("piste:type", "")) and closed(e["tags"])
    }
    for kind, _, members in routes:
        members[:] = [m for m in members if m.id not in gone]
        for member in members:
            if member.id in ways[kind]:
                member.tags = ways[kind][member.id].tags
    return ways, routes


# --- touching ---


class Grid:
    """Points in TOUCH_M cells, to find the pieces near a point"""

    def __init__(self) -> None:
        self.cells: dict[tuple[int, int], list[tuple[XY, int]]] = defaultdict(list)

    def add(self, xy: XY, key: int) -> None:
        self.cells[(int(xy[0] // TOUCH_M), int(xy[1] // TOUCH_M))].append((xy, key))

    def near(self, xy: XY) -> set[int]:
        cx, cy = int(xy[0] // TOUCH_M), int(xy[1] // TOUCH_M)
        return {
            key
            for dx in (-1, 0, 1)
            for dy in (-1, 0, 1)
            for p, key in self.cells.get((cx + dx, cy + dy), ())
            if math.dist(p, xy) <= TOUCH_M
        }


def densify(xy: list[XY], step: float = TOUCH_M) -> list[XY]:
    """The line's points, with more on long segments so a piece ending mid-segment is found"""
    out = [xy[0]]
    for a, b in pairwise(xy):
        n = max(1, math.ceil(math.dist(a, b) / step))
        out += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(1, n + 1)]
    return out


def groups(pieces: list[Piece]) -> list[list[Piece]]:
    """The pieces in groups that touch: an end of one within TOUCH_M of the other's line"""
    grid = Grid()
    for i, p in enumerate(pieces):
        for xy in densify(p.xy):
            grid.add(xy, i)
    parent = list(range(len(pieces)))

    def root(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i, p in enumerate(pieces):
        for end in (p.xy[0], p.xy[-1]):
            for j in grid.near(end):
                parent[root(i)] = root(j)
    out: dict[int, list[Piece]] = defaultdict(list)
    for i, p in enumerate(pieces):
        out[root(i)].append(p)
    return list(out.values())


# --- shape ---


def chain(pieces: list[Piece]) -> tuple[list[XY], bool] | None:
    """The pieces as one line (WGS84, in order) and whether it's a loop; None if they branch or don't join.

    Pieces meet where they share an end point (OSM's ways are split at a shared node); a loose end (one no
    other piece meets) within GAP_M of another loose end is a gap in the mapping, bridged."""
    if not pieces:
        return None
    xy = {p.lonlat[i]: p.xy[i] for p in pieces for i in (0, -1)}
    edges = [(p.lonlat[0], p.lonlat[-1]) for p in pieces]
    degree = Counter(n for e in edges for n in e)
    loose = [n for n, d in degree.items() if d == 1]
    alias: dict[XY, XY] = {}
    for i, a in enumerate(loose):
        b = next((b for b in loose[:i] if b not in alias and math.dist(xy[a], xy[b]) <= GAP_M), None)
        if b is not None:
            alias[a] = b
    edges = [(alias.get(a, a), alias.get(b, b)) for a, b in edges]
    degree = Counter(n for e in edges for n in e)
    nodes = set(degree)
    if any(d > 2 for d in degree.values()) or (len(edges) > 1 and any(a == b for a, b in edges)):
        return None
    loop = all(d == 2 for d in degree.values())
    if len(edges) != len(nodes) - (0 if loop else 1):
        return None  # more than one part
    at = next(iter(nodes)) if loop else next(n for n, d in degree.items() if d == 1)
    unused = set(range(len(pieces)))
    line: list[XY] = []
    while unused:
        k = next((k for k in unused if at in edges[k]), None)
        if k is None:
            return None
        unused.remove(k)
        forward = edges[k][0] == at
        part = pieces[k].lonlat if forward else pieces[k].lonlat[::-1]
        line += part if not line or part[0] != line[-1] else part[1:]
        at = edges[k][1] if forward else edges[k][0]
    return line, loop


# --- facts ---


def by_length(trail: Trail, key: str, table: dict[str, str]) -> str | None:
    """The route's value, else the one most of the pieces' length has"""
    if (v := table.get(trail.tags.get(key, ""))) is not None:
        return v
    weight: dict[str, float] = defaultdict(float)
    for p in trail.pieces:
        if (v := table.get(p.tags.get(key, ""))) is not None:
            weight[v] += p.m
    return max(weight, key=lambda k: weight[k]) if weight else None


def piste_name(tags: Tags) -> str | None:
    """A piece's trail name: piste:name, or name on a piece that isn't a road (a road's name is the road's)"""
    return tags.get("piste:name") or (tags.get("name") if "highway" not in tags else None) or None


def own_name(trail: Trail) -> str | None:
    if trail.tags:
        return trail.tags.get("piste:name") or trail.tags.get("name") or None
    weight: dict[str, float] = defaultdict(float)
    for p in trail.pieces:
        if n := piste_name(p.tags):
            weight[n] += p.m
    if not weight:
        return None
    name = max(weight, key=lambda k: weight[k])
    m = weight[name]
    return name if m >= trail.m / 2 else None


def oneway(trail: Trail) -> bool:
    if trail.tags.get("piste:oneway") in ("yes", "no"):
        return trail.tags["piste:oneway"] == "yes"
    yes = sum(p.m for p in trail.pieces if p.tags.get("piste:oneway") == "yes")
    return yes > trail.m / 2


def lit(trail: Trail) -> bool:
    return trail.tags.get("piste:lit") == "yes" or any(p.tags.get("piste:lit") == "yes" for p in trail.pieces)


# --- stops ---

Stop = tuple[str, XY]  # name, LV95


def stations(gtfs: Path = GTFS) -> list[Stop]:
    """The timetable's stations in and around Switzerland"""
    with zipfile.ZipFile(gtfs) as feed, feed.open("stops.txt") as f:
        rows = [
            r
            for r in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"))
            if r["location_type"] == "1"
            and 45.7 < float(r["stop_lat"]) < 47.9
            and 5.8 < float(r["stop_lon"]) < 10.6
        ]
    xs, ys = _to_lv95.transform([float(r["stop_lon"]) for r in rows], [float(r["stop_lat"]) for r in rows])
    return [(r["stop_name"], (x, y)) for r, x, y in zip(rows, xs, ys, strict=True)]


class Stops:
    """The nearest station to a point, from 2 km cells"""

    CELL = 2000

    def __init__(self, stops: list[Stop]) -> None:
        self.cells: dict[tuple[int, int], list[Stop]] = defaultdict(list)
        for s in stops:
            self.cells[(int(s[1][0] // self.CELL), int(s[1][1] // self.CELL))].append(s)

    def nearest(self, xy: XY) -> Stop | None:
        cx, cy = int(xy[0] // self.CELL), int(xy[1] // self.CELL)
        for r in range(0, 8):  # up to ~16 km
            found = [
                s
                for dx in range(-r, r + 1)
                for dy in range(-r, r + 1)
                if max(abs(dx), abs(dy)) == r
                for s in self.cells.get((cx + dx, cy + dy), ())
            ]
            if found and r:  # one ring more, a nearer one may sit in it
                ring = found + [
                    s
                    for dx in range(-r - 1, r + 2)
                    for dy in range(-r - 1, r + 2)
                    if max(abs(dx), abs(dy)) == r + 1
                    for s in self.cells.get((cx + dx, cy + dy), ())
                ]
                return min(ring, key=lambda s: math.dist(s[1], xy))
            if found:
                return min(found, key=lambda s: math.dist(s[1], xy))
        return None


def access(trail: Trail, stops: Stops) -> tuple[Stop | None, XY]:
    """The station nearest the trail, and the trail's point nearest it (WGS84): where a day there starts"""
    points = [(xy, ll) for p in trail.pieces for xy, ll in zip(p.xy, p.lonlat, strict=True)]
    centre = (sum(xy[0] for xy, _ in points) / len(points), sum(xy[1] for xy, _ in points) / len(points))
    stop = stops.nearest(min(points, key=lambda q: math.dist(q[0], centre))[0])
    if not stop:
        return None, points[0][1]
    return stop, min(points, key=lambda q: math.dist(q[0], stop[1]))[1]


# --- trails ---


def trails(answer: dict[str, Any]) -> tuple[list[Trail], dict[str, list[Piece]]]:
    """The trails, and per kind the pieces left as plain lines"""
    ways, routes = collect(answer)
    out: list[Trail] = []
    in_route: dict[str, set[int]] = {k: set() for k in KINDS.values()}
    for kind, tags, members in routes:
        in_route[kind] |= {p.id for p in members}
        t = Trail(f"r{tags.pop('_id')}", kind, members, tags)
        if t.m >= MIN_M:
            out.append(t)
    plain: dict[str, list[Piece]] = {}
    for kind, pieces in ways.items():
        near_route = Grid()
        for t in out:
            if t.kind == kind:
                for p in t.pieces:
                    for xy in densify(p.xy):
                        near_route.add(xy, 0)
        rest = [p for p in pieces.values() if p.id not in in_route[kind]]
        plain[kind] = []
        for g in groups(rest):
            t = Trail(f"w{min(p.id for p in g)}", kind, g, {})
            t.name = own_name(t)
            spur = not t.name and t.m < SPUR_M and any(near_route.near(p.xy[e]) for p in g for e in (0, -1))
            if t.m >= MIN_M and not spur:
                out.append(t)
            else:
                plain[kind] += g
    for t in out:
        t.name = t.name or own_name(t)
        if shape := chain(t.pieces):
            t.path, t.loop = shape
    return out, plain


# --- heights and time ---

Height = Callable[[float, float], float]  # LV95 point → m (NaN without data)


def samples(xy: list[XY], step: float = SAMPLE_M) -> list[XY]:
    """Points every `step` along a line, and its end"""
    out = [xy[0]]
    left = step
    for a, b in pairwise(xy):
        d = math.dist(a, b)
        while d >= left:
            f = 1 - (d - left) / d if d else 0
            a = (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)
            out.append(a)
            d -= left
            left = step
        left -= d
    if out[-1] != xy[-1]:
        out.append(xy[-1])
    return out


def smooth(z: np.ndarray, n: int = SMOOTH) -> np.ndarray:
    """A moving mean over n samples (fewer at the ends), with gaps (NaN) filled from their neighbours"""
    ok = ~np.isnan(z)
    if not ok.any():
        return z
    z = np.interp(np.arange(len(z)), np.flatnonzero(ok), z[ok])
    kernel = np.ones(n)
    return np.convolve(z, kernel, "same") / np.convolve(np.ones(len(z)), kernel, "same")


def climb(z: np.ndarray) -> tuple[int, int]:
    """Metres up and down along smoothed heights"""
    d = np.diff(z)
    return round(float(d[d > 0].sum())), round(float(-d[d < 0].sum()))


def steepest(z: np.ndarray, step: float = SAMPLE_M, over: float = SLOPE_M) -> int:
    """The steepest slope over `over` metres, in %"""
    k = max(1, round(over / step))
    if len(z) <= k:
        return round(float(abs(z[-1] - z[0])) / (step * (len(z) - 1) or 1) * 100)
    return round(float(np.abs(z[k:] - z[:-k]).max()) / (k * step) * 100)


def profile(z: np.ndarray, step: float = SAMPLE_M) -> list[int]:
    """The heights every PROFILE_STEP_M, and the end"""
    every = int(PROFILE_STEP_M // step)  # a whole number of samples: PROFILE_STEP_M's comment
    picks = list(range(0, len(z), every))
    if picks[-1] != len(z) - 1:
        picks.append(len(z) - 1)
    return [round(float(z[i])) for i in picks]


def hiking_h(km: float, up: float, down: float) -> float:
    """Walking time, DIN 33466 (as the Swiss hiking signs): 4 km/h, 300 m up and 500 m down an hour"""
    flat, vertical = km / 4, up / 300 + down / 500
    return max(flat, vertical) + min(flat, vertical) / 2


def time_h(kind: str, km: float, style: str | None, up: int | None, down: int | None) -> float:
    if kind == "ski":
        return km / SPEED_KMH.get(style or "", SKI_KMH) + (up or 0) / CLIMB_M_PER_H
    return hiking_h(km, down or 0, up or 0) + km / SLEDGE_KMH


def heights(t: Trail, height: Height) -> dict[str, Any]:
    """Lowest and highest point of every trail; a line's climb, slopes and profile"""
    every = [z for p in t.pieces for z in (height(x, y) for x, y in samples(p.xy))]
    known = [z for z in every if not math.isnan(z)]
    out: dict[str, Any] = {}
    if known:
        out |= {"low_m": round(min(known)), "top_m": round(max(known))}
    if t.path:
        line = list(zip(*_to_lv95.transform([p[0] for p in t.path], [p[1] for p in t.path]), strict=True))
        z = smooth(np.array([height(x, y) for x, y in samples(line)], dtype=float))
        if not np.isnan(z).any():
            up, down = climb(z)
            km = sum(math.dist(a, b) for a, b in pairwise(line)) / 1000
            out |= {
                "ascent": up,
                "descent": down,
                "steepest": steepest(z),
                "slope": round((up + down) / (km * 1000) * 100) if km else 0,
                "profile": {"step_m": PROFILE_STEP_M, "elevations": profile(z)},
            }
    return out


def downhill(t: Trail, height: Height) -> None:
    """A sledge run's line from its top: OSM's ways come in any direction"""
    if t.kind != "sledge" or not t.path or t.loop:
        return
    (x0, x1), (y0, y1) = _to_lv95.transform([t.path[0][0], t.path[-1][0]], [t.path[0][1], t.path[-1][1]])
    start, end = height(x0, y0), height(x1, y1)
    if start < end:
        t.path.reverse()


def simplified(line: list[XY], tolerance: float = 0.00003) -> list[XY]:
    """A line with fewer points (~3 m off at most): smaller files, the same look on the map"""
    return [(round(x, 5), round(y, 5)) for x, y in shapely.LineString(line).simplify(tolerance).coords]


# --- the wind's sample points ---

WIND_STEP_M = 1000  # about one point per km
WIND_MOST = 30  # and at most this many: the wind's grid is ~2 km


def wind_points(t: Trail, step: float = WIND_STEP_M, most: int = WIND_MOST) -> list[list[float]]:
    """Points along a trail (WGS84, ~100 m): each piece's start and about one per `step` along it, at most
    `most` (evenly picked). Where the app reads the trail's wind."""
    points: list[XY] = []
    for p in t.pieces:
        gone = step  # each piece's first point is taken
        for i, (xy, ll) in enumerate(zip(p.xy, p.lonlat, strict=True)):
            if i:
                gone += math.dist(p.xy[i - 1], xy)
            if gone >= step:
                points.append(ll)
                gone = 0.0
    if len(points) > most:
        points = [points[round(i * (len(points) - 1) / (most - 1))] for i in range(most)]
    out: list[list[float]] = []
    for lon, lat in points:
        q = [round(lon, 3), round(lat, 3)]
        if q not in out:
            out.append(q)
    return out


# --- the files ---


def summary(t: Trail, stop: Stop | None, point: XY, height: Height) -> dict[str, Any]:
    """One trail in full: its row in the list, plus what its panel needs"""
    lonlat = [ll for p in t.pieces for ll in p.lonlat]
    lons, lats = [p[0] for p in lonlat], [p[1] for p in lonlat]
    km = round(t.m / 1000, 1)
    style = by_length(t, "piste:grooming", STYLE) if t.kind == "ski" else None
    h = heights(t, height)
    if t.kind == "sledge" and "descent" not in h and "top_m" in h:
        h_up, h_down = 0, h["top_m"] - h["low_m"]  # a network: the drop, ridden once
    else:
        h_up, h_down = h.get("ascent"), h.get("descent")
    row: dict[str, Any] = {
        "id": t.id,
        "kind": t.kind,
        "name": t.name or NEAR[t.kind].format(stop[0] if stop else "?"),
        "named": t.name is not None,
        "shape": ("loop" if t.loop else "line") if t.path else "network",
        "km": km,
        "time_h": round(time_h(t.kind, km, style, h_up, h_down), 2),
        "style": style,
        "difficulty": by_length(t, "piste:difficulty", DIFFICULTY),
        "lit": lit(t),
        "oneway": oneway(t),
        "bbox": [min(lons), min(lats), max(lons), max(lats)],
        "point": list(point),  # where a day there starts: the trail's point nearest the station
        "samples": wind_points(t) if t.kind == "ski" else None,  # where the app reads its wind
        "stop": stop[0] if stop else None,
        "website": t.tags.get("website") or t.tags.get("url"),
        "operator": t.tags.get("operator"),
        **h,
    }
    return {k: v for k, v in row.items() if v is not None}


ROW_KEYS = ("id", "kind", "name", "shape", "km", "time_h", "ascent", "descent", "low_m", "top_m")
ROW_KEYS += ("style", "difficulty", "lit", "oneway", "bbox", "point", "samples")


def row(trail: dict[str, Any]) -> dict[str, Any]:
    """A trail's row in winter_trails.json: what the list, the filters and the map need"""
    return {k: trail[k] for k in ROW_KEYS if k in trail}


def detail(t: Trail, trail: dict[str, Any]) -> dict[str, Any]:
    """winter_trails/<id>.json: the trail and its line (a network: its pieces)"""
    tolerance = 0.00003 if t.m < BIG_M else 0.0001  # ~3 m; a network over 60 km: ~10 m, to stay under 50 kB
    geometry = (
        {"type": "LineString", "coordinates": simplified(t.path, tolerance)}
        if t.path
        else {"type": "MultiLineString", "coordinates": [simplified(p.lonlat, tolerance) for p in t.pieces]}
    )
    return trail | {"geometry": geometry}


def way_trails(found: list[Trail]) -> dict[tuple[str, int], str]:
    """{(kind, way id): the shortest trail it's in}: what a click on the map opens"""
    out: dict[tuple[str, int], tuple[float, str]] = {}
    for t in found:
        for p in t.pieces:
            key = (t.kind, p.id)
            if key not in out or t.m < out[key][0]:
                out[key] = (t.m, t.id)
    return {k: v[1] for k, v in out.items()}


def write(out: Path, answer: dict[str, Any]) -> dict[tuple[str, int], str]:
    """Write out/winter_trails.json and out/winter_trails/<id>.json; the ways' trails, for the map's lines"""
    found, _ = trails(answer)
    stops = Stops(stations())
    swissalti.ensure({swissalti.tile_of(x, y) for t in found for p in t.pieces for x, y in samples(p.xy)})
    alti = swissalti.Heights()
    folder = out / "winter_trails"
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob("*.json"):
        old.unlink()
    rows = []
    for t in found:
        stop, point = access(t, stops)
        downhill(t, alti.at)
        trail = summary(t, stop, point, alti.at)
        rows.append(row(trail))
        text = json.dumps(detail(t, trail), ensure_ascii=False, separators=(",", ":"))
        (folder / f"{t.id}.json").write_text(text, encoding="utf-8")
    rows.sort(key=lambda r: r["name"])
    text = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    (out / "winter_trails.json").write_text(text, encoding="utf-8")
    counts = Counter(r["kind"] for r in rows)
    print(f"Winter trails: {counts['ski']} ski trails, {counts['sledge']} sledge runs -> {folder}")
    return way_trails(found)


def main() -> None:
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data/processed/static"
    write(out, json.loads(RAW.read_text(encoding="utf-8")))


if __name__ == "__main__":
    main()
