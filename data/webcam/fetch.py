"""The webcam crawler's polite HTTP client, with its cache (store.py).

- robots.txt is read per host and obeyed (a 401 or 403 on it, or a 5xx: the whole host is off limits;
  another 4xx: no rules), its Crawl-delay too (MAX_DELAY at most); a refusal by this machine's own proxy says
  nothing about the site: it's "no answer" (error "proxy: …"), never cached;
- one request at a time per host, DELAY seconds apart (less for the hosts in DELAYS), and at most PER_DOMAIN
  at a time for the hosts of one domain (*.roundshot.com); a host that answers 429 or 503 is asked once more
  after its Retry-After, and half as often from then on;
- the crawler works on MAX_HOSTS hosts at once (by_host), nearly all of them waiting for their turn, and has
  at most MAX_OPEN requests open; reading the pages is for other processes (workers.py);
- TIMEOUT seconds without a byte, MAX_READ for a whole answer; redirects followed by hand: at most
  MAX_REDIRECTS hops, MAX_CROSS_HOST of them to another host (each new host's robots.txt and delay apply);
- a generic User-Agent, no contact details;
- every answer is kept: status, headers, the text of a page (up to MAX_TEXT bytes) and, of an image, only its
  hash, type, size and EXIF date: images are never stored. An answer is used while younger than its max_age
  (MAX_AGE, the caller can ask for more); an older one is asked again with its ETag or Last-Modified, and
  holds on when the site says it hasn't changed (304). refresh=True ignores the cache.
"""

import datetime as dt
import hashlib
import io
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import zlib
from collections.abc import Callable, Iterable
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any, Protocol, TypedDict

sys.path.insert(0, str(Path(__file__).parent))
from store import Store  # noqa: E402

USER_AGENT = "webcam-crawler/0.1"
DELAY = 2.0  # seconds between two requests to the same host
DELAYS = {"schweizmobil.ch": 1.0}  # host (or its parent domain) → its delay
MAX_DELAY = 60.0  # the longest delay a site gets, its Crawl-delay or after 429s
MAX_HOSTS = 128
MAX_OPEN = 32
PER_DOMAIN = 4
RETRY_WAIT = 10.0  # after a 429 or 503 without a Retry-After
TIMEOUT = 20.0
MAX_READ = 60.0  # a whole body, for a site that sends it drop by drop
MAX_REDIRECTS = 5
MAX_CROSS_HOST = 2
MAX_TEXT = 2_000_000
MAX_IMAGE = 20_000_000
MAX_AGE = 24 * 3600.0
WEEK = 7 * 24 * 3600.0
# what this machine's outgoing proxy answers, in the site's place, for a host it doesn't let through
PROXY_REFUSAL = re.compile(r"Request to \S+ \S+ on \S+ not allowed by policy\s*")
BUSY = (429, 503)
# no answer, but worth a second try: the resolver was overloaded, the connection was cut
PASSING = re.compile(r"Temporary failure in name resolution|Connection reset|RemoteDisconnected")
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


class Getter(Protocol):
    """What the crawler's parts need of a Fetcher (the tests have made-up ones)."""

    def get(
        self, url: str, referer: str | None = None, max_age: float = ..., body: bool = True, load: int = 1
    ) -> Response: ...


def proxy_refused(r: Response) -> bool:
    """The answer is the outgoing proxy's refusal, not the site's."""
    if r["status"] is None:
        error = r["error"] or ""
        return error.startswith("proxy: ") or "Tunnel connection failed" in error
    return r["status"] == 403 and PROXY_REFUSAL.fullmatch(r["text"] or "") is not None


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


def domain_of(host: str) -> str:
    """The domain whose hosts share PER_DOMAIN: the last two labels (an IP address: itself)."""
    return host if host.replace(".", "").isdigit() or ":" in host else ".".join(host.split(".")[-2:])


def sendable(url: str) -> str:
    """A URL as it can be sent: the host in punycode (graubünden.ch) without stray spaces, and what isn't
    allowed in a path or query (spaces, accents) percent-encoded; what is encoded already stays."""
    parts = urllib.parse.urlsplit(url.strip())
    netloc = "".join(parts.netloc.split())
    if not netloc.isascii():
        host, colon, port = netloc.partition(":")
        netloc = host.encode("idna").decode() + colon + port
    keep = "/:;,@!$&'()*+=~%[]|"
    path, query = urllib.parse.quote(parts.path, keep), urllib.parse.quote(parts.query, keep + "?")
    return urllib.parse.urlunsplit((parts.scheme, netloc, path, query, ""))


def location_of(headers: dict[str, str]) -> str | None:
    """Where a redirect leads. Python reads headers as Latin-1; an address with accents in it is UTF-8."""
    value = headers.get("location")
    if value is None or value.isascii():
        return value
    try:
        return value.encode("latin-1").decode("utf-8")
    except UnicodeError:  # it was Latin-1
        return value


