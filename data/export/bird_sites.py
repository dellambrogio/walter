"""The summits the map's birds circle (app/src/animations/birdSites.ts), from the bundle's peaks and stages.

The highest peaks near SchweizMobil's stages, spread out: first those at least FAR_KM apart, shown from
further out, then more between them, at least NEAR_KM from any other. Run it again after the peaks or the
stages change:

    .venv/bin/python data/export/bird_sites.py
"""

import json
import math
from collections.abc import Iterable, Sequence
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "data/processed/static"
OUT = ROOT / "app/src/animations/birdSites.ts"
MIN_M = 1200
FAR_KM = 14
NEAR_KM = 6


Peak = Sequence[float]  # lon, lat, height


def km(a: Peak, b: Peak) -> float:
    lat = math.radians((a[1] + b[1]) / 2)
    return math.hypot((a[0] - b[0]) * 111.32 * math.cos(lat), (a[1] - b[1]) * 111.32)


def spread(peaks: Iterable[Peak], gap_km: float, taken: Sequence[Peak] = ()) -> list[Peak]:
    """The highest peaks, each at least gap_km from the others and from those taken."""
    out: list[Peak] = []
    for p in sorted(peaks, key=lambda p: -p[2]):
        if all(km(p, q) >= gap_km for q in (*taken, *out)):
            out.append(p)
    return out


def near_stages(peaks: Iterable[Peak], bboxes: Sequence[Sequence[float]]) -> list[Peak]:
    return [
        p
        for p in peaks
        if any(w - 0.03 < p[0] < e + 0.03 and s - 0.02 < p[1] < n + 0.02 for w, s, e, n in bboxes)
    ]


def main() -> None:
    stages = json.loads((STATIC / "stages.json").read_text())
    bboxes = [
        json.loads(s["bbox"]) if isinstance(s["bbox"], str) else s["bbox"] for s in stages if s.get("bbox")
    ]
    peaks = near_stages([p for p in json.loads((STATIC / "peaks.json").read_text()) if p[2] >= MIN_M], bboxes)
    far = spread(peaks, FAR_KM)
    near = spread(peaks, NEAR_KM, far)

    def rows(sites: Iterable[Peak]) -> str:
        cells = [f"[{lon:.4f}, {lat:.4f}]" for lon, lat, *_ in sites]
        return "\n".join("  " + ", ".join(cells[i : i + 6]) + "," for i in range(0, len(cells), 6))

    OUT.write_text(
        "// Summits the birds circle: made by data/export/bird_sites.py "
        "from OpenStreetMap's peaks near the stages, not by hand\n\n"
        "type Site = readonly [lon: number, lat: number]\n\n"
        f"/** At least {FAR_KM} km apart: shown from further out */\n"
        f"export const FAR_SITES: readonly Site[] = [\n{rows(far)}\n]\n\n"
        f"/** More between them, at least {NEAR_KM} km apart: shown closer up */\n"
        f"export const NEAR_SITES: readonly Site[] = [\n{rows(near)}\n]\n"
    )
    print(f"{len(far)} + {len(near)} summits in {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
