"""Where the webcam crawler's candidate links come from: OpenStreetMap, the hand-kept list, SchweizMobil's
routes (schweizmobil.py) and the websites of the bundle's places. Each source gives a list of Links.
"""

import csv
import json
import re
import sys
import warnings
from collections.abc import Iterable, Iterator
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, TypedDict
from urllib.parse import urljoin

sys.path.insert(0, str(Path(__file__).parent))
import viewers  # noqa: E402
from fetch import by_host, host_of  # noqa: E402
from model import Link  # noqa: E402
from schweizmobil import Getter  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
# Geofabrik's Switzerland extract, the trip planner's copy: read locally, because overpass-api.de refuses this
# machine and the other public Overpass servers were down when this was written (Dec 2026)
OSM_PBF = ROOT / "data" / "ref" / "otp" / "graph" / "switzerland.osm.pbf"
MANUAL = Path(__file__).parent / "manual.csv"

WEBCAM_KEYS = ("contact:webcam", "webcam")  # their value is the webcam's URL
# on an element that is a webcam (surveillance=webcam…), these point to it too
PAGE_KEYS = ("website", "contact:website", "url", "image")
URL = re.compile(r"https?://[^\s;,]+", re.I)
HSTORE = re.compile(r'"((?:[^"\\]|\\.)*)"=>"((?:[^"\\]|\\.)*)"')
OSM_URL_HINT = re.compile(r"webcam|live-?cam|roundshot|panomax|feratel|foto-webcam", re.I)


# OpenStreetMap


def hstore(text: str | None) -> dict[str, str]:
    """GDAL's other_tags ("a"=>"1","b"=>"2") as a dict."""
    if not text:
        return {}
    return {k.replace('\\"', '"'): v.replace('\\"', '"') for k, v in HSTORE.findall(text)}


def urls(value: str) -> list[str]:
    return URL.findall(value)


def osm_links(ref: str, name: str | None, tags: dict[str, str], lon: float, lat: float) -> list[Link]:
    """The webcam links of one OSM element: its contact:webcam / webcam URLs; if it is itself a webcam
    (surveillance=webcam or surveillance:type=webcam), its website, url and image too; and any other tag
    whose URL says webcam (website_1=http://webcam.…)."""
    is_cam = tags.get("surveillance") == "webcam" or tags.get("surveillance:type") == "webcam"
    found: dict[str, str] = {}  # url → tag, the first tag that gave it
    for key, value in tags.items():
        for url in urls(value):
            if key in WEBCAM_KEYS or (is_cam and key in PAGE_KEYS) or OSM_URL_HINT.search(url):
                found.setdefault(url, key)
    order = {k: i for i, k in enumerate(WEBCAM_KEYS + PAGE_KEYS)}
    ranked = sorted(found.items(), key=lambda kv: order.get(kv[1], len(order)))
    return [
        {"source": "osm", "ref": ref, "url": url, "name": name, "lon": lon, "lat": lat, "tag": tag}
        for url, tag in ranked
    ]


def osm(pbf: Path = OSM_PBF) -> list[Link]:
    import pyogrio

    links: list[Link] = []
    where = (
        "other_tags LIKE '%webcam%' OR other_tags LIKE '%livecam%' OR other_tags LIKE '%roundshot%' "
        "OR other_tags LIKE '%panomax%' OR other_tags LIKE '%feratel%' OR other_tags LIKE '%foto-webcam%'"
    )
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")  # GDAL's notes on the OSM driver's layers
        for layer in ("points", "lines", "multipolygons"):
            df = pyogrio.read_dataframe(pbf, layer=layer, where=where)
            rows: list[dict[Any, Any]] = df.to_dict("records")
            for row in rows:
                if layer == "points":
                    ref = f"node/{row['osm_id']}"
                elif layer == "lines":
                    ref = f"way/{row['osm_id']}"
                else:
                    ref = f"way/{row['osm_way_id']}" if row["osm_way_id"] else f"relation/{row['osm_id']}"
                point = row["geometry"].representative_point()
                lon, lat = round(point.x, 6), round(point.y, 6)
                name = (
                    row["name"] if isinstance(row["name"], str) and row["name"].strip() else None
                )  # NaN: none
                links += osm_links(ref, name, hstore(row["other_tags"]), lon, lat)
    return links


