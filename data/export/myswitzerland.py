"""Stage texts and photos from Switzerland Tourism's open data API (MySwitzerland), for the static bundle.

Usage: called by export_static.py; on its own: .venv/bin/python data/export/myswitzerland.py

SchweizMobil pointed us to this API for the Wanderland stages (facets origin:schweiz-mobil, routestypes:hike).
Terms: https://developer.myswitzerland.io/terms-and-conditions/
- texts: CC BY-SA 4.0, naming SchweizMobil and linking back
- photos: each under its own copyright; one without copyright information "may not be used further", so
  only photos with a copyright holder are kept, with that holder as the credit
- the API key may not be passed on: it is read here, at build time, and never goes into the bundle

The key: env MYSWITZERLAND_API_KEY, or the file .secrets/https:/developer.myswitzerland.io (git-ignored).
Writes myswitzerland.json: {stage id: {text, url, image: {url, credit} | null}}; stages with neither are left
out.
"""

import json
import os
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
KEY_FILE = ROOT / ".secrets/https:/developer.myswitzerland.io"
API = "https://opendata.myswitzerland.io/v1/tours/"
PAGE_SIZE = 50  # the API's maximum
USER_AGENT = "Walter/0.1 (hiking map data export)"
EDITORIAL = "for editorial and touristic use /"  # "ST image ...", "Partner image ..."


def api_key() -> str | None:
    key = os.environ.get("MYSWITZERLAND_API_KEY", "").strip()
    if not key and KEY_FILE.is_file():
        key = KEY_FILE.read_text(encoding="utf-8").strip()
    return key or None


def get(params: dict[str, Any], key: str) -> dict[str, Any]:
    url = f"{API}?{urllib.parse.urlencode(params)}"
    request = urllib.request.Request(url, headers={"x-api-key": key, "User-Agent": USER_AGENT})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2**attempt)
    raise AssertionError


def credit(holder: str) -> str:
    """The photo credit: 'ST image for editorial and touristic use / Switzerland Tourism/Jane Doe'
    -> 'Switzerland Tourism / Jane Doe'"""
    text = holder.split(EDITORIAL, 1)[-1].strip()
    if not text or "buy-out" in text.lower():
        return "Switzerland Tourism"
    return " / ".join(part.strip() for part in text.split("/") if part.strip())


def stage_entry(tour: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
    """A tour as (stage id, entry), or None if it isn't a SchweizMobil stage or has nothing to show."""
    stage = (tour.get("switzerlandMobility") or {}).get("stage")
    if not stage:
        return None
    image = next((i for i in tour.get("image") or [] if i.get("copyrightHolder") and i.get("url")), None)
    text = (tour.get("abstract") or "").strip()
    if not text and not image:
        return None
    return stage, {
        "text": text,
        "url": tour.get("url"),
        "image": image and {"url": image["url"], "credit": credit(image["copyrightHolder"])},
    }


def fetch(key: str) -> dict[str, dict[str, Any]]:
    stages: dict[str, dict[str, Any]] = {}
    page = 0
    while True:
        params = {
            "facet.filter": "origin:schweiz-mobil,routestypes:hike",
            "expand": "true",
            "striphtml": "true",
            "lang": "en",
            "hitsPerPage": PAGE_SIZE,
            "page": page,
        }
        body = get(params, key)
        for tour in body["data"]:
            entry = stage_entry(tour)
            if entry and entry[0] not in stages:
                stages[entry[0]] = entry[1]
        page += 1
        if page >= body["meta"]["page"]["totalPages"]:
            return stages


def write(out: Path) -> None:
    """Write out/myswitzerland.json, or skip with a note when there is no API key."""
    key = api_key()
    if not key:
        print("MySwitzerland: no API key (MYSWITZERLAND_API_KEY or .secrets/), skipped", file=sys.stderr)
        return
    stages = fetch(key)
    path = out / "myswitzerland.json"
    path.write_text(json.dumps(stages, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    images = sum(1 for s in stages.values() if s["image"])
    print(f"MySwitzerland: {len(stages)} stages, {images} with a credited photo -> {path.relative_to(ROOT)}")


if __name__ == "__main__":
    write(ROOT / "data/processed/static")
