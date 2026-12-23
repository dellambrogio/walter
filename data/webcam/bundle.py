"""The crawl's cameras for the app: webcams.geojson in the static bundle, next to MeteoSwiss's cameras (which
the app reads from MeteoSwiss itself, so theirs are left out here).

Only what the app can use, one camera per page (a resort's page with 16 Roundshots would put 16 markers on
its lift's point) and per place:
- kind `image`: a live image (verdict image, the same URL each time, https, shown from another site: hotlink
  ok), or a foto-webcam.eu camera's still;
- kind `roundshot`: a Roundshot whose latest panorama is known: by its backend id, as MeteoSwiss's, or under
  its customer's name (`cam` example.roundshot.com/cams/1969);
- other viewers (feratel, panomax, youtube, yellow, a Roundshot page without a picture), live images whose URL
  changes or that the app can't show (http, refused to another site, a list's preview): links only, `image`
  and `cam` null.
Their order of preference, when a page or a place has several: as in KINDS.

Each with the zoom the map shows it from, `level`, and its `rank`, 0 the best (levels.py); MeteoSwiss's have
theirs next to the features, in `meteoswiss`: {station id: [level, rank]}.

`python3 data/webcam/bundle.py` writes it again from the last whole crawl's results, asking no site anything.
"""

import json
import re
import sys
from pathlib import Path
from typing import Any, TypedDict

sys.path.insert(0, str(Path(__file__).parent))
import levels  # noqa: E402
from model import Camera  # noqa: E402
from sources.meteoswiss import Station, kept  # noqa: E402
from tourism import Tourism  # noqa: E402

KINDS = ("image", "roundshot", "foto-webcam", "panomax", "feratel", "yellow", "youtube", "page")
HEX = re.compile(r"^[0-9a-f]{8,}$", re.I)
FOTO_WEBCAM_WIDTH = 1920  # its stills' (viewers.py)
ROUNDSHOT_STILL = re.compile(r"^https://([a-z0-9-]+\.roundshot\.com/cams/[0-9a-f]+)/thumbnail$", re.I)
# a list page's small previews of its cameras, often of other places than the page's: not this camera's image
PREVIEW = re.compile(r"thumb|preview", re.I)


class Props(TypedDict):
    id: str
    name: str
    kind: str  # image, roundshot (cam: backend id, or <host>/cams/<number>), or the viewer's kind for a link
    cam: str | None
    image: str | None
    width: int | None  # the image's, in pixels, when known: for its level, not in the file
    page: str  # where a click leads: the camera's page or viewer
    host: str  # whose camera it is, for the credit


def entry(c: Camera) -> Props | None:
    """The camera as the app shows it, or None when it has nothing to show or link."""
    name = c["name"] or c["host"].removeprefix("www.")
    base: Props = {
        "id": c["id"],
        "name": name,
        "kind": "page",
        "cam": None,
        "image": None,
        "width": None,
        "page": c["page"],
        "host": c["host"],
    }
    image, viewer = c["image"], c["viewer"]
    if (
        c["verdict"] == "image"
        and image
        and image["url"].startswith("https://")
        and image["hotlink"] == "ok"
        and not PREVIEW.search(image["url"])
    ):
        return {**base, "kind": "image", "image": image["url"], "width": image["width"]}
    if c["verdict"] in ("image", "image-changing"):
        return base  # an image the app can't show (http, refused, its URL changing): its page, as a link
    if c["verdict"] == "viewer" and viewer and not c.get("meteoswiss"):
        kind, vid = viewer["kind"], viewer["id"]
        if kind == "roundshot" and HEX.match(vid):
            return {**base, "kind": "roundshot", "cam": vid.lower()}
        if kind == "roundshot" and (still := ROUNDSHOT_STILL.match(viewer["still"] or "")):
            page = c["page"] if "/cams/" in vid else f"https://{vid}/"
            return {**base, "kind": "roundshot", "cam": still[1], "page": page}
        if kind == "foto-webcam" and viewer["still"]:
            return {
                **base,
                "kind": "image",
                "image": viewer["still"],
                "width": FOTO_WEBCAM_WIDTH,
                "page": f"https://www.foto-webcam.eu/webcam/{vid}/",
            }
        if kind == "roundshot":
            return {**base, "kind": "roundshot-page", "page": f"https://{vid}/"}
        if kind == "youtube":
            return {**base, "kind": "youtube", "page": f"https://www.youtube.com/watch?v={vid}"}
        return {**base, "kind": kind}
    return None


