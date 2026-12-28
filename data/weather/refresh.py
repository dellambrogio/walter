"""The deploy's fog, snow, wind and clouds: made again only when they'd come out different.

Usage: python3 data/weather/refresh.py KEPT_DIR SITE_DIR

KEPT_DIR holds what an earlier deploy made with these same scripts (the Action's cache: a folder per kind), or
nothing. What a script makes depends only on MeteoSwiss's runs, so a kind whose index names the newest ones
is copied as it is; any other is made afresh, into KEPT_DIR too. When that fails the site gets the
kept one, a run or two old, or without one keeps what SITE_DIR has (the Release's). Prints, for the Action, a
::warning:: for each failure; and writes made=true to GITHUB_OUTPUT when KEPT_DIR has something new to keep.
"""

import json
import os
import shutil
import subprocess
import sys
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import fog

KINDS = ("fog", "snow", "wind", "clouds")
SCRIPTS = Path(__file__).parent


def newest(kind: str) -> str | None:
    """The runs the kind's script would use now; None when that can't be told"""
    command = [sys.executable, SCRIPTS / f"{kind}.py", "--newest"]
    asked = subprocess.run(command, stdout=subprocess.PIPE, text=True, check=False)
    return asked.stdout.strip() or None if asked.returncode == 0 else None


def make(kind: str, target: Path) -> bool:
    """Runs the kind's script, which replaces the folder only when all of it worked"""
    return subprocess.run([sys.executable, SCRIPTS / f"{kind}.py", target], check=False).returncode == 0


def kept_runs(folder: Path) -> str | None:
    """The runs a kept folder was made from; None without one, or one that can't be read"""
    try:
        return fog.index_key(json.loads((folder / "index.json").read_text()))
    except (OSError, ValueError, KeyError):
        return None


def refresh(
    kept: Path,
    site: Path,
    newest: Callable[[str], str | None] = newest,
    make: Callable[[str, Path], bool] = make,
) -> list[str]:
    """Puts each kind in the site; the kinds made afresh"""
    made = []
    kept.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor() as pool:  # all at once: each waits for MeteoSwiss's catalogue
        newest_runs = list(pool.map(newest, KINDS))
    for kind, online in zip(KINDS, newest_runs, strict=True):
        folder = kept / kind
        have = kept_runs(folder)
        if have and have == online:
            print(f"{kind}: kept, nothing newer than {have}", flush=True)
        elif make(kind, folder):
            made.append(kind)
        elif have:
            print(f"::warning::{kind}.py failed: the site keeps the last {kind} made, of {have}", flush=True)
        else:
            print(f"::warning::{kind}.py failed: the site keeps the {kind} from the Release", flush=True)
            continue
        shutil.rmtree(site / kind, ignore_errors=True)
        shutil.copytree(folder, site / kind)
    return made


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    fresh = refresh(Path(sys.argv[1]), Path(sys.argv[2]))
    print(f"made afresh: {', '.join(fresh) or 'none'}")
    if fresh and (output := os.environ.get("GITHUB_OUTPUT")):
        with open(output, "a") as f:
            f.write("made=true\n")
