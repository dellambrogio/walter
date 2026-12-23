"""The hand-kept list, manual.csv in data/webcam."""

import csv
from pathlib import Path

from model import Link

MANUAL = Path(__file__).resolve().parents[1] / "manual.csv"


def links(path: Path = MANUAL) -> list[Link]:
    """The hand-kept list, if there is one (`url,name,lon,lat,note`; lines starting with # are comments)."""
    out: list[Link] = []
    if not path.exists():
        return out
    with path.open(newline="") as f:
        for i, row in enumerate(csv.DictReader(line for line in f if not line.startswith("#")), start=1):
            lon, lat = row.get("lon") or "", row.get("lat") or ""
            link: Link = {
                "source": "manual",
                "ref": f"manual.csv:{i}",
                "url": row["url"].strip(),
                "name": (row.get("name") or "").strip() or None,
                "lon": float(lon) if lon else None,
                "lat": float(lat) if lat else None,
            }
            if row.get("note"):
                link["note"] = row["note"].strip()
            out.append(link)
    return out
