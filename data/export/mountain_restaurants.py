"""Mountain restaurants, for the static bundle: which there are (swisstopo) and their details (OpenStreetMap).

Usage: called by export_static.py; on its own: .venv/bin/python data/export/mountain_restaurants.py

OpenStreetMap has no tag for a mountain restaurant. swissNAMES3D (© swisstopo, open government data, a new
edition each year) names every inn that stands apart from a town or village ("Gasthof abgelegen"); those from
MIN_HEIGHT_M up are kept. The opening hours, website, description and photo are OpenStreetMap's (ODbL), from
the place to eat, hut or hotel within NEAR_M whose name shares a word with it: without one, only swisstopo's
name and height, rather than a neighbour's opening hours.

Left out: the huts, which have layers of their own (sac_huts.geojson, places/mountainhuts.geojson), unless
their name or OpenStreetMap says there's a restaurant; and an inn's second building.

The last answers are kept (data/raw/swisstopo/swissnames3d.csv.zip, data/raw/osm/restaurants.json) and used
when a source fails.

Writes places/restaurants.geojson, points with
{name, height_m, hours?, url?, description?, wikipedia?, commons?}.
"""

import csv
import io
import json
import math
import re
import sys
import unicodedata
import urllib.request
import zipfile
from collections import defaultdict
from collections.abc import Iterable, Iterator
from pathlib import Path
from typing import Any

from pyproj import Transformer

sys.path.insert(0, str(Path(__file__).parent))
import osm_places  # noqa: E402
import sac_huts  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
NAMES_RAW = ROOT / "data/raw/swisstopo/swissnames3d.csv.zip"
OSM_RAW = ROOT / "data/raw/osm/restaurants.json"
EDITIONS = "https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swissnames3d/items?limit=100"
MIN_HEIGHT_M = 800
NEAR_M = 150
QUERY = """[out:json][timeout:240];
area["ISO3166-1"~"^(CH|LI)$"][admin_level=2]->.a;
(
  nwr["amenity"~"^(restaurant|cafe|fast_food|pub|bar|biergarten)$"](area.a);
  nwr["tourism"~"^(alpine_hut|hotel|guest_house|hostel)$"](area.a);
);
out center tags;"""

# Words that say what a place is, not which one: sharing only these isn't the same name
COMMON = set(
    """restaurant ristorante rest berg bergrestaurant berggasthaus berggasthof bergwirtschaft berghaus
    berghotel bergbeiz bergbeizli bergstube alp alpe alpage alpbeiz alpbeizli alpwirtschaft alphutte beiz
    beizli besenbeiz buvette auberge cabane capanna chamanna camona
    cafe bar bistro chalet gasthaus gasthof gartenwirtschaft
    grotto hof hotel hutte huette haus inn landgasthof lodge metairie osteria albergo rifugio skihaus skihutte
    stube stubli stuebli trattoria wirtschaft pension zum zur zu im in am an auf bei der die das den dem und
    du de des la le les l d et au aux a al alla del della dei di il lo i sac cas""".split()
)
# A name that says it serves food, whatever OpenStreetMap calls the place
SERVES = re.compile(
    r"restaurant|ristorante|wirtschaft|beiz|buvette|gasthaus|gasthof|grotto|osteria|auberge", re.I
)
DAYS = {"Mo": "Mon", "Tu": "Tue", "We": "Wed", "Th": "Thu", "Fr": "Fri", "Sa": "Sat", "Su": "Sun"}


def words(name: str) -> set[str]:
    """The words that tell a name from others, without accents: "Berggasthaus Bäregg" is {"baregg"}"""
    plain = "".join(c for c in unicodedata.normalize("NFD", name.lower()) if not unicodedata.combining(c))
    return {w for w in re.findall(r"[a-z0-9]+", plain) if w not in COMMON}


def same(a: str, b: str) -> bool:
    return bool(words(a) & words(b))


def opening_hours(tag: str | None) -> str | None:
    """OSM's opening hours for a reader: "Mo-Fr 09:00-17:00; Su off" is "Mon–Fri 09:00–17:00; Sun closed".
    What's in quotes is a note in the mapper's words, kept as it is."""
    text = " ".join((tag or "").split())
    if text == "24/7":
        return "Always open"
    parts = re.split(r'("[^"]*")', text)
    for i in range(0, len(parts), 2):
        part = re.sub(r"\b(Mo|Tu|We|Th|Fr|Sa|Su)\b", lambda m: DAYS[m[0]], parts[i])
        part = re.sub(r"\bPH\b", "public holidays", part)
        part = re.sub(r"\bSH\b", "school holidays", part)
        part = re.sub(r"\b(off|closed)\b", "closed", part)
        part = re.sub(r"(?<=\w)\s*-\s*(?=\w)", "–", part)
        parts[i] = re.sub(r"\s*([,;])\s*", r"\1 ", part)
    return "".join(p.strip('"') if i % 2 else p for i, p in enumerate(parts)).strip(" ;,") or None


