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
from store import Store  # noqa: E402


def jpeg() -> bytes:
    buf = io.BytesIO()
    exif = Image.Exif()
    exif[306] = "1969:07:20 20:17:00"
    Image.new("RGB", (64, 48), "blue").save(buf, "JPEG", exif=exif)
    return buf.getvalue()


class Site(BaseHTTPRequestHandler):
    hits: list[tuple[str, float, str | None]] = []
    busy = 0  # answer 429 this many times
    robots = b"User-agent: *\nDisallow: /private\n"
    proxy_refuses = False  # answer as the outgoing proxy does for a host it doesn't let through

    def do_GET(self) -> None:  # noqa: N802
        Site.hits.append((self.path, time.monotonic(), self.headers.get("Referer")))
        body, ctype, status, extra = b"", "text/html; charset=utf-8", 200, {}
        if Site.proxy_refuses:
            status, ctype = 403, "text/plain"
            body = f"Request to GET {self.path} on example.ch not allowed by policy\n".encode()
        elif self.path == "/robots.txt":
            body, ctype = Site.robots, "text/plain"
        elif self.path == "/busy" and Site.busy:
            Site.busy -= 1
            status, extra = 429, {"Retry-After": "0"}
        elif self.path == "/drops":
            self.send_response(200)
            self.end_headers()
            try:
                for _ in range(50):
                    self.wfile.write(b".")
                    time.sleep(0.05)
            except OSError:  # the client left
                pass
            return
        elif self.path == "/tagged":
            extra = {"ETag": '"v1"'}
            if self.headers.get("If-None-Match") == '"v1"':
                status = 304
            else:
                body = b"<html>Webcam</html>"
        elif self.path == "/accents":  # an address in UTF-8, as it is
            status, extra = 301, {"Location": "/aktivitäten".encode().decode("latin-1")}
        elif self.path == "/aktivit%C3%A4ten":
            body = b"<html>Webcam</html>"
        elif self.path == "/page":
            body = "<html>Webcam Gipfel – Säntis</html>".encode()
        elif self.path == "/cam.jpg":
            body, ctype = jpeg(), "image/jpeg"
        elif self.path == "/moved":
            status, extra = 302, {"Location": "/page"}
        elif self.path == "/newest":  # to where crawlers may not go
            status, extra = 302, {"Location": "/private/1969-07-20.jpg"}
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
    Site.proxy_refuses = False
    Site.busy = 0
    Site.robots = b"User-agent: *\nDisallow: /private\n"
    server = ThreadingHTTPServer(("127.0.0.1", 0), Site)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_address[1]}"
    server.shutdown()


OPEN: list[Store] = []


@pytest.fixture(autouse=True)
def closed() -> Iterator[None]:
    yield
    while OPEN:
        OPEN.pop().close()


def fetcher(tmp_path: Path, delay: float = 0.0, refresh: bool = False) -> fetch.Fetcher:
    """A new client on the same folder, as the next run's (the one before is closed)."""
    while OPEN:
        OPEN.pop().close()
    OPEN.append(Store(tmp_path / "raw"))
    return fetch.Fetcher(
        OPEN[0], refresh=refresh, delay=lambda host: delay, timeout=5, sleep=lambda s: time.sleep(min(s, 0.5))
    )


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


def test_a_redirect_to_a_disallowed_address_says_where_it_leads(site: str, tmp_path: Path) -> None:
    for _ in range(2):  # the second from the answers kept
        r = fetcher(tmp_path).get(site + "/newest")
        assert r["error"] == "robots" and r["final_url"] == site + "/private/1969-07-20.jpg"
    assert paths() == ["/robots.txt", "/newest"]


