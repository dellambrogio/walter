"""What the Android app keeps of the site: everything but the forecasts, which each deploy makes afresh.

    python android/site_files_for_app.py list app/dist
        the deploy: dist/android/version.txt and files.txt, which the app reads to find what's new (Site.java)
    python android/site_files_for_app.py pack <web> <data> <out>
        `just android`: the same files, packed for the APK

files.txt: `<commit time> <commit>`, then a line per file: `<hash> <size> <path>`. version.txt: its first one.
pack.txt: a line per different file: `<hash> <offset> <length> <1 when gzipped>`, its place in site.pack. One
file, as Android's build unpacks and renames .gz assets, and is slow with 40,000 of them.
"""

import gzip
import hashlib
import subprocess
import sys
from collections.abc import Iterator
from pathlib import Path

# made by each deploy (.github/workflows/deploy.yml): always from the site, not kept in the app
LIVE = {"fog", "snow", "wind", "clouds", "forecast", "avalanches", "accidents", "ways"}


def site_files(web: Path, data: Path) -> Iterator[tuple[str, Path]]:
    """Each file the app keeps, with its path on the site"""
    if (data / "personal").exists():
        sys.exit(f"{data / 'personal'}: personal data must never be in the app")
    for path in sorted(web.rglob("*")):
        name = path.relative_to(web).as_posix()
        if path.is_file() and not name.startswith(("data/", "android/")):
            yield name, path
    for path in sorted(data.rglob("*")):
        parts = path.relative_to(data).parts
        if path.is_file() and parts[0] not in LIVE and not parts[0].startswith("."):
            yield "/".join(("data", *parts)), path


def digest(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def version() -> str:
    """The commit's time and name: the app updates to a later one only, so not at each forecast's deploy"""
    git = ["git", "log", "-1", "--format=%ct %h"]
    return subprocess.run(
        git, cwd=Path(__file__).parent, check=True, capture_output=True, text=True
    ).stdout.strip()


def write_list(out: Path, lines: list[str], what: str) -> None:
    (out / "files.txt").write_text("\n".join([what, *lines]) + "\n")


def list_site(dist: Path, what: str) -> None:
    lines = []
    for name, path in site_files(dist, dist / "data"):
        content = path.read_bytes()
        lines.append(f"{digest(content)} {len(content)} {name}")
    out = dist / "android"
    out.mkdir(exist_ok=True)
    write_list(out, lines, what)
    (out / "version.txt").write_text(what + "\n")


def pack_site(web: Path, data: Path, out: Path, what: str) -> None:
    out.mkdir(parents=True, exist_ok=True)
    lines, places = [], {}
    offset = 0
    with (out / "site.pack").open("wb") as pack:
        for name, path in site_files(web, data):
            content = path.read_bytes()
            key = digest(content)
            lines.append(f"{key} {len(content)} {name}")
            if key in places:
                continue
            # as is when gzip gains little, and the map's tile files always: they're read in parts
            small = content if name.endswith((".gz", ".pmtiles")) else gzip.compress(content, mtime=0)
            zipped = len(small) < 0.9 * len(content)
            stored = small if zipped else content
            pack.write(stored)
            places[key] = f"{key} {offset} {len(stored)} {int(zipped)}"
            offset += len(stored)
    write_list(out, lines, what)
    (out / "pack.txt").write_text("\n".join(places.values()) + "\n")
    print(f"{len(lines)} files in the app, {offset / 1e6:.0f} MB")


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["list", dist]:
            list_site(Path(dist), version())
        case ["pack", web, data, out]:
            pack_site(Path(web), Path(data), Path(out), version())
        case _:
            sys.exit(__doc__)
