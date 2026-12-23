"""What the webcam crawler keeps between runs: a SQLite database and the pages' text, in one folder (raw/).

- crawl.db (WAL; its tables are in SCHEMA below): the runs, every request sent, the last answer of each URL,
  the images as last seen, when each site is due again, the links and what visiting them found, per run;
- pages/ab/<sha256>.gz: the text of the answers, gzipped, each text once (the database has the hash);
- lock: held while a crawl runs, so that two don't share the folder.

One connection, shared by the crawler's threads behind a lock: a write takes far less than a request's wait.
Every write is committed at once, so a crawl that is stopped goes on from where it was at the next run.
"""

import fcntl
import gzip
import hashlib
import json
import sqlite3
import threading
import time
from collections.abc import Iterable, Iterator, MutableMapping
from pathlib import Path
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from classify import Finding, Seen
    from fetch import Response
    from model import Link

DAY = 24 * 3600.0
MIN_INTERVAL = DAY  # between two scans of a site: halved when its webcam links changed, doubled when not
MAX_INTERVAL = 30 * DAY
KEEP = 60 * DAY  # an answer not renewed for longer is dropped

SCHEMA = """
CREATE TABLE IF NOT EXISTS runs (
    id INTEGER PRIMARY KEY, started REAL NOT NULL, finished REAL,
    whole INTEGER NOT NULL,           -- 1: every source, every site
    args TEXT NOT NULL, requests INTEGER, links INTEGER, cameras INTEGER
);
-- every request sent, append-only
CREATE TABLE IF NOT EXISTS fetches (
    id INTEGER PRIMARY KEY, run INTEGER, at REAL NOT NULL, host TEXT NOT NULL, url TEXT NOT NULL,
    status INTEGER, bytes INTEGER, ms INTEGER, error TEXT
);
CREATE INDEX IF NOT EXISTS fetches_host ON fetches (host, at);
-- the last answer of each URL; variant: how it was asked (a Referer, headers only, a second load)
CREATE TABLE IF NOT EXISTS answers (
    url TEXT NOT NULL, variant TEXT NOT NULL, final_url TEXT NOT NULL, status INTEGER,
    headers TEXT NOT NULL, page TEXT,  -- the text's sha256: pages/<its first two letters>/<it>.gz
    image TEXT, error TEXT, fetched REAL NOT NULL, PRIMARY KEY (url, variant)
) WITHOUT ROWID;
-- an image as last seen, for the next run's hash check
CREATE TABLE IF NOT EXISTS images (
    url TEXT PRIMARY KEY, sha256 TEXT NOT NULL, fetched REAL NOT NULL, updated REAL, renewed INTEGER,
    note TEXT, every_min INTEGER
) WITHOUT ROWID;
-- a place's website: what its scan gave (a hash of its webcam links) and how long that holds
CREATE TABLE IF NOT EXISTS sites (
    url TEXT PRIMARY KEY, scanned REAL NOT NULL, found TEXT NOT NULL, links INTEGER NOT NULL,
    interval REAL NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS links (
    source TEXT NOT NULL, ref TEXT NOT NULL, url TEXT NOT NULL, name TEXT, lon REAL, lat REAL, kind TEXT,
    note TEXT, found_on TEXT, first_run INTEGER NOT NULL, last_run INTEGER NOT NULL,
    PRIMARY KEY (source, ref, url)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS findings (
    run INTEGER NOT NULL, url TEXT NOT NULL, n INTEGER NOT NULL, verdict TEXT NOT NULL, page TEXT NOT NULL,
    status INTEGER, image TEXT, viewer TEXT, note TEXT, checked TEXT NOT NULL, PRIMARY KEY (run, url, n)
) WITHOUT ROWID;
"""


class Busy(RuntimeError):
    """Another crawl is using the folder."""


