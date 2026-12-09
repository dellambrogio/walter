"""SchweizMobil's links: the good-to-know entries (arrival, directions, detours) attached to its hiking,
snowshoe and winter hiking routes, and to the stages of the national and regional hiking routes.

The API is the one schweizmobil.ch's map uses (undocumented, read from its JavaScript, Dec 2026):
- routes/<land>/<category>: a land's routes, each with its route-level arrivalIds, directionIds, detourIds;
  lands hike, snowshoe, winterhike (winterhiking is its old name and is refused); categories national,
  regional, local;
- route_or_segment/<land>/<route>/<stage>: a stage, with its own ids (stage 0 is the whole route);
- route_or_segment/<land>/<route>/<stage>.json: its line, a MultiLineString in LV03 (EPSG:21781);
- goodtoknow/<arrivals|directions|detours>/<id,id,…>: the entries, with urlLink and addressUrl.

A link is placed at its route's (or stage's) start: from our bundle's stages.json for the hiking routes (same
level and number), else from the API's line.
"""

import json
import re
import sys
from collections.abc import Iterable, Iterator
from pathlib import Path
from typing import Any, Protocol

sys.path.insert(0, str(Path(__file__).parent))
from fetch import WEEK, Response  # noqa: E402
from model import Link  # noqa: E402

API = "https://schweizmobil.ch/api/4"
LANDS = ("hike", "snowshoe", "winterhike")
CATEGORIES = ("national", "regional", "local")
WITH_STAGES = ("national", "regional")  # their stages have entries of their own
KINDS = {
    "arrival": "arrivals",
    "direction": "directions",
    "detour": "detours",
}  # the route's field → API path
BATCH = 50
STAGES = Path(__file__).resolve().parents[2] / "data" / "processed" / "static" / "stages.json"
HREF = re.compile(r"""https?://[^\s"'<>]+""")

Json = Any


class Getter(Protocol):
    def get(
        self, url: str, referer: str | None = None, max_age: float = ..., body: bool = True
    ) -> Response: ...


class Placed(Protocol):
    def __call__(self, land: str, category: str, route: int, stage: int) -> tuple[float, float] | None: ...


def get_json(fetcher: Getter, path: str) -> Json:
    r = fetcher.get(f"{API}/{path}", max_age=WEEK)
    if r["status"] != 200 or not r["text"]:
        raise RuntimeError(f"SchweizMobil {path}: {r['status']} {r['error'] or ''}")
    return json.loads(r["text"])


def entry_urls(entry: Json) -> list[str]:
    """A good-to-know entry's links: urlLink, addressUrl, then any URL in its text; schweizmobil.ch's own
    left out."""
    found: list[str] = []
    for value in (entry.get("urlLink"), entry.get("addressUrl")):
        if value and isinstance(value, str):
            url = value.strip()
            found.append(url if "://" in url else "https://" + url)
    found += HREF.findall(entry.get("text") or "")
    out: list[str] = []
    for url in found:
        url = url.rstrip(".,;)")
        if (
            url.startswith(("http://", "https://"))
            and url not in out
            and "schweizmobil.ch" not in url
            and "suissemobile.ch" not in url
        ):
            out.append(url)
    return out


class Owner:
    """Where an entry was first met: a route or a stage, and its place."""

    def __init__(self, land: str, route: int, stage: int, place: tuple[float, float] | None) -> None:
        self.land, self.route, self.stage, self.place = land, route, stage, place

    @property
    def ref(self) -> str:
        return f"{self.land}/{self.route}" + (f"/{self.stage}" if self.stage else "")


