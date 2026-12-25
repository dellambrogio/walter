"""Places along the way from OpenStreetMap (Overpass API), for the static bundle: one file per kind.

Usage: called by export_static.py; on its own: .venv/bin/python data/export/osm_places.py

© OpenStreetMap contributors, ODbL. Asked at build time rather than by every visitor: the public Overpass
servers are often busy. The answer is kept in data/raw/osm/places.json: when Overpass fails, the last one is
used.

Writes places/{kind}.geojson, points with {name?, height_m?, detail?, url?, description?, wikipedia?,
commons?} (empty ones left out; no detail where it would be the same for all, as for water and viewpoints).
wikipedia is the article's URL: OSM's `wikipedia` tag, else the article of its `wikidata` item (English first,
then the country's languages; asked from Wikidata, kept in data/raw/osm/place_wikipedia.json). commons is a
photo of the place itself on Wikimedia Commons ("File:…"), when OSM names one; the app adds photos nearby.
- mountainhuts  mountain huts and bivouacs that aren't SAC's (those are sac_huts.geojson)
- water         drinking water: fountains and taps
- viewpoints    viewpoints
- picnic        picnic sites and fireplaces
- shelters      shelters, without the ones at bus stops
- hotels        hotels (detail: the stars)
- guesthouses   guest houses, B&Bs, hostels
- camping       campsites (and caravan sites)
- bikerental    bike rental and bike sharing stations
- skirental     ski rental and ski shops (detail: cross-country skis when it says so)
- swimming      lidos, bathing places, swimming areas and public pools
- sights        tourist attractions, museums, castles
- toilets       public toilets, not customers' only (detail: free or a fee, wheelchair, a changing table)
"""

import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
import sac_huts  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data/raw/osm/places.json"
WIKIPEDIA_RAW = ROOT / "data/raw/osm/place_wikipedia.json"
WIKIDATA = "https://www.wikidata.org/w/api.php"
LANGUAGES = ("en", "de", "fr", "it", "rm")  # the article to link to, in this order
DESCRIPTION_MAX = 240
SERVERS = ("https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter")
USER_AGENT = "Walter/0.1 (hiking map data export)"
QUERY = """[out:json][timeout:240];
area["ISO3166-1"="CH"][admin_level=2]->.ch;
(
  nwr["amenity"="drinking_water"](area.ch);
  nwr["tourism"="viewpoint"](area.ch);
  nwr["leisure"="firepit"](area.ch);
  nwr["tourism"="picnic_site"](area.ch);
  nwr["amenity"="shelter"](area.ch);
  nwr["tourism"~"^(alpine_hut|wilderness_hut)$"](area.ch);
  nwr["tourism"~"^(hotel|guest_house|hostel|camp_site|caravan_site|attraction|museum)$"](area.ch);
  nwr["amenity"="bicycle_rental"](area.ch);
  nwr["shop"="ski"](area.ch);
  nwr["amenity"="ski_rental"](area.ch);
  nwr["rental"~"ski|nordic"](area.ch);
  nwr["leisure"~"^(bathing_place|swimming_area|water_park)$"](area.ch);
  nwr["leisure"="sports_centre"]["sport"~"swimming"](area.ch);
  nwr["historic"="castle"]["name"](area.ch);
  nwr["amenity"="toilets"](area.ch);
);
out center tags;"""

SHELTERS = {
    "picnic_shelter": "Picnic shelter",
    "weather_shelter": "Weather shelter",
    "lean_to": "Lean-to",
    "basic_hut": "Basic hut",
    "rock_shelter": "Rock shelter",
}

Tags = dict[str, str]


def hut(tags: Tags) -> str | None:
    """Each kind's test: None if the element isn't one, else its detail ("" if none)"""
    if tags.get("tourism") not in ("alpine_hut", "wilderness_hut"):
        return None
    if sac_huts.SAC.search(tags.get("operator") or tags.get("owner") or "") or sac_huts.SAC.search(
        tags.get("name") or ""
    ):
        return None  # in sac_huts.geojson
    kind = "Bivouac" if tags["tourism"] == "wilderness_hut" else "Mountain hut"
    beds = sac_huts.number(tags.get("capacity") or tags.get("beds"))
    return f"{kind}, {beds} beds" if beds else kind


def water(tags: Tags) -> str | None:
    if tags.get("amenity") != "drinking_water" or tags.get("drinking_water") == "no":
        return None
    return ""


def viewpoint(tags: Tags) -> str | None:
    return "" if tags.get("tourism") == "viewpoint" else None


def picnic(tags: Tags) -> str | None:
    if tags.get("leisure") == "firepit":
        return "Fireplace"
    if tags.get("tourism") == "picnic_site":
        return "Picnic site with fireplace" if tags.get("fireplace") in ("yes", "true") else "Picnic site"
    return None


