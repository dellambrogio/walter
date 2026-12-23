"""Webcams found by crawling: which links from OpenStreetMap, SchweizMobil, the bundle's places' websites,
the webcam networks' own lists and a hand-kept list lead to a usable webcam image.

Usage: python3 data/webcam/crawl.py [--only osm,schweizmobil,sites,networks,manual] [--refresh] [--out DIR]
       (`just webcams`; DIR defaults to this folder, data/webcam)

Writes to DIR/results: links.jsonl (every candidate link, one per line, with its source), webcams.geojson
(one feature per camera, sources merged, with its verdict and how to get its image) and report.md (the
summary). DIR/raw keeps the crawl itself (store.py: a SQLite database and the pages' text), so a re-run
doesn't hit every site again (--refresh: ignore it) and one that was stopped goes on.
See data/webcam/README.md.
"""

import argparse
import datetime as dt
import json
import signal
import sys
import time
from collections.abc import Iterable, MutableMapping
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bundle  # noqa: E402
import classify  # noqa: E402
import merge  # noqa: E402
import places  # noqa: E402
import report  # noqa: E402
import sources  # noqa: E402
import workers  # noqa: E402
from classify import Finding, Seen  # noqa: E402
from fetch import Fetcher, Stopped, by_host  # noqa: E402
from model import SOURCES, Camera, Link, Source  # noqa: E402
from sources import foto_webcam, manual, meteoswiss, osm, panomax, schweizmobil, sites  # noqa: E402
from store import Busy, Store  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
BUNDLE = ROOT / "data" / "processed" / "static" / "webcams.geojson"  # kept by export_static.py


def parse_only(value: str) -> list[Source]:
    names = [n.strip() for n in value.split(",") if n.strip()]
    bad = [n for n in names if n not in SOURCES]
    if bad:
        raise argparse.ArgumentTypeError(f"unknown source {', '.join(bad)} (known: {', '.join(SOURCES)})")
    return [s for s in SOURCES if s in names]


def gather(name: Source, fetcher: Fetcher, store: Store, limit: int | None) -> list[Link]:
    t = time.monotonic()
    match name:
        case "osm":
            found = osm.links(keep=store.folder / "osm.json")
        case "manual":
            found = manual.links()
        case "sites":
            found = sites.links(fetcher, limit, store=store)
        case "schweizmobil":
            found = schweizmobil.links(fetcher)
        case "networks":
            found = foto_webcam.links(fetcher) + panomax.links(fetcher)
    print(f"{name}: {len(found):,} links ({time.monotonic() - t:.0f} s)", flush=True)
    return found


def visit_all(
    fetcher: Fetcher, links: list[Link], state: MutableMapping[str, Seen]
) -> dict[str, list[Finding]]:
    """Every link's URL visited once (each host's one after the other, many hosts at once: by_host)."""
    context: dict[str, list[str]] = {}
    for lk in links:
        context.setdefault(lk["url"], []).extend(str(v) for v in (lk["name"], lk.get("note")) if v)
    urls = list(context)
    done, started = 0, time.monotonic()

    def work(url: str) -> list[Finding]:
        nonlocal done
        try:
            found = classify.visit(fetcher, url, " ".join(context[url]), state)
        except Exception as e:  # noqa: BLE001 - one odd page doesn't stop the crawl
            f = classify.finding(url, None, "dead", f"crawler error: {type(e).__name__}: {e}"[:200])
            found = [f]
        done += 1
        if done % 250 == 0:
            print(f"  visited {done:,} of {len(urls):,} ({time.monotonic() - started:.0f} s)", flush=True)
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
    ap.add_argument("--refresh", action="store_true", help="ignore the answers kept")
    ap.add_argument("--out", type=Path, default=OUT, help="where raw/ and results/ go")
    ap.add_argument("--sites", type=int, help="scan only the first N sites (a trial)")
    ap.add_argument("--links-only", action="store_true", help="gather the links, visit nothing")
    args = ap.parse_args(argv)
    try:
        store = Store(args.out / "raw")
    except Busy as e:
        sys.exit(str(e))
    try:
        with workers.pool():
            crawl(args, store)
    except (KeyboardInterrupt, Stopped):
        sys.exit("stopped: the next run goes on from here")
    finally:
        store.close()


def crawl(args: argparse.Namespace, store: Store) -> None:
    results: Path = args.out / "results"
    results.mkdir(parents=True, exist_ok=True)
    started = time.monotonic()
    whole = args.only == list(SOURCES) and args.sites is None and not args.links_only
    store.start(whole, " ".join(sys.argv[1:]))
    fetcher = Fetcher(store, args.refresh)

    def stop(*_: object) -> None:
        signal.signal(signal.SIGINT, signal.default_int_handler)
        fetcher.stopped.set()  # the threads first: leaving their pools waits for them
        print("stopping (the requests under way end first)", file=sys.stderr, flush=True)
        raise KeyboardInterrupt

    signal.signal(signal.SIGINT, stop)
    # the sources at once: SchweizMobil's API is one slow host, the site scan many
    with ThreadPoolExecutor(len(args.only)) as pool:
        lists = list(pool.map(lambda name: gather(name, fetcher, store, args.sites), args.only))
    links = list(sources.dedupe(lk for found in lists for lk in found))
    store.save_links(links)
    write_links(results / "links.jsonl", links)
    if args.links_only:
        store.finish(fetcher.requests, len(links), 0)
        print(f"{len(links):,} links → {results / 'links.jsonl'}")
        return

    findings = visit_all(fetcher, links, store.images)
    print(f"{places.locate(fetcher, findings):,} Roundshots placed by their own settings", flush=True)
    store.save_findings(findings)
    cams = merge.cameras(links, findings)
    if osm.PBF.exists():
        cams, outside = merge.in_switzerland(
            cams, merge.border(osm.PBF, args.out / "raw" / "switzerland.geojson")
        )
    else:
        outside = []
        print("no OSM extract: cameras not filtered by the border", file=sys.stderr)
    write_cameras(results / "webcams.geojson", cams)
    # only a whole crawl, in its usual place, goes into the app's bundle
    if whole and args.out.resolve() == OUT:
        n = bundle.write(cams, meteoswiss.load(fetcher, args.out / "raw" / "meteoswiss.json"), BUNDLE)
        print(f"{n:,} cameras for the app → {BUNDLE}")
    if fetcher.refused:
        print(
            f"warning: this machine's proxy refused {len(fetcher.refused):,} hosts, their cameras are out: "
            + ", ".join(sorted(fetcher.refused)[:5]),
            file=sys.stderr,
        )
    minutes = (time.monotonic() - started) / 60
    day = dt.datetime.now(dt.UTC).strftime("%-d %b %Y")
    before = store.verdicts_before() if whole else {}
    text = report.build(day, links, cams, outside, minutes, fetcher.requests)
    (results / "report.md").write_text(text + "\n".join(report.changes(before, findings)))
    store.finish(fetcher.requests, len(links), len(cams))
    if whole:
        store.prune()
    print(
        f"{len(links):,} links, {len(cams):,} cameras, {fetcher.requests:,} requests, {minutes:.0f} min",
        f"→ {results}",
    )


if __name__ == "__main__":
    main()
