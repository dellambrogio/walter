"""How good the views are along each stage, 0 to 100, for the sorts Panorama and Best for this day.

    just panorama       # under a minute, no network once the terrain model is there

Reads the bundle's stages and peaks and the terrain (view.py); writes the bundle's panorama.json: the score by
stage id. export_static.py runs it too, after the viewpoints.

The view is worked out about every 500 m, as a viewpoint's (score.view_part: how far one sees, the peaks in
sight, how high it stands over the ground around). A stage's score is half its average, half its best part: a
long walk through the valley to a great spot isn't a panorama trail, nor worth nothing. Bare ground: the woods
and houses in the way aren't known.
"""

import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import score as scoring  # noqa: E402
import view as views  # noqa: E402

STATIC = Path(__file__).resolve().parents[2] / "data/processed/static"
EVERY_M = 500.0
BEST = 0.2  # of the way: its best part
THREADS = 6


def points(line: list[list[float]], elevations: list[float]) -> list[tuple[float, float, float | None]]:
    """x, y and height about every EVERY_M along the line, both ends too"""
    way = np.array(line, dtype=float)
    at = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(way, axis=0).T))])
    stops = np.linspace(0, at[-1], max(2, round(at[-1] / EVERY_M) + 1))
    x, y = (np.interp(stops, at, way[:, i]) for i in (0, 1))
    if not elevations:
        return [(float(a), float(b), None) for a, b in zip(x, y, strict=True)]
    heights = np.interp(stops, np.linspace(0, at[-1], len(elevations)), elevations)  # at even steps
    return [(float(a), float(b), float(h)) for a, b, h in zip(x, y, heights, strict=True)]


def score(parts: list[float]) -> int:
    """From the views along the way, each 0 to 1"""
    best = sorted(parts, reverse=True)[: max(1, round(len(parts) * BEST))]
    return round(50 * (sum(parts) / len(parts) + sum(best) / len(best)))


def panorama(stage: dict[str, Any], terrain: views.Terrain, peaks: views.Array) -> int | None:
    """None where the line is missing or leaves the terrain model"""
    if len(stage["line"]) < 2:
        return None
    parts = []
    for x, y, h in points(stage["line"], (stage.get("profile") or {}).get("elevations") or []):
        try:
            parts.append(scoring.view_part(terrain.view(x, y, peaks, h)))
        except ValueError:  # outside the terrain model
            continue
    return score(parts) if parts else None


def write(static: Path = STATIC) -> None:
    named = json.loads((static / "peaks.json").read_text(encoding="utf-8"))
    x, y = views.swiss().transform([p[0] for p in named], [p[1] for p in named])
    peaks = np.column_stack([x, y, [p[2] for p in named]])
    terrain = views.load()

    def one(file: Path) -> tuple[str, int | None]:
        stage = json.loads(file.read_text(encoding="utf-8"))
        return stage["id"], panorama(stage, terrain, peaks)

    with ThreadPoolExecutor(THREADS) as pool:  # numpy works outside Python's lock
        found = {
            id: s for id, s in pool.map(one, sorted((static / "stages").glob("*.json"))) if s is not None
        }
    (static / "panorama.json").write_text(json.dumps(found, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Panorama: {len(found)} stages, half of them over {sorted(found.values())[len(found) // 2]}")


if __name__ == "__main__":
    write()