class Store:
    def __init__(self, folder: Path) -> None:
        self.folder = folder
        self.pages = folder / "pages"
        self.pages.mkdir(parents=True, exist_ok=True)
        self._held = (folder / "lock").open("w")
        try:
            fcntl.flock(self._held, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            self._held.close()
            raise Busy(f"another crawl is using {folder}") from None
        self._lock = threading.Lock()
        self.db = sqlite3.connect(folder / "crawl.db", check_same_thread=False, autocommit=True)
        self.db.execute("PRAGMA journal_mode = WAL")
        self.db.execute("PRAGMA synchronous = NORMAL")
        self.db.executescript(SCHEMA)
        self.run: int | None = None
        self.images = Images(self)

    def close(self) -> None:
        with self._lock:
            self.db.close()
        self._held.close()

    def rows(self, sql: str, args: Iterable[Any] = ()) -> list[tuple[Any, ...]]:
        with self._lock:
            return self.db.execute(sql, tuple(args)).fetchall()

    def many(self, sql: str, rows: Iterable[tuple[Any, ...]]) -> None:
        """One statement for many rows, all or none."""
        with self._lock:
            self.db.execute("BEGIN")
            try:
                self.db.executemany(sql, rows)
            except BaseException:
                self.db.execute("ROLLBACK")
                raise
            self.db.execute("COMMIT")

    # Runs

    def start(self, whole: bool, args: str) -> int:
        found = self.rows(
            "INSERT INTO runs (started, whole, args) VALUES (?, ?, ?) RETURNING id",
            (time.time(), whole, args),
        )
        self.run = int(found[0][0])
        return self.run

    def finish(self, requests: int, links: int, cameras: int) -> None:
        self.rows(
            "UPDATE runs SET finished = ?, requests = ?, links = ?, cameras = ? WHERE id = ?",
            (time.time(), requests, links, cameras, self.run),
        )

    def log(self, host: str, url: str, status: int | None, size: int, ms: int, error: str | None) -> None:
        self.rows(
            "INSERT INTO fetches (run, at, host, url, status, bytes, ms, error) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (self.run, time.time(), host, url, status, size, ms, error),
        )

    # Answers

    def _page(self, sha: str) -> Path:
        return self.pages / sha[:2] / f"{sha}.gz"

    def answer(self, url: str, variant: str) -> "Response | None":
        """The last answer kept, however old."""
        found = self.rows(
            "SELECT final_url, status, headers, page, image, error, fetched FROM answers "
            "WHERE url = ? AND variant = ?",
            (url, variant),
        )
        if not found:
            return None
        final_url, status, headers, page, image, error, fetched = found[0]
        text = None
        if page is not None:
            try:
                text = gzip.decompress(self._page(page).read_bytes()).decode()
            except (OSError, EOFError, ValueError):  # its file is gone or broken: ask again
                return None
        return {
            "url": url,
            "final_url": final_url,
            "status": status,
            "headers": json.loads(headers),
            "text": text,
            "image": json.loads(image) if image else None,
            "error": error,
            "fetched": fetched,
            "from_cache": True,
        }

    def keep(self, variant: str, r: "Response") -> None:
        sha = None
        if r["text"] is not None:
            raw = r["text"].encode("utf-8", errors="replace")
            sha = hashlib.sha256(raw).hexdigest()
            path = self._page(sha)
            if not path.exists():
                path.parent.mkdir(exist_ok=True)
                tmp = path.with_suffix(f".{threading.get_ident()}.tmp")
                tmp.write_bytes(gzip.compress(raw, 6))
                tmp.replace(path)
        self.rows(
            "INSERT OR REPLACE INTO answers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                r["url"],
                variant,
                r["final_url"],
                r["status"],
                json.dumps(r["headers"], ensure_ascii=False),
                sha,
                json.dumps(r["image"]) if r["image"] else None,
                r["error"],
                r["fetched"],
            ),
        )

    def prune(self) -> int:
        """Drop the answers older than KEEP and the pages no answer has any more; how many pages went."""
        self.rows("DELETE FROM answers WHERE fetched < ?", (time.time() - KEEP,))
        used = {sha for (sha,) in self.rows("SELECT DISTINCT page FROM answers WHERE page IS NOT NULL")}
        gone = 0
        for path in self.pages.glob("*/*"):
            if path.suffix == ".tmp" or path.stem not in used:
                path.unlink()
                gone += 1
        return gone

    # Sites: when each is due again

    def interval(self, url: str) -> float:
        """How long the last scan of a site holds."""
        found = self.rows("SELECT interval FROM sites WHERE url = ?", (url,))
        return found[0][0] if found else MIN_INTERVAL

    def scanned(self, url: str, found: list[str], at: float) -> None:
        """A site was read anew, with these webcam links: unchanged since the last time, it's due again after
        twice as long, else after half as long (MIN_INTERVAL to MAX_INTERVAL)."""
        sha = hashlib.sha256("\n".join(sorted(found)).encode()).hexdigest()
        before = self.rows("SELECT found, interval, scanned FROM sites WHERE url = ?", (url,))
        interval = MIN_INTERVAL
        if before:
            if before[0][2] == at:  # the same reading
                return
            factor = 2.0 if before[0][0] == sha else 0.5
            interval = min(MAX_INTERVAL, max(MIN_INTERVAL, before[0][1] * factor))
        self.rows("INSERT OR REPLACE INTO sites VALUES (?, ?, ?, ?, ?)", (url, at, sha, len(found), interval))

    # What a run found

    def save_links(self, links: "Iterable[Link]") -> None:
        self.many(
            "INSERT INTO links VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET "
            "name = excluded.name, lon = excluded.lon, lat = excluded.lat, kind = excluded.kind, "
            "note = excluded.note, found_on = excluded.found_on, last_run = excluded.last_run",
            [
                (
                    *(lk["source"], lk["ref"], lk["url"], lk["name"], lk["lon"], lk["lat"]),
                    *(
                        lk.get("kind") or lk.get("tag"),
                        lk.get("note"),
                        lk.get("found_on"),
                        self.run,
                        self.run,
                    ),
                )
                for lk in links
            ],
        )

    def save_findings(self, findings: "dict[str, list[Finding]]") -> None:
        self.many(
            "INSERT OR REPLACE INTO findings VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (
                    *(self.run, url, n, f["verdict"], f["page"], f["status"]),
                    json.dumps(f["image"]) if f["image"] else None,
                    json.dumps(f["viewer"]) if f["viewer"] else None,
                    *(f["note"], f["checked"]),
                )
                for url, found in findings.items()
                for n, f in enumerate(found)
            ],
        )

    def verdicts_before(self) -> dict[str, set[str]]:
        """Each link's verdicts in the last finished whole run before this one; empty when there is none."""
        rows = self.rows(
            "SELECT url, verdict FROM findings WHERE run = "
            "(SELECT max(id) FROM runs WHERE whole AND finished IS NOT NULL AND id < ?)",
            (self.run or 0,),
        )
        out: dict[str, set[str]] = {}
        for url, verdict in rows:
            out.setdefault(url, set()).add(verdict)
        return out


