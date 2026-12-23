"""OpenStreetMap: the webcam links on its elements, from a local extract."""

import json
import re
import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, TypedDict

import workers
from model import Link

ROOT = Path(__file__).resolve().parents[3]
# Geofabrik's Switzerland extract, the trip planner's copy: read locally, because overpass-api.de refuses this
# machine and the other public Overpass servers were down when this was written (Dec 2026)
PBF = ROOT / "data" / "ref" / "otp" / "graph" / "switzerland.osm.pbf"

WEBCAM_KEYS = ("contact:webcam", "webcam")  # their value is the webcam's URL
# on an element that is a webcam (surveillance=webcam…), these point to it too
PAGE_KEYS = ("website", "contact:website", "url", "image")
URL = re.compile(r"https?://[^\s;,]+", re.I)
HSTORE = re.compile(r'"((?:[^"\\]|\\.)*)"=>"((?:[^"\\]|\\.)*)"')
URL_HINT = re.compile(r"webcam|live-?cam|roundshot|panomax|feratel|foto-webcam", re.I)


def hstore(text: str | None) -> dict[str, str]:
    """GDAL's other_tags ("a"=>"1","b"=>"2") as a dict."""
    if not text:
        return {}
    return {k.replace('\\"', '"'): v.replace('\\"', '"') for k, v in HSTORE.findall(text)}


def urls(value: str) -> list[str]:
    return URL.findall(value)


def element_links(ref: str, name: str | None, tags: dict[str, str], lon: float, lat: float) -> list[Link]:
    """The webcam links of one OSM element: its contact:webcam / webcam URLs; if it is itself a webcam
    (surveillance=webcam or surveillance:type=webcam), its website, url and image too; and any other tag
    whose URL says webcam (website_1=http://webcam.…)."""
    is_cam = tags.get("surveillance") == "webcam" or tags.get("surveillance:type") == "webcam"
    found: dict[str, str] = {}  # url → tag, the first tag that gave it
    for key, value in tags.items():
        for url in urls(value):
            if key in WEBCAM_KEYS or (is_cam and key in PAGE_KEYS) or URL_HINT.search(url):
                found.setdefault(url, key)
    order = {k: i for i, k in enumerate(WEBCAM_KEYS + PAGE_KEYS)}
    ranked = sorted(found.items(), key=lambda kv: order.get(kv[1], len(order)))
    return [
        {"source": "osm", "ref": ref, "url": url, "name": name, "lon": lon, "lat": lat, "tag": tag}
        for url, tag in ranked
    ]


class Element(TypedDict):
    """An OSM element that may have a webcam link, as the extract has it."""

    ref: str
    name: str | None
    tags: str  # GDAL's other_tags
    lon: float
    lat: float


WHERE = " OR ".join(
    f"other_tags LIKE '%{word}%'"
    for word in ("webcam", "livecam", "roundshot", "panomax", "feratel", "foto-webcam")
)
LAYERS = ("points", "lines", "multipolygons")


def read(pbf: Path, layer: str) -> list[Element]:
    """A layer's elements that match WHERE; reading the whole extract, it takes most of a minute."""
    import pyogrio

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")  # GDAL's notes on the OSM driver's layers
        df = pyogrio.read_dataframe(pbf, layer=layer, where=WHERE)
    out: list[Element] = []
    rows: list[dict[Any, Any]] = df.to_dict("records")
    for row in rows:
        if layer == "points":
            ref = f"node/{row['osm_id']}"
        elif layer == "lines":
            ref = f"way/{row['osm_id']}"
        else:
            ref = f"way/{row['osm_way_id']}" if row["osm_way_id"] else f"relation/{row['osm_id']}"
        point = row["geometry"].representative_point()
        # NaN: no name
        name = row["name"] if isinstance(row["name"], str) and row["name"].strip() else None
        lon, lat = round(point.x, 6), round(point.y, 6)
        out.append({"ref": ref, "name": name, "tags": row["other_tags"], "lon": lon, "lat": lat})
    return out


def links(pbf: Path = PBF, keep: Path | None = None) -> list[Link]:
    """The extract's links. keep: where its matching elements stay until it (or WHERE) changes."""
    stat = pbf.stat()
    of = [stat.st_mtime, stat.st_size, WHERE]
    elements: list[Element] | None = None
    if keep and keep.exists():
        kept = json.loads(keep.read_text())
        elements = kept["elements"] if kept["of"] == of else None
    if elements is None:
        with ThreadPoolExecutor(len(LAYERS)) as pool:  # each waits for its process
            layers = pool.map(lambda layer: workers.run(read, pbf, layer), LAYERS)
            elements = [e for layer in layers for e in layer]
        if keep:
            keep.write_text(json.dumps({"of": of, "elements": elements}, ensure_ascii=False))
    return [
        link
        for e in elements
        for link in element_links(e["ref"], e["name"], hstore(e["tags"]), e["lon"], e["lat"])
    ]
