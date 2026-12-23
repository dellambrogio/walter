"""MeteoSwiss's weather cameras, which the app reads from MeteoSwiss itself: here only for their level on the
map (levels.py), worked out together with the crawl's. Read as the app does
(app/src/data_providers/meteoswiss/webcams.ts). It gives no links to visit, so it isn't one of model.SOURCES.
"""

import json
import re
import sys
from pathlib import Path
from typing import Any, TypedDict

from fetch import WEEK, Getter

URL = "https://data.geo.admin.ch/ch.meteoschweiz.messnetz-webcams/ch.meteoschweiz.messnetz-webcams_en.json"
CAM = re.compile(r"backend\.roundshot\.com/cams/([0-9a-f]+)")


class Station(TypedDict):
    id: str
    cam: str
    lon: float
    lat: float


def stations(data: Any) -> list[Station]:  # noqa: ANN401 - JSON
    """The file's cameras that have a Roundshot panorama, as WGS84 points."""
    from pyproj import Transformer

    to_wgs = Transformer.from_crs(2056, 4326, always_xy=True)
    out: list[Station] = []
    for f in (data or {}).get("features") or []:
        cam = CAM.search(f["properties"].get("description") or "")
        if cam:
            lon, lat = to_wgs.transform(*f["geometry"]["coordinates"][:2])
            out.append({"id": f["id"], "cam": cam[1], "lon": round(lon, 5), "lat": round(lat, 5)})
    return out


def load(fetcher: Getter, keep: Path) -> list[Station]:
    """The cameras now, kept in `keep` for bundle.py run alone; when there's no answer, those kept."""
    r = fetcher.get(URL, max_age=WEEK)
    try:
        found = stations(json.loads(r["text"] or ""))
    except ValueError:
        found = []
    if found:
        keep.write_text(json.dumps(found))
        return found
    print(f"meteoswiss: no cameras ({r.get('error') or r.get('status')}), those kept used", file=sys.stderr)
    return kept(keep)


def kept(keep: Path) -> list[Station]:
    return json.loads(keep.read_text()) if keep.exists() else []
