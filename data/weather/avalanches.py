"""Today's avalanche bulletin (SLF), for the Avalanches layer.

Usage: python3 data/weather/avalanches.py OUT_DIR
       (`just avalanches`: OUT_DIR = data/processed/static/avalanches)
       python3 data/weather/avalanches.py --newest   (the bulletin online now, as index.json's `run`)

The SLF asks that its interfaces don't serve an app's visitors directly, so the deploy puts a copy in the
site: the warning regions with only what the app reads (of ~2.4 MB). CC BY 4.0.

Writes index.json: GeoJSON, with when it was fetched (`retrieved`), when the next bulletin is due
(`nextUpdate`) and `run`, a digest of what it says. An old danger level must never show: the app
(app/src/data_providers/slf/api.ts) asks the SLF itself once the next one is due or the copy is a few hours
old. As the forecasts' scripts, it replaces OUT_DIR only when all of it worked.
"""

import datetime as dt
import hashlib
import json
import shutil
import sys
import tempfile
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
import fog  # noqa: E402

URL = "https://aws.slf.ch/api/bulletin/caaml/en/geojson"
KEPT = ("regions", "validTime", "dangerRatings", "avalancheProblems")  # BulletinFeature in types.ts


def feature(f: dict[str, Any]) -> dict[str, Any]:
    """A warning region with only what the app reads"""
    properties = {k: f["properties"][k] for k in KEPT if f["properties"].get(k) is not None}
    if not properties["regions"]:
        raise ValueError("a region without a name: the SLF's file has changed")
    return {"type": "Feature", "geometry": f["geometry"], "properties": properties}


def bulletin(data: dict[str, Any], now: dt.datetime) -> dict[str, Any]:
    """The copy for the site, from what the SLF sends"""
    if not data["features"]:
        raise ValueError("no regions in the SLF's bulletin")
    features = [feature(f) for f in data["features"]]
    features.sort(key=lambda f: f["properties"]["regions"][0]["regionID"])
    due = [at for f in data["features"] if (at := f["properties"].get("nextUpdate"))]
    next_update = min(due, key=dt.datetime.fromisoformat, default=None)
    said = json.dumps([next_update, features], sort_keys=True)
    return {
        "type": "FeatureCollection",
        "run": hashlib.sha256(said.encode()).hexdigest()[:16],
        "retrieved": now.astimezone(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "nextUpdate": next_update,
        "features": features,
    }


def fetch() -> dict[str, Any]:
    now = dt.datetime.now(dt.UTC)  # before asking: the copy is never taken for newer than it is
    return bulletin(json.loads(fog.request(URL)), now)


def convert(out: Path) -> None:
    data = fetch()
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (out / "index.json").write_text(text + "\n", encoding="utf-8")
    print(
        f"avalanche bulletin: {len(data['features'])} regions, the next one due {data['nextUpdate']}",
        file=sys.stderr,
    )


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    if sys.argv[1] == "--newest":
        print(fetch()["run"])
        return
    target = Path(sys.argv[1])
    target.parent.mkdir(parents=True, exist_ok=True)
    new = Path(tempfile.mkdtemp(prefix=".avalanches-", dir=target.parent))
    try:
        convert(new)
        new.chmod(0o755)
    except Exception:
        shutil.rmtree(new, ignore_errors=True)
        raise
    old = target.with_name(f".{target.name}-old")
    shutil.rmtree(old, ignore_errors=True)
    if target.exists():
        target.replace(old)
    new.replace(target)
    shutil.rmtree(old, ignore_errors=True)


if __name__ == "__main__":
    main()
