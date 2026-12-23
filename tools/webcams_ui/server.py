"""A local web page to look at the crawl: raw/crawl.db (and the pages kept beside it), read only.

    just webcams-ui            # http://127.0.0.1:8095/

Serves index.html and a few JSON answers (API below), to this machine only. The database is opened read-only,
a connection per request, so the page can stay open while a crawl runs. The pages kept are other people's:
they are served as plain text, never as HTML.
"""

import argparse
import contextlib
import gzip
import json
import re
import sqlite3
import sys
import time
import webbrowser
from collections.abc import Callable
from functools import partial
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlsplit

HERE = Path(__file__).parent
RAW = HERE.parents[1] / "data/webcam/raw"
PORT = 8095
USABLE = ("image", "image-changing", "viewer")
PAGE = 100  # rows of a table at a time
MAX_ROWS = 1000
CSP = (
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
    "img-src http: https: data:; connect-src 'self'; "
    # the viewers a link's details preview (index.html, live())
    "frame-src https://*.roundshot.com https://*.panomax.com https://webtv.feratel.com "
    "https://www.youtube-nocookie.com"
)

Row = dict[str, Any]
Query = dict[str, list[str]]


class NotFound(Exception):
    """Nothing in the crawl by that name."""


def connect(raw: Path) -> sqlite3.Connection:
    db = sqlite3.connect(f"{(raw / 'crawl.db').absolute().as_uri()}?mode=ro", uri=True, timeout=10)
    db.row_factory = sqlite3.Row
    return db


def rows(db: sqlite3.Connection, sql: str, *args: object) -> list[Row]:
    return [dict(r) for r in db.execute(sql, args)]


def one(q: Query, name: str, default: str = "") -> str:
    return q.get(name, [default])[0]


def whole_number(q: Query, name: str, default: int) -> int:
    text = one(q, name)
    return int(text) if text.isdecimal() and len(text) < 16 else default


def error_kind(error: str) -> str:
    """The error without what changes from one request to the next (the wrapper, source lines, host names)."""
    m = re.fullmatch(r"URLError: <urlopen error (.*)>", error, re.DOTALL)
    text = m[1] if m else error
    text = re.sub(r"\s*\(?_ssl\.c:\d+\)?:?\s*", " ", text)
    text = re.sub(r"\[Errno -?\d+\]\s*|certificate is not valid for '[^']*'\.?", "", text)
    text = re.sub(r"can't encode character.*", "can't encode a character", text, flags=re.DOTALL)
    return text.strip(" ,")


def chosen_run(db: sqlite3.Connection, q: Query) -> int:
    """The run asked for, else the last one that ended (its findings are written at its end)."""
    found = rows(db, "SELECT id FROM runs WHERE finished IS NOT NULL ORDER BY id DESC LIMIT 1")
    return whole_number(q, "run", found[0]["id"] if found else 0)


# What the page asks for


def runs(db: sqlite3.Connection, q: Query) -> Any:  # noqa: ANN401
    return rows(
        db,
        """SELECT r.*, f.bytes, f.failed, u.usable FROM runs r
        LEFT JOIN (SELECT run, sum(bytes) bytes, sum(error IS NOT NULL) failed FROM fetches GROUP BY run) f
            ON f.run = r.id
        LEFT JOIN (SELECT run, count(DISTINCT url) usable FROM findings WHERE verdict IN (?, ?, ?)
            GROUP BY run) u ON u.run = r.id
        ORDER BY r.id DESC""",
        *USABLE,
    )


def changes(db: sqlite3.Connection, run: int) -> tuple[int | None, list[Row]]:
    """The whole run before this one, and the links whose verdicts aren't the same as then."""
    found = rows(db, "SELECT max(id) id FROM runs WHERE whole AND finished IS NOT NULL AND id < ?", run)
    before: int | None = found[0]["id"]
    if before is None:
        return None, []
    verdicts: dict[int, dict[str, set[str]]] = {before: {}, run: {}}
    for r in rows(db, "SELECT run, url, verdict FROM findings WHERE run IN (?, ?)", before, run):
        verdicts[r["run"]].setdefault(r["url"], set()).add(r["verdict"])
    old, new = verdicts[before], verdicts[run]
    return before, [
        {"url": url, "before": sorted(old.get(url, ())), "after": sorted(new.get(url, ()))}
        for url in sorted(old.keys() | new.keys())
        if old.get(url) != new.get(url)
    ]


