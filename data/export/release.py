"""The data bundle's GitHub Release, the one named in data/release.txt: get it, check a new one against it.

- `.venv/bin/python data/export/release.py fetch` (`just fetch-data`) puts that Release's bundle in
  data/processed/static/, in place of the one there, whose forecasts it keeps. No GitHub account needed, as
  the repository is public. It refuses to replace a bundle built on this machine: --force does it anyway.
- `... release.py check` (run by `just publish-data`) refuses, before anything is uploaded, when:
  - origin/main has a newer data/release.txt: someone else has published since the last pull;
  - the bundle was fetched from, or published as, another Release than the one in data/release.txt;
  - something in the current Release is missing or much smaller in the bundle, as when the export ran without
    the MySwitzerland key or the timetable. Meant so, or older data on purpose: --force (not for the first).
- `... release.py published TAG ARCHIVE` (run by `just publish-data`) notes that the bundle is that Release.

The bundle's Release is in its `.release` file, which isn't uploaded; `just export-static` makes the bundle
anew, without it. The last Release downloaded is kept in data/raw/release/.
"""

import argparse
import json
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
from collections import Counter
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "data/processed/static"
RELEASE = ROOT / "data/release.txt"
CACHE = ROOT / "data/raw/release"
MARKER = ".release"
URL = "https://github.com/dellambrogio/walter/releases/download/{tag}/walter-data.tar.gz"

# Made afresh by every deploy (data/weather/), with other files and sizes each time
FORECASTS = ("fog", "snow", "wind", "clouds", "forecast", "avalanches", "accidents", "ways")
# Folders of many small files, compared as a whole; the other files one by one
WHOLE = ("stages", "trails", "streets", "winter_trails", "rides")
SMALLER = 0.8  # less than this share of what the Release has is "much smaller"
MIN_BYTES, MIN_VALUES = 1000, 20  # below these, a big change in share says little

Contents = dict[str, Counter[str]]


def measure(files: dict[str, bytes | int]) -> Contents:
    """What there is of each file or folder: its files, bytes and, for GeoJSON (given whole), how many of its
    features have each property, as a lost link hardly changes the size."""
    found: Contents = {}
    for name, content in files.items():
        top = PurePosixPath(name).parts[0]
        if top in FORECASTS or name == MARKER:
            continue
        counts = found.setdefault(f"{top}/" if top in WHOLE else name, Counter())
        counts["files"] += 1
        counts["bytes"] += content if isinstance(content, int) else len(content)
        if not isinstance(content, int):
            for feature in json.loads(content)["features"]:
                properties = feature.get("properties") or {}
                counts.update(f"with {key}" for key, value in properties.items() if value is not None)
    return found


def in_folder(folder: Path) -> Contents:
    return measure(
        {
            p.relative_to(folder).as_posix(): p.read_bytes() if p.suffix == ".geojson" else p.stat().st_size
            for p in folder.rglob("*")
            if p.is_file()
        }
    )


def in_archive(archive: Path) -> Contents:
    files: dict[str, bytes | int] = {}
    with tarfile.open(archive) as tar:
        for member in tar:
            if member.isfile():
                name = PurePosixPath(member.name).as_posix()
                file = tar.extractfile(member) if name.endswith(".geojson") else None
                files[name] = file.read() if file else member.size
    return measure(files)


def losses(old: Contents, new: Contents) -> list[str]:
    """What the new bundle has much less of than the old one, a line each."""
    lines = []
    for name, before in sorted(old.items()):
        if name not in new:
            lines.append(f"{name}: missing")
            continue
        for what, count in before.items():
            least = MIN_BYTES if what == "bytes" else MIN_VALUES
            if count >= least and new[name][what] < SMALLER * count:
                lines.append(f"{name}: {new[name][what]:,} {what}, was {count:,}")
    return lines


