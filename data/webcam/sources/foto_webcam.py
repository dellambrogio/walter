"""foto-webcam.eu: the list its overview page loads."""

from typing import Any

from fetch import Getter
from model import Link

from sources.network_list import load, place

URL = "https://www.foto-webcam.eu/webcam/include/metadata.php"


def cameras(data: Any) -> list[Link]:  # noqa: ANN401 - JSON
    out: list[Link] = []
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
        out.append(link)
    return out


def links(fetcher: Getter) -> list[Link]:
    return cameras(load(fetcher, URL))