class Images(MutableMapping[str, "Seen"]):
    """The images as last seen, by URL, read from and written to the database."""

    def __init__(self, store: Store) -> None:
        self.store = store

    def __getitem__(self, url: str) -> "Seen":
        found = self.store.rows(
            "SELECT sha256, fetched, updated, renewed, note, every_min FROM images WHERE url = ?", (url,)
        )
        if not found:
            raise KeyError(url)
        sha, fetched, updated, renewed, note, every = found[0]
        return {
            "sha256": sha,
            "fetched": fetched,
            "updated": updated,
            "renewed": None if renewed is None else bool(renewed),
            "note": note,
            "every_min": every,
        }

    def __setitem__(self, url: str, s: "Seen") -> None:
        self.store.rows(
            "INSERT OR REPLACE INTO images VALUES (?, ?, ?, ?, ?, ?, ?)",
            (url, s["sha256"], s["fetched"], s["updated"], s["renewed"], s["note"], s["every_min"]),
        )

    def __delitem__(self, url: str) -> None:
        self.store.rows("DELETE FROM images WHERE url = ?", (url,))

    def __iter__(self) -> Iterator[str]:
        return iter([url for (url,) in self.store.rows("SELECT url FROM images")])

    def __len__(self) -> int:
        return int(self.store.rows("SELECT count(*) FROM images")[0][0])
