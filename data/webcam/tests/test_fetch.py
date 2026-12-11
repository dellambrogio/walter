import io
import sys
import threading
import time
from collections.abc import Iterator
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from PIL import Image

sys.path.insert(0, str(Path(__file__).parents[1]))
import fetch  # noqa: E402


def jpeg() -> bytes:
    buf = io.BytesIO()
    exif = Image.Exif()
    exif[306] = "1969:07:20 20:17:00"
    Image.new("RGB", (64, 48), "blue").save(buf, "JPEG", exif=exif)
    return buf.getvalue()


class Site(BaseHTTPRequestHandler):
    hits: list[tuple[str, float, str | None]] = []

    def do_GET(self) -> None:  # noqa: N802
        Site.hits.append((self.path, time.monotonic(), self.headers.get("Referer")))
        body, ctype, status, extra = b"", "text/html; charset=utf-8", 200, {}
        if self.path == "/robots.txt":
            body, ctype = b"User-agent: *\nDisallow: /private\n", "text/plain"
        elif self.path == "/page":
            body = "<html>Webcam Gipfel – Säntis</html>".encode()
        elif self.path == "/cam.jpg":
            body, ctype = jpeg(), "image/jpeg"
        elif self.path == "/moved":
            status, extra = 302, {"Location": "/page"}
        elif self.path == "/loop":
            status, extra = 302, {"Location": "/loop"}
        else:
            status, body = 404, b"no"
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        for k, v in extra.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002 - the parent's name
        pass


@pytest.fixture
def site() -> Iterator[str]:
    Site.hits = []
    server = ThreadingHTTPServer(("127.0.0.1", 0), Site)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_address[1]}"
    server.shutdown()


def fetcher(tmp_path: Path, delay: float = 0.0, refresh: bool = False) -> fetch.Fetcher:
    return fetch.Fetcher(tmp_path / "cache", refresh=refresh, delay=lambda host: delay, timeout=5)


def paths() -> list[str]:
    return [p for p, _, _ in Site.hits]


def test_page_text_and_user_agent(site: str, tmp_path: Path) -> None:
    r = fetcher(tmp_path).get(site + "/page")
    assert r["status"] == 200 and r["text"] is not None and "Säntis" in r["text"]
    assert fetch.USER_AGENT == "webcam-crawler/0.1"


def test_robots_disallow_is_not_fetched(site: str, tmp_path: Path) -> None:
    r = fetcher(tmp_path).get(site + "/private/cam.jpg")
    assert r["error"] == "robots" and r["status"] is None
    assert "/private/cam.jpg" not in paths()


def test_delay_between_two_requests_to_one_host(site: str, tmp_path: Path) -> None:
    f = fetcher(tmp_path, delay=0.4)
    f.get(site + "/page")
    f.get(site + "/cam.jpg")
    times = [t for _, t, _ in Site.hits]  # robots.txt, /page, /cam.jpg
    assert len(times) == 3
    assert all(b - a >= 0.39 for a, b in zip(times, times[1:], strict=False))


def test_cache_hit_until_refresh(site: str, tmp_path: Path) -> None:
    fetcher(tmp_path).get(site + "/page")
    r = fetcher(tmp_path).get(site + "/page")  # a new client: from the disk
    assert r["from_cache"] and paths().count("/page") == 1
    r = fetcher(tmp_path).get(site + "/page", max_age=0)
    assert not r["from_cache"] and paths().count("/page") == 2
    fetcher(tmp_path, refresh=True).get(site + "/page")
    assert paths().count("/page") == 3


def test_image_is_measured_not_kept(site: str, tmp_path: Path) -> None:
    r = fetcher(tmp_path).get(site + "/cam.jpg", referer="https://example.org/")
    assert r["image"] is not None and r["text"] is None
    assert (r["image"]["type"], r["image"]["width"], r["image"]["height"]) == ("JPEG", 64, 48)
    assert r["image"]["exif_date"] == "1969:07:20 20:17:00"
    assert ("/cam.jpg", "https://example.org/") in [(p, ref) for p, _, ref in Site.hits]
    cached = b"".join(p.read_bytes() for p in (tmp_path / "cache").rglob("*.json"))
    assert b"JFIF" not in cached and r["image"]["sha256"].encode() in cached


def test_redirects_followed_and_limited(site: str, tmp_path: Path) -> None:
    f = fetcher(tmp_path)
    r = f.get(site + "/moved")
    assert r["status"] == 200 and r["final_url"] == site + "/page" and r["url"] == site + "/moved"
    r = f.get(site + "/loop")
    assert r["error"] == "redirects"


def test_no_answer(tmp_path: Path) -> None:
    r = fetcher(tmp_path).get("http://127.0.0.1:9/page")  # the discard port: refused
    assert r["status"] is None and r["error"] and r["error"] != "robots"


def test_by_host_keeps_order(site: str) -> None:
    items = ["http://a.invalid/1", "http://b.invalid/1", "http://a.invalid/2"]
    assert fetch.by_host(items, lambda u: u, lambda u: u[-3:]) == ["d/1", "d/1", "d/2"]


def test_unzipped() -> None:
    import gzip
    import zlib

    body = b'{"instances": {}}'
    assert fetch.unzipped(gzip.compress(body), "gzip") == body
    assert fetch.unzipped(zlib.compress(body), "deflate") == body
    assert fetch.unzipped(body, "") == body
    assert fetch.unzipped(b"not gzip", "gzip") == b""
