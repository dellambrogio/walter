import contextlib
import json
import sqlite3
import sys
import threading
import time
import urllib.error
import urllib.request
from collections.abc import Iterator
from pathlib import Path
from typing import Any
from urllib.parse import urlencode

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
sys.path.insert(0, str(Path(__file__).parents[3] / "tools"))
from classify import finding  # noqa: E402
from fetch import Response  # noqa: E402
from model import Verdict  # noqa: E402
from store import Store  # noqa: E402
from webcams_ui import server  # noqa: E402

URL = "https://example.org/webcam"
PAGE = "<script>alert(1)</script>"
GONE = "URLError: <urlopen error [Errno -2] No name>"
ANSWER: Response = {
    "url": URL,
    "final_url": URL,
    "status": 200,
    "headers": {},
    "text": PAGE,
    "image": None,
    "error": None,
    "fetched": time.time(),
    "from_cache": False,
}


@pytest.fixture
def raw(tmp_path: Path) -> Path:
    """Two whole runs, the link's image stale in the second, then one that was stopped."""
    store = Store(tmp_path)
    verdicts: tuple[Verdict, ...] = ("image", "stale")
    for verdict in verdicts:
        store.start(True, "")
        store.save_links(
            [
                {"source": "osm", "ref": "node/1", "url": URL, "name": None, "lon": None, "lat": None},
                {"source": "sites", "ref": "hut:A", "url": URL, "name": "A", "lon": 8.0, "lat": 46.5},
            ]
        )
        store.log("example.org", URL, 200, 10, 5, None)
        store.log("gone.example", "https://gone.example/", None, 0, 7, GONE)
        store.save_findings({URL: [finding(URL, ANSWER, verdict)]})
        store.finish(2, 2, 1)
    store.keep("", ANSWER)
    store.start(True, "")
    store.close()
    return tmp_path


@pytest.fixture
def base(raw: Path) -> Iterator[str]:
    s = server.serve(raw, 0)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_port}"
    s.shutdown()
    s.server_close()


def get(at: str, **params: str | int) -> Any:  # noqa: ANN401
    with urllib.request.urlopen(f"{at}?{urlencode(params)}") as r:
        return json.load(r)


def refused(request: str | urllib.request.Request) -> int:
    with pytest.raises(urllib.error.HTTPError) as e:
        urllib.request.urlopen(request)
    e.value.close()
    return e.value.code


def test_the_last_finished_run_is_shown_with_what_changed(base: str) -> None:
    assert [r["id"] for r in get(f"{base}/api/runs")] == [3, 2, 1]
    o = get(f"{base}/api/overview")
    assert (o["run"], o["before"]) == (2, 1)
    assert o["verdicts"] == [{"verdict": "stale", "n": 1, "links": 1}]
    assert o["changes"] == [{"url": URL, "before": ["image"], "after": ["stale"]}]
    assert o["errors"] == [{"error": "No name", "n": 1}]
    assert {s["source"] for s in o["sources"]} == {"osm", "sites"}
    first = get(f"{base}/api/overview", run=1)
    assert (first["before"], first["changes"]) == (None, [])


def test_a_link_has_its_sources_name_and_place(base: str) -> None:
    (found,) = get(f"{base}/api/links", run=1)["links"]
    assert (found["name"], found["lon"], found["sources"]) == ("A", 8.0, ["osm", "sites"])
    d = get(f"{base}/api/link", url=URL)
    assert [f["verdict"] for f in d["findings"]] == ["stale", "image"]
    assert (len(d["links"]), len(d["answers"]), len(d["fetches"])) == (2, 1, 2)
    assert refused(f"{base}/api/link?url=other") == 404


def test_a_kept_page_is_served_as_text(base: str) -> None:
    sha = get(f"{base}/api/link", url=URL)["answers"][0]["page"]
    with urllib.request.urlopen(f"{base}/pages/{sha}") as r:
        assert r.read().decode() == PAGE
        assert r.headers.get_content_type() == "text/plain"
        assert r.headers["X-Content-Type-Options"] == "nosniff"
    assert refused(f"{base}/pages/..%2F..%2Fcrawl.db") == 404
    assert refused(f"{base}/pages/{'0' * 64}") == 404


def test_a_table_is_filtered_and_sorted(base: str) -> None:
    def total(**params: str) -> int:
        return get(f"{base}/api/table", name="fetches", **params)["total"]

    assert total() == 4
    assert total(q="GONE.example") == 2
    assert total(**{"is": "status:200"}) == 2
    assert total(**{"is": "status:"}) == 2  # null
    assert total(has="url:webcam") == 2
    newest = get(f"{base}/api/table", name="fetches", sort="id", desc="1", limit=1)
    assert [r[0] for r in newest["rows"]] == [4]
    assert {t["name"]: t["rows"] for t in get(f"{base}/api/tables")}["links"] == 2


def test_names_that_are_not_in_the_database_are_refused(base: str) -> None:
    for query in ({"name": 'runs"; DROP TABLE runs; --'}, {"name": "runs", "is": 'id" OR 1=1 --:1'}):
        assert refused(f"{base}/api/table?{urlencode(query)}") == 404
    assert len(get(f"{base}/api/runs")) == 3


def test_only_this_machine_is_answered(base: str) -> None:
    assert refused(urllib.request.Request(f"{base}/api/runs", headers={"Host": "evil.example"})) == 403


def test_the_database_is_opened_read_only(raw: Path) -> None:
    with contextlib.closing(server.connect(raw)) as db, pytest.raises(sqlite3.OperationalError):
        db.execute("DELETE FROM runs")


def test_error_kind() -> None:
    assert server.error_kind("URLError: <urlopen error _ssl.c:1063: The handshake operation timed out>") == (
        "The handshake operation timed out"
    )
    mismatch = (
        "URLError: <urlopen error [SSL: X] Hostname mismatch, certificate is not valid for '{}'. (_ssl.c:1)>"
    )
    assert server.error_kind(mismatch.format("a.ch")) == server.error_kind(mismatch.format("b.ch"))


def test_border_is_thinned(tmp_path: Path) -> None:
    assert server.border(tmp_path) == []
    ring = [[7.0, 46.0], [7.0001, 46.0], [8.0, 46.0], [8.0, 47.0], [7.0, 46.0]]
    shape = {"type": "MultiPolygon", "coordinates": [[ring]]}
    (tmp_path / "switzerland.geojson").write_text(json.dumps(shape))
    assert server.border(tmp_path) == [[[7.0, 46.0], [8.0, 46.0], [8.0, 47.0], [7.0, 46.0]]]