def retry_after(headers: dict[str, str]) -> float:
    """Seconds to wait before asking a busy site again (its Retry-After in seconds; a date: RETRY_WAIT)."""
    value = headers.get("retry-after", "").strip()
    return float(value) if value.isdigit() else RETRY_WAIT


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


class Stopped(BaseException):
    """The crawl is being stopped: no more requests. Not an Exception, so that no "one odd page" keeps it."""


class Fetcher:
    def __init__(
        self,
        store: Store,
        refresh: bool = False,
        clock: Callable[[], float] = time.monotonic,
        sleep: Callable[[float], object] | None = None,
        delay: Callable[[str], float] = delay_for,
        timeout: float = TIMEOUT,
    ) -> None:
        self.store = store
        self.refresh = refresh
        self.clock, self.delay, self.timeout = clock, delay, timeout
        self.stopped = threading.Event()  # set: every get() raises Stopped, the waiting ones at once
        self.sleep = sleep or self.stopped.wait
        self.max_read = MAX_READ
        self.opener = urllib.request.build_opener(_NoRedirect)
        self._lock = threading.Lock()
        self._host_locks: dict[str, threading.Lock] = {}
        self._last: dict[str, float] = {}
        self._robots: dict[str, urllib.robotparser.RobotFileParser | str] = {}
        self._slower: dict[str, float] = {}  # host → the delay its Crawl-delay or its 429s ask for
        self._open = threading.BoundedSemaphore(MAX_OPEN)
        self._domains: dict[str, threading.BoundedSemaphore] = {}
        self.requests = 0  # sent over the network, for the report
        self.refused: set[str] = set()  # the hosts the proxy didn't let through

    # The cache

    def _kept(self, url: str, variant: str) -> Response | None:
        return None if self.refresh else self.store.answer(url, variant)

    def _store(self, variant: str, r: Response) -> None:
        """Keep the answer, unless it's a refusal: the proxy's may be gone by the next run, and robots.txt's
        follows from the host's robots.txt, kept itself (one met after a redirect is kept: where it led)."""
        if r["error"] == "robots" and r["final_url"] == r["url"] or proxy_refused(r):
            return
        self.store.keep(variant, r)

    # Politeness

    def _host_lock(self, host: str) -> threading.Lock:
        with self._lock:
            return self._host_locks.setdefault(host, threading.Lock())

    def _domain(self, host: str) -> threading.BoundedSemaphore:
        with self._lock:
            return self._domains.setdefault(domain_of(host), threading.BoundedSemaphore(PER_DOMAIN))

    def _slow_down(self, host: str, delay: float) -> None:
        """Ask this host less often, for the rest of the run."""
        with self._lock:
            self._slower[host] = min(MAX_DELAY, max(delay, self._slower.get(host, 0.0)))

    def _delay(self, host: str) -> float:
        return max(self.delay(host), self._slower.get(host, 0.0))

    def _raw(
        self, url: str, referer: str | None, body: bool, since: dict[str, str] | None = None
    ) -> Response:
        """One request, no redirects followed; once more when the site is busy or the connection was cut."""
        r = self._once(url, referer, body, since)
        host = host_of(url)
        if r["status"] in BUSY:
            wait = retry_after(r["headers"])
            self._slow_down(host, 2 * self._delay(host))
            if wait > MAX_DELAY:
                return r
            self.sleep(wait)
        elif r["status"] is not None or not PASSING.search(r["error"] or ""):
            return r
        return self._once(url, referer, body, since)

    def _once(self, url: str, referer: str | None, body: bool, since: dict[str, str] | None) -> Response:
        """One request, waiting for the host's turn. since: the headers that ask whether it changed."""
        host = host_of(url)
        headers = {"User-Agent": USER_AGENT, "Accept": "*/*", "Accept-Language": "de-CH,de,en,fr,it"}
        if referer:
            headers["Referer"] = referer
        headers |= since or {}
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
        # wait for the host's turn first, then for a free connection: a waiting host keeps none busy
        with self._host_lock(host):
            wait = self._last.get(host, -1e9) + self._delay(host) - self.clock()
            if wait > 0:
                self.sleep(wait)
            with self._domain(host), self._open:
                if self.stopped.is_set():
                    raise Stopped
                r["fetched"], started = time.time(), time.monotonic()
                size = self._send(url, headers, body, r)
                ms = round((time.monotonic() - started) * 1000)
                self._last[host] = self.clock()
        with self._lock:
            self.requests += 1
        if proxy_refused(r):
            with self._lock:
                self.refused.add(host)
            if r["status"] is not None:
                r["error"] = f"proxy: {(r['text'] or '').strip()}"[:300]
                r["status"], r["text"] = None, None
        self.store.log(host, url, r["status"], size, ms, r["error"])
        return r

    def _send(self, url: str, headers: dict[str, str], body: bool, r: Response) -> int:
        """Send it and fill in r with the answer; the bytes read."""
        raw = b""
        try:
            req = urllib.request.Request(sendable(url), headers=headers)
            try:
                resp = self.opener.open(req, timeout=self.timeout)
            except urllib.error.HTTPError as e:  # 3xx (not followed here), 4xx, 5xx
                resp = e
            with resp:
                r["status"] = resp.status
                r["headers"] = {k.lower(): v for k, v in resp.headers.items()}
                ctype = r["headers"].get("content-type", "").split(";")[0].strip().lower()
                if body and ctype.startswith("image/"):
                    raw = self._read(resp, MAX_IMAGE)
                    r["image"] = image_info(raw)
                elif body and is_text(ctype):
                    raw = unzipped(self._read(resp, MAX_TEXT), r["headers"].get("content-encoding", ""))
                    charset = resp.headers.get_content_charset() or "utf-8"
                    try:
                        r["text"] = raw.decode(charset, errors="replace")
                    except LookupError:
                        r["text"] = raw.decode("utf-8", errors="replace")
        except Exception as e:  # noqa: BLE001 - DNS, refused, timeout, TLS, a broken answer: all "no answer"
            r["status"], r["error"] = None, f"{type(e).__name__}: {e}"[:300]
        return len(raw)

    def _read(self, resp: Any, limit: int) -> bytes:  # noqa: ANN401 - an HTTPResponse, or an HTTPError around one
        raw, end = bytearray(), self.clock() + self.max_read
        while len(raw) < limit and (chunk := resp.read1(min(65536, limit - len(raw)))):
            raw += chunk
            if self.clock() > end:
                raise TimeoutError("the answer took too long")
        return bytes(raw)

    def _robots_for(self, url: str) -> urllib.robotparser.RobotFileParser | str:
        """The host's rules, or the error text when the host gave no answer at all."""
        parts = urllib.parse.urlsplit(url)
        origin = f"{parts.scheme}://{parts.netloc}"
        with self._host_lock(f"robots:{origin}"):
            if origin in self._robots:
                return self._robots[origin]
            robots_url = origin + "/robots.txt"
            r = self._kept(robots_url, "")
            if r is None or time.time() - r["fetched"] > MAX_AGE:
                r = self._raw(robots_url, None, True)
                # a robots.txt behind a redirect (http → https, a www.): follow it once, on any host
                location = location_of(r["headers"])
                if r["status"] in (301, 302, 303, 307, 308) and location:
                    r2 = self._raw(urllib.parse.urljoin(robots_url, location), None, True)
                    r2["url"] = robots_url
                    r = r2
                self._store("", r)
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
                wait = rp.crawl_delay(USER_AGENT)
                if wait:
                    self._slow_down(host_of(url), float(wait))
            self._robots[origin] = rules
            return rules

    # The API

    def get(
        self,
        url: str,
        referer: str | None = None,
        max_age: float = MAX_AGE,
        body: bool = True,
        load: int = 1,
    ) -> Response:
        """GET url politely, redirects followed; from the cache when it's young enough.

        body=False: the status and headers only (the body isn't read). load=2: a second load of the same URL,
        kept apart from the first, to compare the two."""
        if self.stopped.is_set():
            raise Stopped
        variant = " ".join(
            v
            for v in (referer and f"referer={referer}", not body and "head", load > 1 and f"load={load}")
            if v
        )
        kept = self._kept(url, variant)
        if kept is not None and time.time() - kept["fetched"] <= max_age:
            return kept
        since: dict[str, str] = {}
        if kept is not None and kept["status"] == 200 and body and load == 1:
            for asked, header in (("If-None-Match", "etag"), ("If-Modified-Since", "last-modified")):
                if kept["headers"].get(header):
                    since[asked] = kept["headers"][header]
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
            r = self._raw(current, referer, body, since if kept and current == kept["final_url"] else None)
            if r["status"] == 304 and kept is not None:  # not changed: the answer we have, as of now
                headers = {**kept["headers"], **r["headers"]}
                r = {**kept, "headers": headers, "fetched": r["fetched"], "from_cache": False}
                break
            location = location_of(r["headers"])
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
        self._store(variant, r)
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
    """work(item) for every item, the items of one host one after the other, MAX_HOSTS hosts at once, those
    with the most items first (the others fill the time around them).

    The results come back in the items' order. Stopped (Ctrl-C) or failed: what is running ends, the rest
    isn't started."""
    groups: dict[str, list[int]] = {}
    listed = list(items)
    for i, item in enumerate(listed):
        groups.setdefault(host_of(url(item)), []).append(i)
    results: list[R | None] = [None] * len(listed)
    stop = threading.Event()

    def run(indices: list[int]) -> None:
        for i in indices:
            if stop.is_set():
                return
            results[i] = work(listed[i])

    with ThreadPoolExecutor(MAX_HOSTS) as pool:
        try:
            order = sorted(groups.values(), key=len, reverse=True)
            for f in as_completed([pool.submit(run, idx) for idx in order]):  # the first failure at once
                f.result()
        except BaseException:
            stop.set()
            pool.shutdown(wait=False, cancel_futures=True)
            raise
    return results  # type: ignore[return-value] - every slot filled


def utc(epoch: float) -> str:
    return dt.datetime.fromtimestamp(epoch, dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
