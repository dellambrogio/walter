"""The webcam networks that publish their own list of cameras with a place: foto-webcam.eu (the list its
overview page loads) and Panomax (the map on panomax.com). Each camera becomes a link to its viewer page,
which the visit then classifies as any other viewer. Only those in a box around Switzerland: the merge's
border check leaves out the rest.
"""

import json
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
from model import Link  # noqa: E402
from schweizmobil import Getter  # noqa: E402

FOTO_WEBCAM = "https://www.foto-webcam.eu/webcam/include/metadata.php"
PANOMAX = "https://api.panomax.com/1.0/maps/panomaxweb"
WEEK = 7 * 24 * 3600  # the lists change rarely
# Switzerland with a margin (lon, lat): the border check is merge.in_switzerland's
BOX = (5.9, 45.8, 10.5, 47.85)


def place(lon: Any, lat: Any) -> tuple[float, float] | None:  # noqa: ANN401 - straight from JSON
    """(lon, lat) when both are numbers in the box, else None."""
    if not isinstance(lon, int | float) or not isinstance(lat, int | float):
        return None
    if not (BOX[0] <= lon <= BOX[2] and BOX[1] <= lat <= BOX[3]):
        return None
    return round(float(lon), 6), round(float(lat), 6)


def load(fetcher: Getter, url: str) -> Any:  # noqa: ANN401 - JSON
    r = fetcher.get(url, max_age=WEEK)
    try:
        return json.loads(r["text"] or "")
    except ValueError:
        print(f"networks: {url} gave no JSON ({r.get('error') or r.get('status')})", file=sys.stderr)
        return None


def foto_webcam(data: Any) -> list[Link]:  # noqa: ANN401 - JSON
    links: list[Link] = []
    for cam in (data or {}).get("cams") or []:
        at = place(cam.get("longitude"), cam.get("latitude"))
        if cam.get("offline") or cam.get("hidden") or not cam.get("id") or not at:
            continue
        link: Link = {
            "source": "networks",
            "ref": f"foto-webcam:{cam['id']}",
            "url": f"https://www.foto-webcam.eu/webcam/{cam['id']}/",
            "name": cam.get("title") or cam.get("name") or None,
            "lon": at[0],
            "lat": at[1],
            "kind": "foto-webcam",
        }
        links.append(link)
    return links


def panomax(data: Any) -> list[Link]:  # noqa: ANN401 - JSON
    links: list[Link] = []
    for inst in ((data or {}).get("instances") or {}).values():
        cam = inst.get("cam") or {}
        at = place(cam.get("longitude"), cam.get("latitude"))
        if not inst.get("id") or not at:
            continue
        link: Link = {
            "source": "networks",
            "ref": f"panomax:{inst['id']}",
            "url": f"https://share.panomax.com/{inst['id']}",
            "name": inst.get("name") or cam.get("name") or None,
            "lon": at[0],
            "lat": at[1],
            "kind": "panomax",
        }
        links.append(link)
    return links


def links(fetcher: Getter) -> list[Link]:
    return foto_webcam(load(fetcher, FOTO_WEBCAM)) + panomax(load(fetcher, PANOMAX))