def rank(p: Props) -> int:
    kind = "roundshot" if p["kind"] == "roundshot-page" else p["kind"]
    return KINDS.index(kind) if kind in KINDS else len(KINDS)


def features(cams: list[Camera]) -> list[dict[str, Any]]:
    """The app's cameras: placed ones only, the best per page and per point."""
    best: dict[str, tuple[Props, tuple[float, float]]] = {}
    for c in cams:
        p = entry(c)
        if p is None or "lon" not in c:
            continue
        key = c["page"].split("#")[0].rstrip("/")
        if key not in best or rank(p) < rank(best[key][0]):
            best[key] = (p, (c["lon"], c["lat"]))
    at: dict[tuple[float, float], Props] = {}
    for p, point in best.values():
        point = (round(point[0], 5), round(point[1], 5))
        if point not in at or rank(p) < rank(at[point]):
            at[point] = p
    return [
        {"type": "Feature", "geometry": {"type": "Point", "coordinates": list(point)}, "properties": p}
        for point, p in at.items()
    ]


def with_levels(feats: list[dict[str, Any]], meteo: list[Station], places: Tourism) -> dict[str, list[int]]:
    """Gives each feature its level and rank; MeteoSwiss's by station. A crawled camera MeteoSwiss has too
    isn't on the map (mergeWebcams, app/src/layers/webcams.ts), so it takes no room from the others."""
    theirs = {s["cam"] for s in meteo}
    ours = [f for f in feats if f["properties"]["cam"] not in theirs]
    candidates = [
        levels.Candidate(
            s["lon"], s["lat"], levels.quality(s["cam"], None, None), places.at(s["lon"], s["lat"])
        )
        for s in meteo
    ]
    for f in ours:
        p, (lon, lat) = f["properties"], f["geometry"]["coordinates"]
        q = levels.quality(p["cam"], p["image"], p["width"])
        candidates.append(levels.Candidate(lon, lat, q, places.at(lon, lat)))
    found = levels.levels(candidates)
    for f in feats:
        del f["properties"]["width"]
        f["properties"].update(level=levels.ALL_LEVEL, rank=len(candidates))
    for f, (level, rank) in zip(ours, found[len(meteo) :], strict=True):
        f["properties"].update(level=level, rank=rank)
    return {s["id"]: list(at) for s, at in zip(meteo, found, strict=False)}


def write(cams: list[Camera], meteo: list[Station], path: Path) -> int:
    feats = features(cams)
    theirs = with_levels(feats, meteo, Tourism(path.parent))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {"type": "FeatureCollection", "meteoswiss": theirs, "features": feats},
            ensure_ascii=False,
            separators=(",", ":"),
        )
    )
    return len(feats)


def main() -> None:
    here = Path(__file__).resolve().parent
    out = here.parents[1] / "data" / "processed" / "static" / "webcams.geojson"
    cams: list[Any] = []
    for f in json.loads((here / "results" / "webcams.geojson").read_text())["features"]:
        lon, lat = f["geometry"]["coordinates"] if f["geometry"] else (None, None)
        cams.append(f["properties"] if lon is None else {**f["properties"], "lon": lon, "lat": lat})
    print(f"{write(cams, kept(here / 'raw' / 'meteoswiss.json'), out):,} cameras for the app → {out}")


if __name__ == "__main__":
    main()
