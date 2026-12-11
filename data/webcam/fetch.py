"""The webcam crawler's polite HTTP client, with its on-disk cache.

- robots.txt is read per host and obeyed (a 401 or 403 on it, or a 5xx: the whole host is off limits;
  another 4xx: no rules);
- one request at a time per host, DELAY seconds apart (less for the hosts in DELAYS); the crawler runs at
  most MAX_HOSTS hosts at once (by_host), and the client never has more requests open than that;
- TIMEOUT seconds per request, redirects followed by hand: at most MAX_REDIRECTS hops, MAX_CROSS_HOST of
  them to another host (each new host's robots.txt and delay apply);
- a generic User-Agent, no contact details;
- every answer is cached in DIR (one JSON file per URL and Referer): status, headers, the text of a page (up
  to MAX_TEXT bytes) and, of an image, only its hash, type, size and EXIF date: images are never stored. An
  answer is used while younger than its max_age (MAX_AGE, the caller can ask for more); refresh=True ignores
  the cache.
"""

import datetime as dt
import hashlib
import io
import json
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import zlib
from collections.abc import Callable, Iterable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import TypedDict

USER_AGENT = "webcam-crawler/0.1"
DELAY = 2.0  # seconds between two requests to the same host
DELAYS = {"schweizmobil.ch": 1.0}  # host (or its parent domain) → its delay
MAX_HOSTS = 16
TIMEOUT = 20.0
MAX_REDIRECTS = 5
MAX_CROSS_HOST = 2
MAX_TEXT = 2_000_000
MAX_IMAGE = 20_000_000
MAX_AGE = 24 * 3600.0
WEEK = 7 * 24 * 3600.0
TEXT_TYPES = ("text/", "application/json", "application/xml", "application/xhtml", "application/javascript")


def is_text(ctype: str) -> bool:
    return not ctype or ctype.startswith(TEXT_TYPES) or ctype.endswith(("+xml", "+json"))


class ImageInfo(TypedDict):
    sha256: str
    type: str | None  # the format Pillow reads ("JPEG"), None when it can't
    width: int | None
    height: int | None
    exif_date: str | None  # EXIF DateTimeOriginal or DateTime, as written ("1969:07:20 20:17:00")


class Response(TypedDict):
    url: str  # as asked
    final_url: str  # after redirects
    status: int | None  # None: no answer (DNS, timeout, TLS…) or not asked (robots)
    headers: dict[str, str]  # lower-case names
    text: str | None
    image: ImageInfo | None
    error: str | None  # "robots", "redirects", or the exception's text
    fetched: float  # epoch seconds
    from_cache: bool


def unzipped(raw: bytes, encoding: str) -> bytes:
    """A body some servers gzip though it wasn't asked for (api.panomax.com), as sent otherwise: at most
    MAX_TEXT bytes; one cut short or broken gives what could be read."""
    encoding = encoding.strip().lower()
    if encoding not in ("gzip", "x-gzip", "deflate"):
        return raw
    z = zlib.decompressobj(zlib.MAX_WBITS | 32)  # gzip or zlib, by the header
    try:
        return z.decompress(raw, MAX_TEXT)
    except zlib.error:
        return raw if encoding == "deflate" else b""


def host_of(url: str) -> str:
    return (urllib.parse.urlsplit(url).hostname or "").lower()


def delay_for(host: str) -> float:
    for domain, delay in DELAYS.items():
        if host == domain or host.endswith("." + domain):
            return delay
    return DELAY


def image_info(data: bytes) -> ImageInfo:
    info: ImageInfo = {
        "sha256": hashlib.sha256(data).hexdigest(),
        "type": None,
        "width": None,
        "height": None,
        "exif_date": None,
    }
    try:
        from PIL import Image

        with Image.open(io.BytesIO(data)) as im:
            info["type"] = im.format
            info["width"], info["height"] = im.size
            exif = im.getexif()
            date = exif.get_ifd(0x8769).get(36867) or exif.get(306)  # DateTimeOriginal, else DateTime
            info["exif_date"] = str(date).strip() if date else None
    except Exception:  # noqa: BLE001 - not an image Pillow reads: the hash is still useful
        pass
    return info


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args: object, **kwargs: object) -> None:  # noqa: ANN002, ANN003
        return None


