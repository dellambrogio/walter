"""Where a camera stands: its viewer's word for it, or whether the place that led to it is where it is.

A link leads to a camera from the page of a hotel, a hut or a route, which says nothing about where the camera
is: a hotel's page on its resort's site has the resort's webcams in its menu. So:
- a Roundshot says itself where it stands and what it's called (settings.json next to its page): `locate`;
- another one is at the place that led to it only when it looks like that place's own: `own`;
- a building site's camera is nobody's webcam: `BUILDING_SITE`.
"""

import json
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).parent))
from classify import Finding  # noqa: E402
from fetch import WEEK, Getter, by_host, domain_of, host_of  # noqa: E402
from model import Link, Spot  # noqa: E402

# places whose website, when it's a site of its own (its home page), is about them: not a sight or a swimming
# pool, whose website is often its village's, nor a cross-country centre, whose is its tourist office's
OWN_SITE = frozenset({"lift", "sac-hut", "mountain-hut", "hotel", "guesthouse"})
HOME = re.compile(r"/?([a-z]{2}(-[a-z]{2})?/?)?((index|home)\.[a-z]+)?", re.I)
# places whose website is often their village's, named as they are: a viewer there may show anything around
VILLAGE_SITE = frozenset({"sight", "swimming", "xc-centre"})
BUILDING_SITE = re.compile(r"baustell|baucam|construction|chantier|cantiere", re.I)
WORD = re.compile(r"[a-z0-9]{4,}")
# words that say what a place is, or what the page is about, not which place
COMMON = frozenset(
    "hotel hotels gasthaus gasthof berggasthaus berghaus berghotel restaurant hutte huette cabane capanna "
    "rifugio camping campingplatz stellplatz parkplatz lodge cross country skiing alpe bergbahn bergbahnen "
    "webcam webcams wetter tourismus tourisme turismo museum musee schweiz swiss".split()
)


def plain(text: str) -> str:
    """Lower-case ASCII, the umlauts as web addresses write them (ue and u are both tried by named_in)."""
    return unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()


def named_in(name: str | None, url: str) -> bool:
    """Whether an address has a word of the place's name in it."""
    if not name:
        return False
    umlauts = name.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue")
    words = (set(WORD.findall(plain(name))) | set(WORD.findall(plain(umlauts)))) - COMMON
    return any(w in url.lower() for w in words)


def own(link: Link, f: Finding) -> bool:
    """Whether the camera a link led to is where the link's source is."""
    if (
        link["source"] == "schweizmobil"
    ):  # a route's start: a ski rental's or a snow report's camera is elsewhere
        return False
    if link["source"] != "sites":  # the camera itself, on the map or in its network's list
        return True
    site = link.get("found_on") or link["url"]
    host = host_of(site)
    home = bool(HOME.fullmatch(urlsplit(site).path))
    if not (named_in(link["name"], host) or (home and link.get("kind") in OWN_SITE)):
        return False
    if domain_of(host_of(link["url"])) != domain_of(host) and not named_in(link["name"], link["url"]):
        return False  # its own site, but another's webcam page
    image = f["image"]
    if image is None and link.get("kind") in VILLAGE_SITE:
        return False
    return (
        image is None
        or domain_of(host_of(image["url"])) == domain_of(host)
        or named_in(link["name"], image["url"])
    )


def building_site(f: Finding) -> bool:
    return bool(BUILDING_SITE.search(f["page"] + " " + (f["image"]["url"] if f["image"] else "")))


# Roundshot


def settings_url(viewer_id: str) -> str | None:
    """Where a Roundshot page's settings are; None for a bare backend id, which has no page."""
    page = viewer_id.split("/cams/")[0]
    return f"https://{page}/settings.json" if ".roundshot.com" in page else None


def spot(text: str | None) -> tuple[Spot, str | None] | None:
    """The camera's name and place in its settings.json, and its backend id."""
    try:
        data: Any = json.loads(text or "")
        at = data["position"]
        lon, lat = float(at["longitude"]), float(at["latitude"])
    except (ValueError, KeyError, TypeError):
        return None
    if not lon or not lat:  # 0, 0: not filled in
        return None
    parts = dict.fromkeys(p.strip() for p in str(data.get("name") or "").split(" - ") if p.strip())
    found: Spot = {"name": " - ".join(parts) or None, "lon": round(lon, 6), "lat": round(lat, 6)}
    return found, (data.get("hash") or "").lower() or None


def locate(fetcher: Getter, findings: dict[str, list[Finding]]) -> int:
    """Gives each Roundshot found its own place, when it says it; how many got one."""
    viewers = [
        f["viewer"]
        for fs in findings.values()
        for f in fs
        if f["viewer"] and f["viewer"]["kind"] == "roundshot"
    ]
    # /cams/<number> is one of a host's cameras, its settings.json may be another's: not asked
    urls = {u for v in viewers if "/cams/" not in v["id"] and (u := settings_url(v["id"]))}
    asked = sorted(urls)

    def ask(url: str) -> tuple[Spot, str | None] | None:
        r = fetcher.get(url, max_age=WEEK)
        return spot(r["text"]) if r["status"] == 200 else None

    by_url = dict(zip(asked, by_host(asked, lambda u: u, ask), strict=True))
    by_hash = {found[1]: found[0] for found in by_url.values() if found and found[1]}
    n = 0
    for v in viewers:
        url = settings_url(v["id"])
        found = by_url.get(url) if url and "/cams/" not in v["id"] else None
        at = found[0] if found else by_hash.get(v["id"].lower())
        if at:
            v["spot"] = at
            n += 1
    return n
