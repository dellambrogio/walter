"""Links and what visiting them found → cameras (spec R14, R15).

Two findings are one camera when they show the same image URL or the same viewer camera, or lead to the same
page; failing that, when they're within NEAR metres and their names share a word of 4 letters or more (not
two cameras each with its own image or viewer: those stay apart). A page with several cameras gives one camera
each. The merged camera keeps the best verdict (VERDICTS' order), the place and name of its most precise
source (SOURCE_ORDER), every source. MeteoSwiss's Roundshots are marked. Cameras placed outside Switzerland
(OpenStreetMap's border, relation 51701, from the same extract as the links) are dropped; those without a
place are kept.
"""

import json
import math
import re
import sys
import unicodedata
from collections.abc import Iterable
from pathlib import Path
from typing import TYPE_CHECKING

sys.path.insert(0, str(Path(__file__).parent))
from classify import Finding  # noqa: E402
from fetch import host_of  # noqa: E402
from model import VERDICTS, Camera, Link, SourceRef  # noqa: E402

if TYPE_CHECKING:
    from shapely.geometry.base import BaseGeometry

NEAR = 150.0  # m
SOURCE_ORDER = ("osm", "manual", "networks", "sites", "schweizmobil")  # whose place and name win
WORD = re.compile(r"[a-z0-9]{4,}")
# words every webcam's name may have: no sign of the same camera
COMMON = frozenset(
    "webcam webcams kamera camera cams live livecam panorama wetter wetterkamera view hotel restaurant "
    "berghaus bergbahn bergbahnen gasthaus camping hutte huette cabane rifugio capanna station bahn".split()
)
USABLE = ("image", "image-changing", "viewer", "stale")
METEOSWISS = re.compile(r"meteoschweiz|meteosuisse|meteosvizzera|meteoswiss", re.I)


def page_key(url: str) -> str:
    """A page's URL without what doesn't change the page: scheme, www., the fragment, a trailing slash."""
    url = url.split("#")[0]
    url = re.sub(r"^https?://(www\.)?", "", url, flags=re.I)
    return url.rstrip("/").lower()


def key_of(f: Finding) -> str:
    if f["viewer"]:
        return f"viewer:{f['viewer']['kind']}:{f['viewer']['id'].lower()}"
    if f["image"] and f["image"]["stable_url"]:
        return f"image:{f['image']['url']}"
    if f["image"]:  # its URL changes: the page and the image's URL without its digits
        return f"page:{page_key(f['page'])}|{re.sub(r'[0-9]+', '#', f['image']['url'])}"
    return f"page:{page_key(f['page'])}"


def words(name: str | None) -> set[str]:
    if not name:
        return set()
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    return set(WORD.findall(plain)) - COMMON


