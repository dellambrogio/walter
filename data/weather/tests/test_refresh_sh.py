"""refresh.sh: the deploy goes on with the forecasts made last when MeteoSwiss is down or too slow"""

import os
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).parents[1] / "refresh.sh"
type Done = subprocess.CompletedProcess[str]


def index(folder: Path, content: str) -> None:
    folder.mkdir(parents=True)
    (folder / "index.json").write_text(content)


@pytest.fixture
def dirs(tmp_path: Path) -> tuple[Path, Path]:
    kept, site = tmp_path / "kept", tmp_path / "site"
    index(kept / "fog", "kept")
    index(kept / "wind", "kept")
    index(site / "fog", "release")
    index(site / "snow", "release")
    (tmp_path / "up").write_text("{}")
    return kept, site


def run(dirs: tuple[Path, Path], catalogue: str, python: str, limit: str = "20m") -> Done:
    """With a stand-in for Python, so that refresh.py itself doesn't run"""
    tmp = dirs[0].parent
    stand_in = tmp / "python"
    stand_in.write_text(f"#!/usr/bin/env bash\n{python}\n")
    stand_in.chmod(0o755)
    settings = {
        "WALTER_CATALOGUE": f"file://{tmp / catalogue}",
        "WALTER_REFRESH_LIMIT": limit,
        "WALTER_WAIT": "0",
        "PYTHON": str(stand_in),
        "GITHUB_OUTPUT": str(tmp / "output"),
    }
    env = {**os.environ, **settings}
    return subprocess.run([SCRIPT, *dirs], env=env, capture_output=True, text=True, check=False)


def forecasts(site: Path) -> dict[str, str]:
    return {f.parent.name: f.read_text() for f in site.glob("*/index.json")}


KEPT = {"fog": "kept", "wind": "kept", "snow": "release"}


def test_uses_those_made_last_when_the_catalogue_is_down(dirs: tuple[Path, Path]) -> None:
    done = run(dirs, "down", "echo refresh.py ran; exit 1")
    assert done.returncode == 0
    assert "refresh.py ran" not in done.stdout
    assert forecasts(dirs[1]) == KEPT
    assert done.stdout.count("::warning::") == 4


def test_uses_those_made_last_when_it_takes_too_long(dirs: tuple[Path, Path]) -> None:
    done = run(dirs, "up", f'mkdir "{dirs[0]}/.fog-half"; sleep 30', limit="1s")
    assert done.returncode == 0
    assert forecasts(dirs[1]) == KEPT
    assert not (dirs[0] / ".fog-half").exists()
    assert (dirs[0].parent / "output").read_text() == "made=true\n"


@pytest.mark.parametrize("status", [0, 1])
def test_leaves_it_to_refresh_py_otherwise(dirs: tuple[Path, Path], status: int) -> None:
    done = run(dirs, "up", f'echo "$@"; exit {status}')
    assert done.returncode == status
    assert done.stdout.split() == [str(SCRIPT.parent / "refresh.py"), *map(str, dirs)]
    assert forecasts(dirs[1]) == {"fog": "release", "snow": "release"}