def overview(db: sqlite3.Connection, q: Query) -> Any:  # noqa: ANN401
    run = chosen_run(db, q)
    before, changed = changes(db, run)
    errors: dict[str, int] = {}
    for r in rows(db, "SELECT error FROM fetches WHERE run = ? AND error IS NOT NULL", run):
        kind = error_kind(r["error"])
        errors[kind] = errors.get(kind, 0) + 1
    return {
        "run": run,
        "verdicts": rows(
            db,
            "SELECT verdict, count(*) n, count(DISTINCT url) links FROM findings WHERE run = ? GROUP BY 1",
            run,
        ),
        # a link counts for each source that gave it
        "sources": rows(
            db,
            """SELECT source, verdict, count(*) n FROM
            (SELECT DISTINCT l.source, l.url, f.verdict FROM links l
                JOIN findings f ON f.url = l.url AND f.run = ?)
            GROUP BY 1, 2""",
            run,
        ),
        "statuses": rows(
            db, "SELECT status, count(*) n FROM fetches WHERE run = ? GROUP BY 1 ORDER BY 2 DESC", run
        ),
        "errors": sorted(({"error": k, "n": n} for k, n in errors.items()), key=lambda e: -e["n"]),
        "hosts": rows(
            db,
            """SELECT host, count(*) n, sum(ms) ms, max(ms) slowest, sum(bytes) bytes,
            sum(error IS NOT NULL OR status >= 400) failed
            FROM fetches WHERE run = ? GROUP BY host ORDER BY ms DESC LIMIT 15""",
            run,
        ),
        "before": before,
        "changes": changed,
        # as they stand now, whichever run is chosen
        "sites": rows(
            db,
            """SELECT round(interval / 86400.0, 1) days, count(*) n, sum(links > 0) with_links,
            sum(scanned + interval <= ?) due FROM sites GROUP BY 1 ORDER BY 1""",
            time.time(),
        ),
    }


def links(db: sqlite3.Connection, q: Query) -> Any:  # noqa: ANN401
    """Each link of the run with what was found on it: a row per finding, the link's sources in it."""
    run = chosen_run(db, q)
    given: dict[str, list[Row]] = {}
    for r in rows(
        db,
        "SELECT source, ref, url, name, lon, lat, kind FROM links WHERE first_run <= ? AND last_run >= ?",
        *(run, run),
    ):
        given.setdefault(r.pop("url"), []).append(r)
    out = []
    for f in rows(db, "SELECT * FROM findings WHERE run = ? ORDER BY url, n", run):
        by = given.get(f["url"], [])
        placed = next((s for s in by if s["lon"] is not None), None)
        for part in ("image", "viewer"):
            f[part] = json.loads(f[part]) if f[part] else None
        f["name"] = next((s["name"] for s in by if s["name"]), None)
        f["lon"], f["lat"] = (placed["lon"], placed["lat"]) if placed else (None, None)
        f["sources"] = sorted({s["source"] for s in by})
        f["kinds"] = sorted({s["kind"] for s in by if s["kind"]})
        out.append(f)
    return {"run": run, "links": out}


def link(db: sqlite3.Connection, q: Query) -> Any:  # noqa: ANN401
    """All there is about one link: who gave it, its verdicts run by run, its answers and requests."""
    url = one(q, "url")
    given = rows(db, "SELECT * FROM links WHERE url = ?", url)
    if not given:
        raise NotFound(url)
    found = rows(db, "SELECT * FROM findings WHERE url = ? ORDER BY run DESC, n", url)
    asked = sorted({url, *(f["page"] for f in found)})
    marks = ", ".join("?" * len(asked))
    return {
        "links": given,
        "findings": found,
        "answers": rows(db, f"SELECT * FROM answers WHERE url IN ({marks}) ORDER BY url, variant", *asked),
        "fetches": rows(
            db, f"SELECT * FROM fetches WHERE url IN ({marks}) ORDER BY id DESC LIMIT 20", *asked
        ),
    }


