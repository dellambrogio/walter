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
"""

import json
import re
import sys
from pathlib import Path
from typing import Any, TypedDict

sys.path.insert(0, str(Path(__file__).parent))
from model import Camera  # noqa: E402

KINDS = ("image", "roundshot", "foto-webcam", "panomax", "feratel", "yellow", "youtube", "page")
HEX = re.compile(r"^[0-9a-f]{8,}$", re.I)
ROUNDSHOT_STILL = re.compile(r"^https://([a-z0-9-]+\.roundshot\.com/cams/[0-9a-f]+)/thumbnail$", re.I)
# a list page's small previews of its cameras, often of other places than the page's: not this camera's image
PREVIEW = re.compile(r"thumb|preview", re.I)


class Props(TypedDict):
    id: str
    name: str
    kind: str  # image, roundshot (cam: backend id, or <host>/cams/<number>), or the viewer's kind for a link
    cam: str | None
    image: str | None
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
        return {**base, "kind": "image", "image": image["url"]}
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


def write(cams: list[Camera], path: Path) -> int:
    feats = features(cams)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {"type": "FeatureCollection", "features": feats}, ensure_ascii=False, separators=(",", ":")
        )
    )
    return len(feats)