class Fetcher:
    def __init__(
        self,
        cache_dir: Path,
        refresh: bool = False,
        clock: Callable[[], float] = time.monotonic,
        sleep: Callable[[float], None] = time.sleep,
        delay: Callable[[str], float] = delay_for,
        timeout: float = TIMEOUT,
    ) -> None:
        self.cache_dir = cache_dir
        self.refresh = refresh
        self.clock, self.sleep, self.delay, self.timeout = clock, sleep, delay, timeout
        self.opener = urllib.request.build_opener(_NoRedirect)
        self._lock = threading.Lock()
        self._host_locks: dict[str, threading.Lock] = {}
        self._last: dict[str, float] = {}
        self._robots: dict[str, urllib.robotparser.RobotFileParser | str] = {}
        self._open = threading.BoundedSemaphore(MAX_HOSTS)
        self.requests = 0  # sent over the network, for the report

    # The cache

    def _path(self, url: str, referer: str | None, body: bool) -> Path:
        key = hashlib.sha256(f"{url}\n{referer or ''}\n{body}".encode()).hexdigest()
        return self.cache_dir / key[:2] / f"{key}.json"

    def _cached(self, path: Path, max_age: float) -> Response | None:
        if self.refresh or not path.exists():
            return None
        try:
            r: Response = json.loads(path.read_text())
        except (OSError, ValueError):
            return None
        if time.time() - r["fetched"] > max_age:
            return None
        r["from_cache"] = True
        return r

    def _store(self, path: Path, r: Response) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(f".{threading.get_ident()}.tmp")
        tmp.write_text(json.dumps(r, ensure_ascii=False))
        tmp.replace(path)

    # Politeness

    def _host_lock(self, host: str) -> threading.Lock:
        with self._lock:
            return self._host_locks.setdefault(host, threading.Lock())

    def _raw(self, url: str, referer: str | None, body: bool) -> Response:
        """One request, no redirects followed, waiting for the host's turn."""
        host = host_of(url)
        headers = {"User-Agent": USER_AGENT, "Accept": "*/*", "Accept-Language": "de-CH,de,en,fr,it"}
        if referer:
            headers["Referer"] = referer
        r: Response = {
            "url": url,
            "final_url": url,
            "status": None,
            "headers": {},
            "text": None,
            "image": None,
            "error": None,
            "fetched": time.time(),
            "from_cache": False,
        }
        with self._host_lock(host), self._open:
            wait = self._last.get(host, -1e9) + self.delay(host) - self.clock()
            if wait > 0:
                self.sleep(wait)
            try:
                self.requests += 1
                req = urllib.request.Request(url, headers=headers)
                try:
                    resp = self.opener.open(req, timeout=self.timeout)
                except urllib.error.HTTPError as e:  # 3xx (not followed here), 4xx, 5xx
                    resp = e
                with resp:
                    r["status"] = resp.status
                    r["headers"] = {k.lower(): v for k, v in resp.headers.items()}
                    ctype = r["headers"].get("content-type", "").split(";")[0].strip().lower()
                    if body and ctype.startswith("image/"):
                        r["image"] = image_info(resp.read(MAX_IMAGE))
                    elif body and is_text(ctype):
                        raw = unzipped(resp.read(MAX_TEXT), r["headers"].get("content-encoding", ""))
                        charset = resp.headers.get_content_charset() or "utf-8"
                        try:
                            r["text"] = raw.decode(charset, errors="replace")
                        except LookupError:
                            r["text"] = raw.decode("utf-8", errors="replace")
            except Exception as e:  # noqa: BLE001 - DNS, refused, timeout, TLS, a broken answer: all "no answer"
                r["error"] = f"{type(e).__name__}: {e}"[:300]
            finally:
                self._last[host] = self.clock()
        return r

    def _robots_for(self, url: str) -> urllib.robotparser.RobotFileParser | str:
        """The host's rules, or the error text when the host gave no answer at all."""
        parts = urllib.parse.urlsplit(url)
        origin = f"{parts.scheme}://{parts.netloc}"
        with self._host_lock(f"robots:{origin}"):
            if origin in self._robots:
                return self._robots[origin]
            robots_url = origin + "/robots.txt"
            path = self._path(robots_url, None, True)
            r = self._cached(path, MAX_AGE)
            if r is None:
                r = self._raw(robots_url, None, True)
                # a robots.txt behind a redirect (http → https, a www.): follow it once, on any host
                location = r["headers"].get("location")
                if r["status"] in (301, 302, 303, 307, 308) and location:
                    r2 = self._raw(urllib.parse.urljoin(robots_url, location), None, True)
                    r2["url"] = robots_url
                    r = r2
                self._store(path, r)
            rp = urllib.robotparser.RobotFileParser(robots_url)
            status = r["status"]
            if status is None:
                rules: urllib.robotparser.RobotFileParser | str = r["error"] or "no answer"
            else:
                if status in (401, 403) or status >= 500:
                    rp.parse(["User-agent: *", "Disallow: /"])
                elif status >= 400:
                    rp.parse([])
                else:
                    rp.parse((r["text"] or "").splitlines())
                rules = rp
            self._robots[origin] = rules
            return rules

    # The API

    def get(
        self, url: str, referer: str | None = None, max_age: float = MAX_AGE, body: bool = True
    ) -> Response:
        """GET url politely, redirects followed; from the cache when it's young enough.

        body=False: the status and headers only (the body isn't read, nor cached)."""
        path = self._path(url, referer, body)
        cached = self._cached(path, max_age)
        if cached is not None:
            return cached
        current, cross = url, 0
        r: Response | None = None
        for _ in range(MAX_REDIRECTS + 1):
            rules = self._robots_for(current)
            if isinstance(rules, str):  # the host doesn't answer: the page wouldn't either
                r = self._failed(url, current, rules)
                break
            if not rules.can_fetch(USER_AGENT, current):
                r = self._failed(url, current, "robots")
                break
            r = self._raw(current, referer, body)
            location = r["headers"].get("location")
            if r["status"] not in (301, 302, 303, 307, 308) or not location:
                break
            nxt = urllib.parse.urljoin(current, location)
            if host_of(nxt) != host_of(current):
                cross += 1
                if cross > MAX_CROSS_HOST:
                    r["error"] = "redirects"
                    break
            current = nxt
        else:
            assert r is not None
            r["error"] = "redirects"
        assert r is not None
        r["url"], r["final_url"] = url, current
        self._store(path, r)
        return r

    def _failed(self, url: str, at: str, error: str) -> Response:
        return {
            "url": url,
            "final_url": at,
            "status": None,
            "headers": {},
            "text": None,
            "image": None,
            "error": error,
            "fetched": time.time(),
            "from_cache": False,
        }


def by_host[T, R](items: Iterable[T], url: Callable[[T], str], work: Callable[[T], R]) -> list[R]:
    """work(item) for every item, the items of one host one after the other, MAX_HOSTS hosts at once.

    The results come back in the items' order."""
    groups: dict[str, list[int]] = {}
    listed = list(items)
    for i, item in enumerate(listed):
        groups.setdefault(host_of(url(item)), []).append(i)
    results: list[R | None] = [None] * len(listed)

    def run(indices: list[int]) -> None:
        for i in indices:
            results[i] = work(listed[i])

    with ThreadPoolExecutor(MAX_HOSTS) as pool:
        for f in [pool.submit(run, idx) for idx in groups.values()]:
            f.result()
    return results  # type: ignore[return-value] - every slot filled


def utc(epoch: float) -> str:
    return dt.datetime.fromtimestamp(epoch, dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