def owners(fetcher: Getter, place: Placed) -> dict[tuple[str, int], Owner]:
    """Every good-to-know entry (kind, id) of every route and stage, with the first route or stage that has
    it."""
    found: dict[tuple[str, int], Owner] = {}

    def add(item: Json, owner: Owner) -> None:
        for kind in KINDS:
            for id_ in item.get(f"{kind}Ids") or []:
                found.setdefault((kind, int(id_)), owner)

    for land in LANDS:
        for category in CATEGORIES:
            for route in get_json(fetcher, f"routes/{land}/{category}"):
                nr = int(route["routeNumber"])
                add(route, Owner(land, nr, 0, place(land, category, nr, 0)))
                if category in WITH_STAGES:
                    for stage in range(1, int(route.get("stages") or 0) + 1):
                        try:
                            item = get_json(fetcher, f"route_or_segment/{land}/{nr}/{stage}")
                        except (RuntimeError, ValueError) as e:  # a stage the count promises can be missing
                            print(f"  {e}", file=sys.stderr)
                            continue
                        add(item, Owner(land, nr, stage, place(land, category, nr, stage)))
    return found


def entries(fetcher: Getter, ids: Iterable[tuple[str, int]]) -> Iterator[tuple[str, Json]]:
    """The entries, BATCH ids per request."""
    by_kind: dict[str, list[int]] = {}
    for kind, id_ in ids:
        by_kind.setdefault(kind, []).append(id_)
    for kind, all_ids in by_kind.items():
        all_ids.sort()
        for i in range(0, len(all_ids), BATCH):
            batch = ",".join(str(n) for n in all_ids[i : i + BATCH])
            for entry in get_json(fetcher, f"goodtoknow/{KINDS[kind]}/{batch}"):
                yield kind, entry


def to_links(found: dict[tuple[str, int], Owner], kind: str, entry: Json) -> list[Link]:
    owner = found.get((kind, int(entry["id"])))
    if owner is None:
        return []
    lon, lat = owner.place if owner.place else (None, None)
    links: list[Link] = []
    for i, url in enumerate(entry_urls(entry)):
        link: Link = {
            "source": "schweizmobil",
            "ref": f"{owner.ref}/{kind}:{entry['id']}" + (f"/{i}" if i else ""),
            "url": url,
            "name": (entry.get("title") or "").strip() or None,
            "lon": lon,
            "lat": lat,
            "kind": kind,
        }
        if entry.get("urlText"):
            link["note"] = str(entry["urlText"]).strip()
        links.append(link)
    return links


# Places


def bundle_starts(path: Path = STAGES) -> dict[tuple[str, str, int], tuple[float, float]]:
    """Our hiking stages' starts in WGS84, by (level, route number, stage number); stage 0: the route's
    start."""
    from pyproj import Transformer

    to_wgs = Transformer.from_crs(2056, 4326, always_xy=True)
    starts: dict[tuple[str, str, int], tuple[float, float]] = {}
    for s in json.loads(path.read_text()):
        if s["level"] not in CATEGORIES or not s.get("ends"):
            continue
        x, y = s["ends"][0]
        lon, lat = to_wgs.transform(x, y)
        point = (round(lon, 6), round(lat, 6))
        starts[(s["level"], str(s["route_nr"]), int(s["nr"]))] = point
        if int(s["nr"]) <= 1:
            starts.setdefault((s["level"], str(s["route_nr"]), 0), point)
    return starts


def line_start(geometry: Json) -> tuple[float, float] | None:
    """The first point of the API's line (LV03), in WGS84."""
    from pyproj import Transformer

    try:
        x, y = geometry["coordinates"][0][0][:2]
    except (KeyError, IndexError, TypeError):
        return None
    lon, lat = Transformer.from_crs(21781, 4326, always_xy=True).transform(x, y)
    return round(lon, 6), round(lat, 6)


def placer(fetcher: Getter, starts: dict[tuple[str, str, int], tuple[float, float]]) -> Placed:
    def place(land: str, category: str, route: int, stage: int) -> tuple[float, float] | None:
        if land == "hike":
            point = starts.get((category, str(route), stage)) or starts.get((category, str(route), 0))
            if point:
                return point
        try:
            return line_start(get_json(fetcher, f"route_or_segment/{land}/{route}/{stage}.json"))
        except (RuntimeError, ValueError):
            return None

    return place


def links(fetcher: Getter, stages: Path = STAGES) -> list[Link]:
    starts = bundle_starts(stages) if stages.exists() else {}
    found = owners(fetcher, placer(fetcher, starts))
    out: list[Link] = []
    for kind, entry in entries(fetcher, found):
        out += to_links(found, kind, entry)
    return out
