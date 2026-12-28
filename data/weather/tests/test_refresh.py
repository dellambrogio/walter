"""Tests for refresh.py with made-up runs (no download)."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import refresh  # noqa: E402

OLD = {"runs": {"ICON-CH1": "a", "ICON-CH2": "b"}}
NEW = {"runs": {"ICON-CH1": "c", "ICON-CH2": "b"}}


def folder(parent: Path, kind: str, index: dict, mark: str) -> None:
    (parent / kind).mkdir(parents=True)
    (parent / kind / "index.json").write_text(json.dumps(index))
    (parent / kind / f"{mark}.png").write_text("")


def run(tmp_path: Path, online: str | None, works: bool = True) -> tuple[list[str], list[str]]:
    """What was made, and the files the site has for the fog"""
    kept, site = tmp_path / "kept", tmp_path / "site"
    for kind in refresh.KINDS:
        folder(site, kind, OLD, "release")

    def make(kind: str, target: Path) -> bool:
        if works:
            for f in target.glob("*"):
                f.unlink()
            target.mkdir(parents=True, exist_ok=True)
            (target / "index.json").write_text(json.dumps(NEW))
            (target / "fresh.png").write_text("")
        return works

    made = refresh.refresh(kept, site, lambda kind: online, make)
    return made, sorted(f.stem for f in (site / "fog").glob("*.png"))


def keep(tmp_path: Path) -> None:
    for kind in refresh.KINDS:
        folder(tmp_path / "kept", kind, OLD, "kept")


def test_copies_what_is_still_the_newest(tmp_path: Path) -> None:
    keep(tmp_path)
    assert run(tmp_path, "a b") == ([], ["kept"])


def test_makes_it_afresh_for_a_newer_run_or_when_that_is_not_known(tmp_path: Path) -> None:
    for i, online in enumerate(["c b", None]):
        keep(tmp_path / str(i))
        assert run(tmp_path / str(i), online) == (list(refresh.KINDS), ["fresh"])


def test_makes_it_with_nothing_kept(tmp_path: Path) -> None:
    assert run(tmp_path, "a b") == (list(refresh.KINDS), ["fresh"])


def test_falls_back_to_the_kept_one_then_to_the_release(tmp_path: Path) -> None:
    assert run(tmp_path / "none", "c b", works=False) == ([], ["release"])
    keep(tmp_path / "old")
    assert run(tmp_path / "old", "c b", works=False) == ([], ["kept"])


def test_an_index_that_cannot_be_read_counts_as_none(tmp_path: Path) -> None:
    (tmp_path / "index.json").write_text("{")
    assert refresh.kept_runs(tmp_path) is None
