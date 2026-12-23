"""Panomax: the list behind the map on panomax.com."""

from typing import Any

from fetch import Getter
from model import Link

from sources.network_list import load, place

URL = "https://api.panomax.com/1.0/maps/panomaxweb"


def cameras(data: Any) -> list[Link]:  # noqa: ANN401 - JSON
    out: list[Link] = []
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
        out.append(link)
    return out


def links(fetcher: Getter) -> list[Link]:
    return cameras(load(fetcher, URL))
