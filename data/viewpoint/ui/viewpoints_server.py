"""A local web page to look at the viewpoints: raw/viewpoints.db, read only.

    just viewpoints-ui     # http://127.0.0.1:8096/

As the webcam crawl's (data/webcam/ui), whose server it builds on: this machine only, the database opened
read-only, a connection per request.
"""

import argparse
import contextlib
import json
import sqlite3
import sys
import webbrowser
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlsplit

HERE = Path(__file__).resolve().parent
WEBCAM = HERE.parents[1] / "webcam"
sys.path[:0] = [str(HERE.parent), str(WEBCAM)]
import levels  # noqa: E402  (webcam)
import score as scoring  # noqa: E402
from ui import server as webcams  # noqa: E402  (webcam)

DB = HERE.parent / "raw" / "viewpoints.db"
PORT = 8096
# all a list needs; the rest comes with one viewpoint's details
LIST = """id, lon, lat, kind, name, given, access, ground_m, above_m, far_km, open, peaks, score, view, known,
    touristic, rank, level, wikipedia IS NOT NULL AS article"""


def connect(path: Path) -> sqlite3.Connection:
    db = sqlite3.connect(f"{path.absolute().as_uri()}?mode=ro", uri=True, timeout=10)
    db.row_factory = sqlite3.Row
    return db


def viewpoints(db: sqlite3.Connection) -> dict[str, Any]:
    return {
        "about": {r["key"]: r["value"] for r in db.execute("SELECT * FROM about")},
        "weights": {"score": scoring.WEIGHTS, "view": scoring.VIEW_WEIGHTS, "known": scoring.KNOWN_WEIGHTS},
        "zooms": [levels.FIRST_LEVEL, levels.ALL_LEVEL],
        "viewpoints": webcams.rows(db, f"SELECT {LIST} FROM viewpoints ORDER BY score DESC, id"),
    }


def viewpoint(db: sqlite3.Connection, which: str) -> webcams.Row:
    found = webcams.rows(db, "SELECT * FROM viewpoints WHERE id = ?", which)
    if not found:
        raise webcams.NotFound(which)
    return {**found[0], "rose": json.loads(found[0]["rose"]), "tags": json.loads(found[0]["tags"])}


class Handler(webcams.Handler):
    def __init__(self, path: Path, *args: Any) -> None:  # noqa: ANN401
        self.db = path
        super().__init__(WEBCAM / "raw", *args)  # the border is there, once webcams were crawled

    def do_GET(self) -> None:
        # as the webcams': another site's page can point its own name at this machine
        if urlsplit(f"//{self.headers.get('Host', '')}").hostname not in ("127.0.0.1", "localhost"):
            return self.send(403, b"only from this machine", "text/plain")
        url = urlsplit(self.path)
        try:
            if url.path == "/":
                return self.send(200, (HERE / "index.html").read_bytes(), "text/html")
            if url.path == "/api/border":
                return self.send_json(200, webcams.border(self.raw))
            if url.path in ("/api/viewpoints", "/api/viewpoint"):
                with contextlib.closing(connect(self.db)) as db:
                    if url.path == "/api/viewpoints":
                        return self.send_json(200, viewpoints(db))
                    return self.send_json(200, viewpoint(db, webcams.one(parse_qs(url.query), "id")))
            self.send(404, b"not found", "text/plain")
        except webcams.NotFound as e:
            self.send_json(404, {"error": f"no such viewpoint: {e}"})
        except sqlite3.Error as e:
            self.send_json(500, {"error": f"viewpoints.db: {e}"})


def serve(db: Path, port: int) -> ThreadingHTTPServer:
    return ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, db))


def main() -> None:
    p = argparse.ArgumentParser(description="A local page to look at the viewpoints' database")
    p.add_argument("--db", type=Path, default=DB, help="the database (default: %(default)s)")
    p.add_argument("--port", type=int, default=PORT)
    p.add_argument("--open", action="store_true", help="open it in the browser")
    args = p.parse_args()
    if not args.db.exists():
        sys.exit(f"no {args.db}: run `just viewpoints` first")
    try:
        server = serve(args.db, args.port)
    except OSError as e:
        sys.exit(f"port {args.port}: {e.strerror} (another one: --port)")
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"the viewpoints: {url} (Ctrl-C to stop)", flush=True)
    if args.open:
        webbrowser.open(url)
    with contextlib.suppress(KeyboardInterrupt):
        server.serve_forever()


if __name__ == "__main__":
    main()
