"""What foto_webcam.py and panomax.py share: these networks publish their own list of cameras with a place.
The list is cached a week, and each camera in a box around Switzerland becomes a link to its viewer page. The
visit then classifies it as any other viewer; the merge's border check leaves out the rest.
"""

import json
import sys
from typing import Any

from fetch import WEEK, Getter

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
    r = fetcher.get(url, max_age=WEEK)  # the lists change rarely
    try:
        return json.loads(r["text"] or "")
    except ValueError:
        print(f"networks: {url} gave no JSON ({r.get('error') or r.get('status')})", file=sys.stderr)
        return None