def tables(db: sqlite3.Connection, q: Query) -> Any:  # noqa: ANN401
    names = [r["name"] for r in rows(db, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")]
    return [
        {
            "name": name,
            "rows": rows(db, f'SELECT count(*) n FROM "{name}"')[0]["n"],
            "columns": rows(db, "SELECT name, type, pk FROM pragma_table_info(?)", name),
        }
        for name in names
    ]


def table(db: sqlite3.Connection, q: Query) -> Any:  # noqa: ANN401
    """A table's rows, a page at a time. `q`: a text in any column; `is=column:value`: that exact value (none:
    null); `has=column:text`: a text in that column."""
    name = one(q, "name")
    columns = [r["name"] for r in rows(db, "SELECT name FROM pragma_table_info(?)", name)]
    if not columns:
        raise NotFound(name)
    where: list[str] = []
    args: list[object] = []
    if text := one(q, "q"):
        where.append("(" + " OR ".join(f'instr(lower("{c}"), lower(?))' for c in columns) + ")")
        args += [text] * len(columns)
    for how in ("is", "has"):
        for condition in q.get(how, []):
            column, _, value = condition.partition(":")
            if column not in columns:
                raise NotFound(f"{name}.{column}")
            if how == "has":
                where.append(f'instr(lower("{column}"), lower(?))')
                args.append(value)
            elif value == "":
                where.append(f'"{column}" IS NULL')
            else:
                where.append(f'CAST("{column}" AS TEXT) = ?')
                args.append(value)
    clause = f"WHERE {' AND '.join(where)}" if where else ""
    sort = one(q, "sort")
    order = f'ORDER BY "{sort}" {"DESC" if one(q, "desc") else "ASC"}' if sort in columns else ""
    limit = min(whole_number(q, "limit", PAGE), MAX_ROWS)
    return {
        "columns": columns,
        "total": rows(db, f'SELECT count(*) n FROM "{name}" {clause}', *args)[0]["n"],
        "rows": [
            list(r)
            for r in db.execute(
                f'SELECT * FROM "{name}" {clause} {order} LIMIT ? OFFSET ?',
                (*args, limit, whole_number(q, "offset", 0)),
            )
        ],
    }


API: dict[str, Callable[[sqlite3.Connection, Query], Any]] = {
    "/api/runs": runs,
    "/api/overview": overview,
    "/api/links": links,
    "/api/link": link,
    "/api/tables": tables,
    "/api/table": table,
}


# The files beside the database


def page_text(raw: Path, sha: str) -> bytes:
    """A page kept, as the crawler read it."""
    if not re.fullmatch(r"[0-9a-f]{64}", sha):
        raise NotFound(sha)
    try:
        return gzip.decompress((raw / "pages" / sha[:2] / f"{sha}.gz").read_bytes())
    except FileNotFoundError:
        raise NotFound(sha) from None


def border(raw: Path, step: float = 0.004) -> list[list[list[float]]]:
    """Switzerland's border as rings of [lon, lat], thinned to about 300 m; none before the first crawl."""
    try:
        shape = json.loads((raw / "switzerland.geojson").read_text())
    except FileNotFoundError:
        return []
    rings: list[list[list[float]]] = []

    def collect(node: Any) -> None:  # noqa: ANN401
        """Down to the lists of points, whatever the geometry's kind."""
        if isinstance(node, dict):
            for key in ("features", "geometry", "geometries", "coordinates"):
                if node.get(key):
                    collect(node[key])
        elif node and isinstance(node[0], list) and isinstance(node[0][0], (int, float)):
            ring = [node[0][:2]]
            for lon, lat, *_ in node:
                if abs(lon - ring[-1][0]) + abs(lat - ring[-1][1]) >= step:
                    ring.append([round(lon, 4), round(lat, 4)])
            if len(ring) > 2:
                rings.append(ring)
        else:
            for part in node:
                collect(part)

    collect(shape)
    return rings


class Handler(BaseHTTPRequestHandler):
    def __init__(self, raw: Path, *args: Any) -> None:  # noqa: ANN401
        self.raw = raw
        super().__init__(*args)

    def do_GET(self) -> None:
        # another site's page can point its own name at this machine: only the local names are answered
        if urlsplit(f"//{self.headers.get('Host', '')}").hostname not in ("127.0.0.1", "localhost"):
            return self.send(403, b"only from this machine", "text/plain")
        url = urlsplit(self.path)
        try:
            if url.path == "/":
                return self.send(200, (HERE / "index.html").read_bytes(), "text/html")
            if url.path == "/api/border":
                return self.send_json(200, border(self.raw))
            if url.path.startswith("/pages/"):
                return self.send(200, page_text(self.raw, url.path.removeprefix("/pages/")), "text/plain")
            if url.path in API:
                with contextlib.closing(connect(self.raw)) as db:
                    return self.send_json(200, API[url.path](db, parse_qs(url.query)))
            self.send(404, b"not found", "text/plain")
        except NotFound as e:
            self.send_json(404, {"error": f"not in the crawl: {e}"})
        except sqlite3.Error as e:
            self.send_json(500, {"error": f"crawl.db: {e}"})

    def send_json(self, status: int, body: object) -> None:
        self.send(status, json.dumps(body, ensure_ascii=False).encode(), "application/json")

    def send(self, status: int, body: bytes, kind: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", f"{kind}; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        with contextlib.suppress(BrokenPipeError, ConnectionResetError):  # the page moved on
            self.wfile.write(body)

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002, ANN401
        pass


def serve(raw: Path, port: int) -> ThreadingHTTPServer:
    return ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, raw))


def main() -> None:
    p = argparse.ArgumentParser(description="A local page to look at the webcam crawl's database")
    p.add_argument("--raw", type=Path, default=RAW, help="the folder with crawl.db (default: %(default)s)")
    p.add_argument("--port", type=int, default=PORT)
    p.add_argument("--open", action="store_true", help="open it in the browser")
    args = p.parse_args()
    if not (args.raw / "crawl.db").exists():
        sys.exit(f"no crawl.db in {args.raw}: run `just webcams` first")
    try:
        server = serve(args.raw, args.port)
    except OSError as e:
        sys.exit(f"port {args.port}: {e.strerror} (another one: --port)")
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"the webcam crawl: {url} (Ctrl-C to stop)", flush=True)
    if args.open:
        webbrowser.open(url)
    with contextlib.suppress(KeyboardInterrupt):
        server.serve_forever()


if __name__ == "__main__":
    main()