def latest() -> str:
    """The newest edition's CSV"""
    request = urllib.request.Request(EDITIONS, headers={"User-Agent": osm_places.USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        items = json.load(response)["features"]
    urls = [
        a["href"] for item in items for a in item["assets"].values() if a["href"].endswith("_2056.csv.zip")
    ]
    if not urls:
        raise ValueError("no CSV edition")
    return max(urls)  # …/swissnames3d_2026/…: the year sorts


def inns(archive: bytes) -> list[dict[str, str]]:
    """swissNAMES3D's remote inns from MIN_HEIGHT_M up, each once (some have a name in two languages)"""
    found: dict[str, dict[str, str]] = {}
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        file = next((n for n in z.namelist() if n.endswith("_PKT.csv")), None)
        if file is None:
            raise ValueError("no points in swissNAMES3D")
        with z.open(file) as f:
            for row in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"), delimiter=";"):
                if row["GEBAEUDENUTZUNG"] == "Gasthof abgelegen" and float(row["Z"]) >= MIN_HEIGHT_M:
                    found.setdefault(row["UUID"], row)
    if not found:
        raise ValueError("no remote inns in swissNAMES3D")
    return list(found.values())


def names() -> list[dict[str, str]]:
    try:
        request = urllib.request.Request(latest(), headers={"User-Agent": osm_places.USER_AGENT})
        with urllib.request.urlopen(request, timeout=300) as response:
            archive = response.read()
        rows = inns(archive)  # a broken download isn't kept
        NAMES_RAW.parent.mkdir(parents=True, exist_ok=True)
        NAMES_RAW.write_bytes(archive)
        return rows
    except (OSError, ValueError, KeyError, zipfile.BadZipFile) as e:
        if not NAMES_RAW.is_file():
            raise
        print(f"Mountain restaurants: swissNAMES3D failed ({e}), using the last one", file=sys.stderr)
        return inns(NAMES_RAW.read_bytes())


def eating() -> dict[str, Any]:
    try:
        answer = osm_places.fetch(QUERY)
        OSM_RAW.parent.mkdir(parents=True, exist_ok=True)
        OSM_RAW.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
        return answer
    except OSError:
        if not OSM_RAW.is_file():
            raise
        print("Mountain restaurants: Overpass failed, using the last answer", file=sys.stderr)
        return json.loads(OSM_RAW.read_text(encoding="utf-8"))


def restaurants(rows: Iterable[dict[str, str]], answer: dict[str, Any]) -> dict[str, Any]:
    """The inns as GeoJSON, each with what OSM knows of the nearest place of the same name"""
    to_lv95 = Transformer.from_crs(4326, 2056, always_xy=True)
    to_wgs84 = Transformer.from_crs(2056, 4326, always_xy=True)
    cells: dict[tuple[int, int], list[tuple[float, float, dict[str, Any]]]] = defaultdict(list)
    for element in answer["elements"]:
        point = element.get("center") or element
        if "lat" in point and "lon" in point and (element.get("tags") or {}).get("name"):
            e, n = to_lv95.transform(point["lon"], point["lat"])
            cells[int(e // NEAR_M), int(n // NEAR_M)].append((e, n, element))

    def near(e: float, n: float) -> Iterator[tuple[float, dict[str, Any]]]:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for x, y, element in cells.get((int(e // NEAR_M) + dx, int(n // NEAR_M) + dy), ()):
                    distance = math.hypot(x - e, y - n)
                    if distance <= NEAR_M:
                        yield distance, element

    features: list[dict[str, Any]] = []
    placed: dict[str, list[tuple[float, float, int]]] = defaultdict(list)  # by name: where, which feature
    for row in rows:
        e, n = float(row["E"]), float(row["N"])
        lon, lat = to_wgs84.transform(e, n)
        matches = [(d, el) for d, el in near(e, n) if same(row["NAME"], el["tags"]["name"])]
        eats = [
            m for m in matches if m[1]["tags"].get("tourism") != "alpine_hut" or "amenity" in m[1]["tags"]
        ]
        if not eats and not SERVES.search(row["NAME"]) and (matches or sac_huts.SAC.search(row["NAME"])):
            continue  # a hut: in the huts' layers
        known = eats or matches
        tags = min(known, key=lambda m: m[0])[1]["tags"] if known else {}
        # swisstopo's own name, place and height; the rest is OSM's
        feature = osm_places.feature({"lon": lon, "lat": lat, "tags": tags}, "")
        assert feature
        properties = {**feature["properties"], "name": row["NAME"], "height_m": round(float(row["Z"]))}
        hours = opening_hours(tags.get("opening_hours"))
        feature["properties"] = {**properties, **({"hours": hours} if hours else {})}
        twin = next((i for x, y, i in placed[row["NAME"]] if math.hypot(x - e, y - n) <= NEAR_M), None)
        if twin is None:
            placed[row["NAME"]].append((e, n, len(features)))
            features.append(feature)
        elif len(feature["properties"]) > len(features[twin]["properties"]):
            features[twin] = feature  # the building more is known of
    return {"type": "FeatureCollection", "features": features}


def write(out: Path) -> None:
    """Write out/places/restaurants.geojson"""
    collection = restaurants(names(), eating())
    file = out / "places/restaurants.geojson"
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(json.dumps(collection, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    known = [f["properties"] for f in collection["features"]]
    print(
        f"Mountain restaurants: {len(known)}, {sum('hours' in p for p in known)} with opening hours,"
        f" {sum('url' in p for p in known)} with a website -> {file.relative_to(ROOT)}"
    )


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