def shelter(tags: Tags) -> str | None:
    if tags.get("amenity") != "shelter" or tags.get("shelter_type") == "public_transport":
        return None
    return SHELTERS.get(tags.get("shelter_type", ""), "Shelter")


def hotel(tags: Tags) -> str | None:
    if tags.get("tourism") != "hotel":
        return None
    stars = (tags.get("stars") or "").rstrip("S").strip()
    return f"Hotel, {stars} stars" if stars.isdigit() and 0 < int(stars) <= 5 else "Hotel"


GUESTHOUSES = {"guest_house": "Guest house", "hostel": "Hostel"}


def guesthouse(tags: Tags) -> str | None:
    kind = GUESTHOUSES.get(tags.get("tourism", ""))
    if not kind:
        return None
    return "B&B" if tags.get("guest_house") == "bed_and_breakfast" else kind


def camping(tags: Tags) -> str | None:
    if tags.get("tourism") == "camp_site":
        return "Campsite"
    return "Caravan site" if tags.get("tourism") == "caravan_site" else None


def bike_rental(tags: Tags) -> str | None:
    if tags.get("amenity") != "bicycle_rental":
        return None
    network = tags.get("network") or tags.get("brand")
    return f"Bike rental, {network}" if network else "Bike rental"


def ski_rental(tags: Tags) -> str | None:
    """Ski rental (amenity=ski_rental, or a rental tag naming skis) and ski shops, which mostly rent too"""
    rental = tags.get("rental", "")
    rents = tags.get("amenity") == "ski_rental" or "ski" in rental or "nordic" in rental
    if not rents and tags.get("shop") != "ski":
        return None
    nordic = any(k in rental for k in ("nordic", "cross_country")) or tags.get("rental:nordic_ski") == "yes"
    what = "Cross-country ski rental" if nordic else "Ski rental" if rents else "Ski shop"
    return what


SWIMMING = {"bathing_place": "Bathing place", "swimming_area": "Lido", "water_park": "Water park"}


def swimming(tags: Tags) -> str | None:
    if tags.get("access") in ("private", "no", "customers"):
        return None
    kind = SWIMMING.get(tags.get("leisure", ""))
    if kind:
        return kind
    sports = tags.get("sport", "").split(";")
    return "Swimming pool" if tags.get("leisure") == "sports_centre" and "swimming" in sports else None


def sight(tags: Tags) -> str | None:
    if tags.get("tourism") == "museum":
        return "Museum"
    if tags.get("historic") == "castle":
        return "Castle"
    return "Sight" if tags.get("tourism") == "attraction" else None


def toilets(tags: Tags) -> str | None:
    """Public toilets, with what a walker wants to know: free or not, wheelchair, changing table"""
    if tags.get("amenity") != "toilets" or tags.get("access") in ("private", "no", "customers"):
        return None
    facts = []
    fee = tags.get("fee")
    if fee == "no":
        facts.append("free")
    elif fee and fee != "unknown":
        facts.append("fee")
    if tags.get("wheelchair") in ("yes", "designated"):
        facts.append("wheelchair accessible")
    if tags.get("changing_table") == "yes":
        facts.append("changing table")
    return ", ".join(["Toilets", *facts])


KINDS: dict[str, Callable[[Tags], str | None]] = {
    "mountainhuts": hut,
    "water": water,
    "viewpoints": viewpoint,
    "picnic": picnic,
    "shelters": shelter,
    "hotels": hotel,
    "guesthouses": guesthouse,
    "camping": camping,
    "bikerental": bike_rental,
    "skirental": ski_rental,
    "swimming": swimming,
    "sights": sight,
    "toilets": toilets,
}