def metres(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat = math.radians((a[1] + b[1]) / 2)
    dx = (a[0] - b[0]) * 111_320 * math.cos(lat)
    dy = (a[1] - b[1]) * 110_540
    return math.hypot(dx, dy)


def slug(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:60] or "camera"


class Group:
    def __init__(self, key: str) -> None:
        self.key = key
        self.items: list[tuple[Link, Finding]] = []
        self.by_place = False  # another group joined it by place and name

    def best(self) -> Finding:
        return min((f for _, f in self.items), key=lambda f: VERDICTS.index(f["verdict"]))

    def placed(self) -> Link | None:
        with_place = [lk for lk, _ in self.items if lk["lon"] is not None and lk["lat"] is not None]
        return min(with_place, key=lambda lk: SOURCE_ORDER.index(lk["source"])) if with_place else None

    def name(self) -> str | None:
        named = [lk for lk, _ in self.items if lk["name"]]
        return min(named, key=lambda lk: SOURCE_ORDER.index(lk["source"]))["name"] if named else None

    def has_camera(self) -> bool:
        return any(f["viewer"] or f["image"] for _, f in self.items)


def group(links: Iterable[Link], findings: dict[str, list[Finding]]) -> list[Group]:
    groups: dict[str, Group] = {}
    for link in links:
        for f in findings.get(link["url"], []):
            k = key_of(f)
            groups.setdefault(k, Group(k)).items.append((link, f))
    return list(groups.values())


def merge_by_place(groups: list[Group]) -> list[Group]:
    """Groups within NEAR m sharing a name word, unless both are cameras of their own."""
    placed = []
    for g in groups:
        lk = g.placed()
        if lk is not None and lk["lon"] is not None and lk["lat"] is not None:
            placed.append((g, (lk["lon"], lk["lat"]), words(g.name())))
    parent = {id(g): g for g in groups}

    def root(g: Group) -> Group:
        while parent[id(g)] is not g:
            g = parent[id(g)]
        return g

    placed.sort(key=lambda t: t[1][1])  # by latitude: neighbours are close in the list
    near_deg = NEAR / 110_540
    for i, (a, pa, wa) in enumerate(placed):
        for b, pb, wb in placed[i + 1 :]:
            if pb[1] - pa[1] > near_deg:
                break
            ra, rb = root(a), root(b)
            if ra is rb or not (wa & wb) or metres(pa, pb) > NEAR:
                continue
            if ra.has_camera() and rb.has_camera():
                continue
            parent[id(rb)] = ra
            ra.items += rb.items
            ra.key += " + " + rb.key
            ra.by_place = True
    return [g for g in groups if parent[id(g)] is g]


def camera(g: Group, used: set[str]) -> Camera:
    f = g.best()
    place = g.placed()
    name = g.name()
    sources: list[SourceRef] = []
    for lk, _ in g.items:
        ref: SourceRef = {"source": lk["source"], "ref": lk["ref"]}
        if ref not in sources:
            sources.append(ref)
    host = host_of(f["page"])
    base = slug(f"{host.removeprefix('www.').rsplit('.', 1)[0]} {name or ''}")
    cid, n = base, 2
    while cid in used:
        cid, n = f"{base}-{n}", n + 1
    used.add(cid)
    notes = [f["note"]] if f["note"] else []
    if g.by_place:
        notes.append("merged by place")
    cam: Camera = {
        "id": cid,
        "name": name,
        "page": f["url"],
        "sources": sources,
        "verdict": f["verdict"],
        "image": f["image"],
        "viewer": f["viewer"],
        "host": host,
        "checked": f["checked"],
        "status": f["status"],
        "note": "; ".join(notes) or None,
    }
    if place is not None and place["lon"] is not None and place["lat"] is not None:
        cam["lon"], cam["lat"] = place["lon"], place["lat"]
    kinds = sorted({lk["kind"] for lk, _ in g.items if lk["source"] == "sites" and lk.get("kind")})
    if kinds:
        cam["kinds"] = kinds
    if (
        f["viewer"]
        and f["viewer"]["kind"] == "roundshot"
        and METEOSWISS.search(f["viewer"]["id"] + " " + f["page"])
    ):
        cam["meteoswiss"] = True
    return cam


def cameras(links: Iterable[Link], findings: dict[str, list[Finding]]) -> list[Camera]:
    used: set[str] = set()
    return [camera(g, used) for g in merge_by_place(group(links, findings))]


# R15: Switzerland only


def border(pbf: Path, cache: Path) -> "BaseGeometry":
    """Switzerland's outline (OSM relation 51701) from the extract, kept as GeoJSON in cache."""
    from shapely.geometry import mapping, shape

    if cache.exists() and cache.stat().st_mtime >= pbf.stat().st_mtime:
        return shape(json.loads(cache.read_text()))
    import warnings

    import pyogrio

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        df = pyogrio.read_dataframe(pbf, layer="multipolygons", where="osm_id='51701'", columns=["osm_id"])
    geometry = df.geometry.iloc[0]
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(mapping(geometry)))
    return geometry


def in_switzerland(cams: list[Camera], outline: "BaseGeometry") -> tuple[list[Camera], list[Camera]]:
    """(kept, dropped): the cameras placed in Switzerland, and those without a place; those placed outside."""
    from shapely import prepared
    from shapely.geometry import Point

    inside = prepared.prep(outline)
    kept, dropped = [], []
    for c in cams:
        if "lon" not in c or inside.contains(Point(c["lon"], c["lat"])):
            kept.append(c)
        else:
            dropped.append(c)
    return kept, dropped