# The hand-kept list


def manual(path: Path = MANUAL) -> list[Link]:
    """The hand-kept list, if there is one (`url,name,lon,lat,note`; lines starting with # are comments)."""
    links: list[Link] = []
    if not path.exists():
        return links
    with path.open(newline="") as f:
        for i, row in enumerate(csv.DictReader(line for line in f if not line.startswith("#")), start=1):
            lon, lat = row.get("lon") or "", row.get("lat") or ""
            link: Link = {
                "source": "manual",
                "ref": f"manual.csv:{i}",
                "url": row["url"].strip(),
                "name": (row.get("name") or "").strip() or None,
                "lon": float(lon) if lon else None,
                "lat": float(lat) if lat else None,
            }
            if row.get("note"):
                link["note"] = row["note"].strip()
            links.append(link)
    return links


# The site scan: the websites of the bundle's places

STATIC = ROOT / "data" / "processed" / "static"
PLACE_FILES = {
    "lift": "lifts.geojson",
    "sac-hut": "sac_huts.geojson",
    "mountain-hut": "places/mountainhuts.geojson",
    "viewpoint": "places/viewpoints.geojson",
    "shelter": "places/shelters.geojson",
    "hotel": "places/hotels.geojson",
    "guesthouse": "places/guesthouses.geojson",
    "campsite": "places/camping.geojson",
    "swimming": "places/swimming.geojson",
    "xc-centre": "xc_centres.json",  # a list, not GeoJSON: its centres' tourist offices and resorts
    "ski-rental": "places/skirental.geojson",
    "bike-rental": "places/bikerental.geojson",
    "sight": "places/sights.geojson",  # last: mostly museums, a few observatories, towers, castles
}
URL_FIELDS = ("website", "url")
# not "camera" alone: in Italian it's a room (hotel pages: "camera doppia"); the French needs its accent
WEBCAM_WORDS = re.compile(
    r"web-?cams?|live-?cams?|(?<![a-z])cams?(?![a-z])|kamera|caméra|telecamera|webkam"
    r"|roundshot|panomax|feratel|foto-webcam|panocam|wettercam|bergcam|skicam|livebild",
    re.I,
)
LIVE_WORD = re.compile(r"(?<![a-z])live(?![a-z])", re.I)
MAX_FOLLOW = 3


class Site(TypedDict):
    kind: str
    ref: str
    name: str | None
    url: str
    lon: float | None
    lat: float | None


def places(static: Path = STATIC) -> list[Site]:
    """The places' websites, each host once (the first place that has it, in PLACE_FILES' order)."""
    seen: set[str] = set()
    out: list[Site] = []
    for kind, file in PLACE_FILES.items():
        path = static / file
        if not path.exists():
            continue
        data = json.loads(path.read_text())
        for i, f in enumerate(data["features"] if isinstance(data, dict) else map(as_feature, data)):
            props = f.get("properties") or {}
            url = next((props[k] for k in URL_FIELDS if props.get(k)), None)
            if not isinstance(url, str) or not url.strip():
                continue
            url = url.strip() if "://" in url else "https://" + url.strip()
            host = host_of(url).removeprefix("www.")
            if not host or host in seen:
                continue
            seen.add(host)
            lon, lat = first_point(f.get("geometry"))
            name = props.get("name") or None
            out.append(
                {
                    "kind": kind,
                    "ref": f"{kind}:{props.get('id') or name or i}",
                    "name": name,
                    "url": url,
                    "lon": lon,
                    "lat": lat,
                }
            )
    return out


def as_feature(item: dict[str, Any]) -> dict[str, Any]:
    """An item of a plain list (xc_centres.json: name, point, website…) as a GeoJSON feature."""
    point = item.get("point")
    return {
        "properties": {k: v for k, v in item.items() if k != "point"},
        "geometry": {"type": "Point", "coordinates": point} if point else None,
    }


