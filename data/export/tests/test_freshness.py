"""Tests for the dates of the bundle's data."""

import json
import os
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import freshness  # noqa: E402

DAY = 86400
NOON = 1766487600.0  # 23 December 2025, 12:00 in Switzerland


def file(path: Path, at: float) -> Path:
    path.write_text("x")
    os.utime(path, (at, at))
    return path


def test_the_oldest_file_counts_and_a_missing_one_leaves_it_out(tmp_path: Path) -> None:
    new, old = file(tmp_path / "new", NOON), file(tmp_path / "old", NOON - 2 * DAY)
    files = {"trails": [new, old], "stops": [new, tmp_path / "gone"]}
    assert freshness.freshness(files, tmp_path / "none.db") == {"trails": "2025-12-21"}


def test_only_a_whole_finished_crawl_counts(tmp_path: Path) -> None:
    db = tmp_path / "crawl.db"
    with closing(sqlite3.connect(db)) as conn, conn:
        conn.execute("CREATE TABLE runs (finished REAL, whole INTEGER)")
        rows = [(NOON - DAY, 1), (NOON, 0), (None, 1)]
        conn.executemany("INSERT INTO runs VALUES (?, ?)", rows)
    assert freshness.freshness({}, db) == {"webcams": "2025-12-22"}


def test_a_date_that_cant_be_told_here_is_kept(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    (tmp_path / "freshness.json").write_text('{"stops": "2025-12-01", "trails": "2025-12-01"}')
    monkeypatch.setattr(freshness, "STATIC", tmp_path)
    monkeypatch.setattr(freshness, "CRAWL", tmp_path / "none.db")
    files = {"trails": [file(tmp_path / "new", NOON)], "stops": [tmp_path / "gone"]}
    monkeypatch.setattr(freshness, "FILES", files)
    freshness.main()
    found = json.loads((tmp_path / "freshness.json").read_text())
    assert found == {"stops": "2025-12-01", "trails": "2025-12-23"}