def fetch(query: str = QUERY) -> dict[str, Any]:
    body = urllib.parse.urlencode({"data": query}).encode()
    for attempt in range(6):
        server = SERVERS[attempt % len(SERVERS)]
        request = urllib.request.Request(server, data=body, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=300) as response:
                return json.load(response)
        except (OSError, ValueError) as e:
            print(f"Overpass ({server}): {e}", file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise OSError("Overpass: no answer")


def wikipedia_url(tag: str | None) -> str | None:
    """OSM's wikipedia tag, "de:Gurten (Berg)", as the article's URL"""
    if not tag or ":" not in tag:
        return None
    lang, title = tag.split(":", 1)
    if not lang.isalpha() or len(lang) > 3 or not title.strip():
        return None
    return f"https://{lang}.wikipedia.org/wiki/{urllib.parse.quote(title.strip().replace(' ', '_'))}"


def wikidata_articles(ids: list[str]) -> dict[str, str]:
    """The Wikipedia article (URL) of each Wikidata item that has one, in the first of LANGUAGES"""
    articles: dict[str, str] = {}
    for start in range(0, len(ids), 50):
        params = {
            "action": "wbgetentities",
            "ids": "|".join(ids[start : start + 50]),
            "props": "sitelinks/urls",
            "sitefilter": "|".join(f"{lang}wiki" for lang in LANGUAGES),
            "format": "json",
        }
        answer = wikidata(f"{WIKIDATA}?{urllib.parse.urlencode(params)}")
        for qid, entity in answer.get("entities", {}).items():
            links = entity.get("sitelinks") or {}
            url = next((links[f"{lang}wiki"]["url"] for lang in LANGUAGES if f"{lang}wiki" in links), None)
            if url:
                articles[qid] = url
    return articles


def wikidata(url: str) -> dict[str, Any]:
    """One Wikidata API call, slowly: it answers 429 (too many requests) to quick ones"""
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(5):
        time.sleep(1 + 4 * attempt)
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise
    raise AssertionError


def description(text: str | None) -> str | None:
    text = " ".join((text or "").split())
    if len(text) > DESCRIPTION_MAX:
        text = text[: DESCRIPTION_MAX - 1].rsplit(" ", 1)[0] + "…"
    return text or None


def commons_file(tags: Tags) -> str | None:
    value = (tags.get("wikimedia_commons") or "").strip()
    return value if value.startswith("File:") else None


def feature(
    element: dict[str, Any], detail: str, articles: dict[str, str] | None = None
) -> dict[str, Any] | None:
    point = element.get("center") or element
    if "lat" not in point or "lon" not in point:
        return None
    tags = element.get("tags") or {}
    properties = {
        "name": tags.get("name"),
        "height_m": sac_huts.number(tags.get("ele")),
        "detail": detail,
        "url": tags.get("website") or tags.get("contact:website"),
        "description": description(tags.get("description")),
        "wikipedia": wikipedia_url(tags.get("wikipedia")) or (articles or {}).get(tags.get("wikidata", "")),
        "commons": commons_file(tags),
    }
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(point["lon"], 5), round(point["lat"], 5)]},
        "properties": {k: v for k, v in properties.items() if v not in (None, "")},
    }


def places(answer: dict[str, Any], articles: dict[str, str] | None = None) -> dict[str, dict[str, Any]]:
    """{kind: FeatureCollection}; an element goes to the first kind that takes it"""
    found: dict[str, list[dict[str, Any]]] = {kind: [] for kind in KINDS}
    for element in answer["elements"]:
        tags = element.get("tags") or {}
        for kind, take in KINDS.items():
            detail = take(tags)
            if detail is not None:  # "": this kind, nothing more to say
                f = feature(element, detail, articles)
                if f:
                    found[kind].append(f)
                break
    return {kind: {"type": "FeatureCollection", "features": features} for kind, features in found.items()}


def wikipedia_articles(answer: dict[str, Any]) -> dict[str, str]:
    """The articles of the places' Wikidata items (those without a wikipedia tag); the last ones kept when
    Wikidata fails"""
    ids = sorted(
        {
            t["wikidata"]
            for e in answer["elements"]
            if (t := e.get("tags") or {}).get("wikidata", "").startswith("Q") and not t.get("wikipedia")
        }
    )
    try:
        articles = wikidata_articles(ids)
        WIKIPEDIA_RAW.write_text(json.dumps(articles, ensure_ascii=False), encoding="utf-8")
        return articles
    except (OSError, ValueError) as e:
        if not WIKIPEDIA_RAW.is_file():
            raise
        print(f"Places: Wikidata failed ({e}), using {WIKIPEDIA_RAW.relative_to(ROOT)}", file=sys.stderr)
        return json.loads(WIKIPEDIA_RAW.read_text(encoding="utf-8"))


def write(out: Path) -> None:
    """Write out/places/{kind}.geojson, from Overpass or, when it fails, its last answer"""
    try:
        answer = fetch()
        RAW.parent.mkdir(parents=True, exist_ok=True)
        RAW.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
    except OSError:
        if not RAW.is_file():
            raise
        print(f"Places: Overpass failed, using {RAW.relative_to(ROOT)}", file=sys.stderr)
        answer = json.loads(RAW.read_text(encoding="utf-8"))
    articles = wikipedia_articles(answer)
    folder = out / "places"
    folder.mkdir(parents=True, exist_ok=True)
    counts = []
    for kind, collection in places(answer, articles).items():
        text = json.dumps(collection, ensure_ascii=False, separators=(",", ":"))
        (folder / f"{kind}.geojson").write_text(text, encoding="utf-8")
        counts.append(f"{len(collection['features'])} {kind}")
    print(f"Places: {', '.join(counts)} -> {folder.relative_to(ROOT)}")


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
