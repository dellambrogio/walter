"""The public transport stops of the Federal Office of Transport (FOT, BAV), for the static bundle.

Usage: called by export_static.py; on its own: .venv/bin/python data/export/bav_stops.py

FOT's dataset "Haltestellen des öffentlichen Verkehrs" (from DiDok), open data on data.geo.admin.ch
("öV-Haltestellen Bundesamt für Verkehr BAV"). The download is kept in data/raw/bav/: when it fails, the last
one is used.

Writes stops.json, one compact row per stop, [lon, lat, name, modes]: modes the means of transport that serve
it, comma-separated, the main one first (the one the map's symbol shows), e.g. "tram,bus". Only the stops
(Haltestelle, Haltestelle und Bedienpunkt), not the railway's other operating points, and only those still
valid on the day of the export.
"""

import csv
import datetime as dt
import io
import json
import sys
import urllib.request
import zipfile
from pathlib import Path

from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[2]
URL = "https://data.geo.admin.ch/ch.bav.haltestellen-oev/haltestellen-oev/haltestellen-oev_2056_de.csv.zip"
RAW = ROOT / "data/raw/bav/haltestellen-oev_2056_de.csv.zip"
USER_AGENT = "Walter/0.1 (hiking map data export)"
STOP_TYPES = ("VP", "VPG")  # Haltestelle, Haltestelle und Bedienpunkt

# FOT's codes of the means of transport (Verkehrsmittel), in the order the main one is picked: a stop served
# by trains and buses is a station, one served by trams and buses a tram stop
MODES = {
    "B": "train",
    "E": "rack",  # Zahnradbahn
    "F": "funicular",  # Standseilbahn
    "G": "cablecar",  # Kabinenbahn: gondolas and aerial cable cars
    "H": "chairlift",
    "I": "boat",
    "D": "metro",
    "C": "tram",
    "A": "bus",
    "J": "elevator",  # Aufzug
}
ORDER = list(MODES)

to_wgs84 = Transformer.from_crs("EPSG:2056", "EPSG:4326", always_xy=True)


def modes(code: str) -> str | None:
    """FOT's code ("AC": bus and tram) as our modes, the main one first ("tram,bus"); None if none is known"""
    known = sorted({c for c in code if c in MODES}, key=ORDER.index)
    return ",".join(MODES[c] for c in known) or None


def rows(table: list[dict[str, str]], today: str) -> list[list[object]]:
    """The stops valid today as rows [lon, lat, name, modes], the main modes first (trains on top of buses)"""
    out: list[tuple[int, list[object]]] = []
    for r in table:
        end = r.get("Gueltigkeit_EndeGueltigkeit") or ""
        if r.get("Betriebspunkttyp_Code") not in STOP_TYPES or (end and end < today):
            continue
        served = modes(r.get("Verkehrsmittel_Code") or "")
        if not served or not r.get("E") or not r.get("N"):
            continue
        lon, lat = to_wgs84.transform(float(r["E"]), float(r["N"]))
        rank = list(MODES.values()).index(served.split(",")[0])
        out.append((rank, [round(lon, 5), round(lat, 5), r["Name"].strip(), served]))
    out.sort(key=lambda x: x[0])
    return [row for _, row in out]


def download() -> bytes:
    request = urllib.request.Request(URL, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def table(archive: bytes) -> list[dict[str, str]]:
    with zipfile.ZipFile(io.BytesIO(archive)) as z, z.open("Betriebspunkt.csv") as f:
        return list(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig")))


def write(out: Path) -> None:
    """Write out/stops.json, from FOT's download or, when it fails, the last one"""
    try:
        archive = download()
        table(archive)  # a broken download isn't kept
        RAW.parent.mkdir(parents=True, exist_ok=True)
        RAW.write_bytes(archive)
    except (OSError, zipfile.BadZipFile, KeyError) as e:
        if not RAW.is_file():
            raise
        print(f"Stops: FOT's download failed ({e}), using {RAW.relative_to(ROOT)}", file=sys.stderr)
        archive = RAW.read_bytes()
    stops = rows(table(archive), dt.date.today().strftime("%Y%m%d"))
    out.mkdir(parents=True, exist_ok=True)
    text = json.dumps(stops, ensure_ascii=False, separators=(",", ":"))
    (out / "stops.json").write_text(text, encoding="utf-8")
    print(f"Stops: {len(stops)} -> {(out / 'stops.json').relative_to(ROOT)}")


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
