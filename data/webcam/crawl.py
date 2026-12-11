"""Webcams found by crawling: which links from OpenStreetMap, SchweizMobil, the bundle's places' websites,
the webcam networks' own lists and a hand-kept list lead to a usable webcam image.

Usage: python3 data/webcam/crawl.py [--only osm,schweizmobil,sites,networks,manual] [--refresh] [--out DIR]
       (`just webcams`; DIR defaults to data/processed/webcam)

Writes to DIR: links.jsonl (every candidate link, one per line, with its source), webcams.geojson (one
feature per camera, sources merged, with its verdict and how to get its image) and report.md (the summary);
cache/ keeps the HTTP answers so a re-run doesn't hit every site again (--refresh: ignore it).
See data/webcam/README.md.
"""

import argparse
import datetime as dt
import json
import sys
import time
from collections.abc import Iterable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bundle  # noqa: E402
import classify  # noqa: E402
import merge  # noqa: E402
import networks  # noqa: E402
import report  # noqa: E402
import schweizmobil  # noqa: E402
import sources  # noqa: E402
from classify import Finding, Seen  # noqa: E402
from fetch import Fetcher, by_host  # noqa: E402
from model import SOURCES, Camera, Link, Source  # noqa: E402
from sources import OSM_PBF  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "data" / "processed" / "webcam"
BUNDLE = ROOT / "data" / "processed" / "static" / "webcams.geojson"  # kept by export_static.py


def parse_only(value: str) -> list[Source]:
    names = [n.strip() for n in value.split(",") if n.strip()]
    bad = [n for n in names if n not in SOURCES]
    if bad:
        raise argparse.ArgumentTypeError(f"unknown source {', '.join(bad)} (known: {', '.join(SOURCES)})")
    return [s for s in SOURCES if s in names]


def gather(name: Source, fetcher: Fetcher, limit: int | None) -> list[Link]:
    t = time.monotonic()
    match name:
        case "osm":
            found = sources.osm()
        case "manual":
            found = sources.manual()
        case "sites":
            found = sources.sites(fetcher, limit)
        case "schweizmobil":
            found = schweizmobil.links(fetcher)
        case "networks":
            found = networks.links(fetcher)
    print(f"{name}: {len(found):,} links ({time.monotonic() - t:.0f} s)", flush=True)
    return found


def visit_all(fetcher: Fetcher, links: list[Link], state: dict[str, Seen]) -> dict[str, list[Finding]]:
    """Every link's URL visited once (each host's one after the other, 16 hosts at once)."""
    context: dict[str, list[str]] = {}
    for lk in links:
        context.setdefault(lk["url"], []).extend(str(v) for v in (lk["name"], lk.get("note")) if v)
    urls = list(context)
    done = 0

    def work(url: str) -> list[Finding]:
        nonlocal done
        try:
            found = classify.visit(fetcher, url, " ".join(context[url]), state)
        except Exception as e:  # noqa: BLE001 - one odd page doesn't stop the crawl
            f = classify.finding(url, None, "dead", f"crawler error: {type(e).__name__}: {e}"[:200])
            found = [f]
        done += 1
        if done % 250 == 0:
            print(f"  visited {done:,} of {len(urls):,}", flush=True)
        return found

    return dict(zip(urls, by_host(urls, lambda u: u, work), strict=True))


def write_links(path: Path, links: Iterable[Link]) -> None:
    with path.open("w") as f:
        for link in links:
            f.write(json.dumps(link, ensure_ascii=False) + "\n")


def write_cameras(path: Path, cameras: Iterable[Camera]) -> None:
    features = []
    for cam in cameras:
        props = dict(cam)
        lon, lat = props.pop("lon", None), props.pop("lat", None)
        geometry = {"type": "Point", "coordinates": [lon, lat]} if lon is not None else None
        features.append({"type": "Feature", "geometry": geometry, "properties": props})
    path.write_text(json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False))


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", type=parse_only, default=list(SOURCES), help="sources, comma-separated")
    ap.add_argument("--refresh", action="store_true", help="ignore the cache")
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--sites", type=int, help="scan only the first N sites (a trial)")
    ap.add_argument("--links-only", action="store_true", help="gather the links, visit nothing")
    args = ap.parse_args(argv)
    out: Path = args.out
    out.mkdir(parents=True, exist_ok=True)

    started = time.monotonic()
    fetcher = Fetcher(out / "cache", args.refresh)
    # the sources at once: SchweizMobil's API is one slow host, the site scan many
    with ThreadPoolExecutor(len(args.only)) as pool:
        lists = list(pool.map(lambda name: gather(name, fetcher, args.sites), args.only))
    links = list(sources.dedupe(lk for found in lists for lk in found))
    write_links(out / "links.jsonl", links)
    if args.links_only:
        print(f"{len(links):,} links → {out / 'links.jsonl'}")
        return

    state_path = out / "state.json"
    state: dict[str, Seen] = json.loads(state_path.read_text()) if state_path.exists() else {}
    findings = visit_all(fetcher, links, state)
    state_path.write_text(json.dumps(state))
    cams = merge.cameras(links, findings)
    if OSM_PBF.exists():
        cams, outside = merge.in_switzerland(
            cams, merge.border(OSM_PBF, out / "cache" / "switzerland.geojson")
        )
    else:
        outside = []
        print("no OSM extract: cameras not filtered by the border", file=sys.stderr)
    write_cameras(out / "webcams.geojson", cams)
    if args.only == list(SOURCES) and not args.sites:  # only a whole crawl goes into the app's bundle
        n = bundle.write(cams, BUNDLE)
        print(f"{n:,} cameras for the app → {BUNDLE}")
    minutes = (time.monotonic() - started) / 60
    day = dt.datetime.now(dt.UTC).strftime("%-d %b %Y")
    (out / "report.md").write_text(report.build(day, links, cams, outside, minutes, fetcher.requests))
    print(
        f"{len(links):,} links, {len(cams):,} cameras, {fetcher.requests:,} requests, {minutes:.0f} min",
        f"→ {out}",
    )


if __name__ == "__main__":
    main()