def first_point(geometry: dict[str, Any] | None) -> tuple[float | None, float | None]:
    coords = (geometry or {}).get("coordinates")
    while isinstance(coords, list) and coords and isinstance(coords[0], list):
        coords = coords[0]
    if isinstance(coords, list) and len(coords) >= 2:
        return round(float(coords[0]), 6), round(float(coords[1]), 6)
    return None, None


class Anchors(HTMLParser):
    """A page's links (a href, with their text), iframes and images (src, alt)."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.found: list[tuple[str, str, str]] = []  # (tag, url, text)
        self._a: list[str] | None = None
        self._href = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: v or "" for k, v in attrs}
        if tag == "a" and a.get("href"):
            self._a, self._href = [a.get("title", "")], a["href"]
        elif tag in ("iframe", "img", "source") and (a.get("src") or a.get("data-src")):
            self.found.append(
                (tag, a.get("src") or a.get("data-src") or "", a.get("alt", "") + " " + a.get("title", ""))
            )

    def handle_data(self, data: str) -> None:
        if self._a is not None:
            self._a.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self._a is not None:
            self.found.append(("a", self._href, " ".join(" ".join(self._a).split())))
            self._a = None


def parse(html: str) -> list[tuple[str, str, str]]:
    parser = Anchors()
    try:
        parser.feed(html)
        parser.close()
    except Exception:  # noqa: BLE001 - a broken page: what was read so far
        pass
    return parser.found


def same_site(a: str, b: str) -> bool:
    ha, hb = host_of(a).removeprefix("www."), host_of(b).removeprefix("www.")
    return bool(ha) and (ha == hb or ha.endswith("." + hb) or hb.endswith("." + ha))


def webcam_links(page_url: str, html: str) -> list[tuple[str, str]]:
    """The links worth a look on a site's home page: up to MAX_FOLLOW same-site links whose URL or text says
    webcam, then every known viewer it embeds or links (any host). (url, text) each, once."""
    out: dict[str, str] = {}
    follow = 0
    for tag, href, text in parse(html):
        url = urljoin(page_url, href.strip()).split("#")[0] if not href.startswith("#") else ""
        if not url.startswith(("http://", "https://")) or url in out:
            continue
        v = viewers.viewer(url)
        if v and (v["kind"] != "youtube" or WEBCAM_WORDS.search(text) or LIVE_WORD.search(text + " " + url)):
            out[url] = text  # a YouTube video only when it says webcam or live: else a hotel's film
        elif (
            tag == "a"
            and follow < MAX_FOLLOW
            and same_site(url, page_url)
            and WEBCAM_WORDS.search(url + " " + text)
        ):
            out[url] = text
            follow += 1
    return list(out.items())


def scan(fetcher: Getter, site: Site) -> list[Link]:
    r = fetcher.get(site["url"])
    if not r["text"]:
        return []
    links: list[Link] = []
    for url, text in webcam_links(r["final_url"], r["text"]):
        link: Link = {
            "source": "sites",
            "ref": site["ref"],
            "url": url,
            "name": site["name"],
            "lon": site["lon"],
            "lat": site["lat"],
            "kind": site["kind"],
            "found_on": site["url"],
        }
        if text:
            link["note"] = text[:120]
        links.append(link)
    return links


def sites(fetcher: Getter, limit: int | None = None, static: Path = STATIC) -> list[Link]:
    todo = places(static)[:limit]
    done = 0

    def work(site: Site) -> list[Link]:
        nonlocal done
        found = scan(fetcher, site)
        done += 1
        if done % 200 == 0:
            print(f"  sites: {done} of {len(todo)}", flush=True)
        return found

    return [link for found in by_host(todo, lambda s: s["url"], work) for link in found]


def dedupe(links: Iterable[Link]) -> Iterator[Link]:
    """The same URL from the same source and ref once."""
    seen: set[tuple[str, str, str]] = set()
    for link in links:
        key = (link["source"], link["ref"], link["url"])
        if key not in seen:
            seen.add(key)
            yield link
