"""The site scan: the websites of the bundle's places, and the webcam links on their home pages."""

import json
import re
import time
from pathlib import Path
from typing import Any, TypedDict
from urllib.parse import urljoin

import viewers
import workers
from fetch import MAX_AGE, Getter, by_host, host_of
from model import Link
from pages import WEBCAM_WORDS, parse, same_site
from store import Store

ROOT = Path(__file__).resolve().parents[3]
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


def scan(fetcher: Getter, site: Site, store: Store | None = None) -> list[Link]:
    """A site's webcam links. With a store, its home page is read again only when it's due: the longer its
    links stay the same, the later (Store.scanned)."""
    r = fetcher.get(site["url"], max_age=store.interval(site["url"]) if store else MAX_AGE)
    if not r["text"]:
        return []
    links: list[Link] = []
    found = workers.run(webcam_links, r["final_url"], r["text"])
    if store and r["status"] == 200:
        store.scanned(site["url"], [url for url, _ in found], r["fetched"])
    for url, text in found:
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


def links(
    fetcher: Getter, limit: int | None = None, static: Path = STATIC, store: Store | None = None
) -> list[Link]:
    todo = places(static)[:limit]
    done, started = 0, time.monotonic()

    def work(site: Site) -> list[Link]:
        nonlocal done
        found = scan(fetcher, site, store)
        done += 1
        if done % 500 == 0:
            print(f"  sites: {done:,} of {len(todo):,} ({time.monotonic() - started:.0f} s)", flush=True)
        return found

    return [link for found in by_host(todo, lambda s: s["url"], work) for link in found]