def download(tag: str) -> Path:
    """The Release's archive, from data/raw/release/ when it's there."""
    archive = CACHE / f"{tag}.tar.gz"
    if not archive.is_file():
        print(f"Downloading {tag} (~180 MB)…", flush=True)
        CACHE.mkdir(parents=True, exist_ok=True)
        part = archive.with_suffix(".part")
        with urllib.request.urlopen(URL.format(tag=tag), timeout=60) as response, part.open("wb") as out:
            shutil.copyfileobj(response, out)
        if part.stat().st_size != int(response.headers["Content-Length"]):
            sys.exit(f"The download of {tag} was cut short: try again")
        part.replace(archive)
        keep_only(archive)
    return archive


def keep_only(archive: Path) -> None:
    for other in CACHE.glob("*.tar.gz"):
        if other != archive:
            other.unlink()


def marker(static: Path) -> str | None:
    file = static / MARKER
    return file.read_text().strip() if file.is_file() else None


def replace_bundle(static: Path, archive: Path, tag: str) -> None:
    """The archive's bundle in place of the one there, whose forecasts are kept; unpacked beside it first, so
    that a failure leaves the old one whole."""
    static.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".fetch-", dir=static.parent) as tmp:
        new = Path(tmp) / "new"
        with tarfile.open(archive) as tar:
            tar.extractall(new, filter="data")
        (new / MARKER).write_text(f"{tag}\n")
        if static.exists():
            for name in FORECASTS:
                if (static / name).exists():
                    shutil.rmtree(new / name, ignore_errors=True)
                    shutil.copytree(static / name, new / name)
            static.replace(Path(tmp) / "old")
        new.replace(static)


def fetch(force: bool) -> None:
    tag = RELEASE.read_text().strip()
    if (STATIC / "stages.json").exists() and not force:
        here = marker(STATIC)
        if here == tag:
            print(f"The bundle is already {tag} (--force gets it again)")
            return
        if here is None:
            sys.exit(
                "The bundle in data/processed/static was built or unpacked on this machine, and would be "
                "lost: `just fetch-data --force` replaces it"
            )
    replace_bundle(STATIC, download(tag), tag)
    print(f"{tag} -> {STATIC.relative_to(ROOT)}")


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()


def check(force: bool) -> None:
    git("fetch", "--quiet", "origin", "main")
    if git("log", "--oneline", "HEAD..origin/main", "--", "data/release.txt"):
        sys.exit("Someone has published newer data (data/release.txt on origin/main): `git pull` first")
    if force:
        return
    tag = RELEASE.read_text().strip()
    here = marker(STATIC)
    if here not in (None, tag):
        sys.exit(
            f"The bundle comes from {here}, but the current data is {tag}: publishing it would undo what's "
            "new there. `just fetch-data` or `just export-static` first, or `just publish-data --force`"
        )
    if lost := losses(in_archive(download(tag)), in_folder(STATIC)):
        sys.exit(
            f"Much less in the bundle than in {tag}:\n  "
            + "\n  ".join(lost)
            + "\nNothing published. If that's right: `just publish-data --force`"
        )


def published(tag: str, archive: Path) -> None:
    RELEASE.write_text(f"{tag}\n")
    (STATIC / MARKER).write_text(f"{tag}\n")
    CACHE.mkdir(parents=True, exist_ok=True)
    kept = CACHE / f"{tag}.tar.gz"
    shutil.move(archive, kept)
    keep_only(kept)


def main() -> None:
    parser = argparse.ArgumentParser(description="Get the data bundle's Release, or check a new bundle")
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("fetch", "check"):
        commands.add_parser(name).add_argument("--force", action="store_true")
    done = commands.add_parser("published")
    done.add_argument("tag")
    done.add_argument("archive", type=Path)
    args = parser.parse_args()
    if args.command == "fetch":
        fetch(args.force)
    elif args.command == "check":
        check(args.force)
    else:
        published(args.tag, args.archive)


if __name__ == "__main__":
    main()
