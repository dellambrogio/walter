"""Tests for the dates of the bundle's data."""

import os
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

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