def test_proxy_refusal_is_not_the_sites_robots(site: str, tmp_path: Path) -> None:
    Site.proxy_refuses = True
    f = fetcher(tmp_path)
    r = f.get(site + "/page")
    assert r["status"] is None and (r["error"] or "").startswith("proxy: ")
    assert f.refused == {"127.0.0.1"}
    Site.proxy_refuses = False
    r = fetcher(tmp_path).get(site + "/page")  # the next run asks again
    assert r["status"] == 200 and not r["from_cache"]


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
    OPEN[0].db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    cached = b"".join(p.read_bytes() for p in (tmp_path / "raw").rglob("*") if p.is_file())
    assert b"JFIF" not in cached and r["image"]["sha256"].encode() in cached


def test_redirect_to_an_address_with_accents(site: str, tmp_path: Path) -> None:
    r = fetcher(tmp_path).get(f"{site}/accents")
    assert (r["status"], r["final_url"]) == (200, f"{site}/aktivitäten")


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


def test_a_busy_site_is_asked_once_more_and_less_often(site: str, tmp_path: Path) -> None:
    Site.busy = 1
    f = fetcher(tmp_path, delay=0.1)
    f.get(site + "/busy")
    assert paths().count("/busy") == 2 and f._delay("127.0.0.1") == 0.2


def test_crawl_delay_is_obeyed(site: str, tmp_path: Path) -> None:
    Site.robots = b"User-agent: *\nCrawl-delay: 7\n"
    f = fetcher(tmp_path)
    f.get(site + "/page")
    assert f._delay("127.0.0.1") == 7


def test_an_unchanged_page_is_kept(site: str, tmp_path: Path) -> None:
    f = fetcher(tmp_path)
    first = f.get(site + "/tagged")
    second = f.get(site + "/tagged", max_age=0)
    assert second["text"] == first["text"] and second["status"] == 200 and not second["from_cache"]
    assert second["fetched"] > first["fetched"] and paths().count("/tagged") == 2
    assert f.store.rows("SELECT status FROM fetches WHERE url LIKE '%/tagged' ORDER BY id") == [
        (200,),
        (304,),
    ]


def test_a_second_load_is_kept_apart(site: str, tmp_path: Path) -> None:
    f = fetcher(tmp_path)
    f.get(site + "/page")
    assert not f.get(site + "/page", load=2)["from_cache"]
    assert f.get(site + "/page", load=2)["from_cache"] and paths().count("/page") == 2


def test_sendable() -> None:
    assert fetch.sendable("https://www.wanderwege-graubünden.ch/a b/ö?q=é#x") == (
        "https://www.xn--wanderwege-graubnden-4ec.ch/a%20b/%C3%B6?q=%C3%A9"
    )
    assert fetch.sendable("http://www. hotel.ch/") == "http://www.hotel.ch/"
    same = "https://example.org/a%20b/(c)?x=1&y=%2F+z"
    assert fetch.sendable(same) == same


def test_domain_of() -> None:
    assert fetch.domain_of("jungfrau.roundshot.com") == "roundshot.com"
    assert fetch.domain_of("85.4.30.236") == "85.4.30.236"


def test_by_host_stops_at_a_failure() -> None:
    done: list[int] = []

    def work(i: int) -> None:
        if i == 0:
            raise RuntimeError("stop")
        time.sleep(0.05)
        done.append(i)

    with pytest.raises(RuntimeError):
        fetch.by_host(range(20), lambda i: "http://a.invalid" if i == 0 else "http://b.invalid", work)
    assert len(done) < 19


def test_an_answer_that_never_ends(site: str, tmp_path: Path) -> None:
    f = fetcher(tmp_path)
    f.max_read = 0.3
    r = f.get(site + "/drops")
    assert "too long" in (r["error"] or "") and r["text"] is None


def test_a_stop_wakes_the_waiting(site: str, tmp_path: Path) -> None:
    fetcher(tmp_path)
    f = fetch.Fetcher(OPEN[0], delay=lambda host: 30.0)
    threading.Timer(0.3, f.stopped.set).start()
    started = time.monotonic()
    with pytest.raises(fetch.Stopped):
        f.get(site + "/page")  # robots.txt, then 30 s to wait
    assert time.monotonic() - started < 5 and paths() == ["/robots.txt"]
