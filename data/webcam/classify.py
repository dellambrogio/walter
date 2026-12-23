"""A link's verdict: what visiting it finds (spec R9, rules in order, the first that matches wins), whether
its image is renewed (R11), whether it can be shown from another site (R12).

A page can hold several cameras (a resort's webcam page): visit() gives one Finding per camera found on it.
"""

import datetime as dt
import email.utils
import html as htmllib
import re
import sys
import time
from collections.abc import MutableMapping
from pathlib import Path
from typing import TypedDict
from urllib.parse import urljoin
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).parent))
import hosts  # noqa: E402
import viewers  # noqa: E402
import workers  # noqa: E402
from fetch import WEEK, Getter, Response, utc  # noqa: E402
from model import Image, Verdict  # noqa: E402
from pages import WEBCAM_WORDS, parse, same_site  # noqa: E402

FRESH = 24 * 3600.0  # an image older than this is stale
WIDE = 640  # px: a page's big image from its own site counts as its webcam
SMALL = 200  # px: a page's image narrower than this is a button, or a thumbnail of another page's camera
MAX_IMAGES = 3  # cameras taken from a page's images
MAX_TRIED = 8  # images loaded to find them
MAX_FRAMES = 3  # iframes looked into per page
FOREIGN = "https://example.org/"  # the Referer of the hotlink check
SWISS = ZoneInfo("Europe/Zurich")
CAPTCHA = re.compile(
    r"captcha|cf-chl-|challenge-platform|just a moment\.\.\.|are you a robot|ddos-guard", re.I
)
LIVE = re.compile(
    r"web-?cams?|(?<![a-z])live(?![a-z])|(?<![a-z])cams?(?![a-z])|kamera|caméra|telecamera", re.I
)
URL_DATE = re.compile(
    r"(?<!\d)(20\d\d)[-_/]?(0[1-9]|1[0-2])[-_/]?([0-3]\d)"  # the date
    r"(?:[-_/T ]?([0-2]\d)[-_:]?([0-5]\d)(?:[-_:]?([0-5]\d))?)?(?!\d)"  # the time, if any
)
SCRIPT = re.compile(r"<(script|style)\b.*?</\1>", re.I | re.S)
# an image's URL anywhere in a page: a script's gallery, a CSS background, a lazy-loading attribute
IMAGE_URL = re.compile(r"""["'(]([^"'()\s<>]+?\.(?:jpe?g|webp)(?:\?[^"'()\s<>]*)?)["')]""", re.I)
# iframes that are never a camera
NO_CAMERA_FRAME = re.compile(
    r"googletagmanager|google\.[a-z]+/(maps|recaptcha)|maps\.google|facebook\.", re.I
)
LOGO = re.compile(r"(?<![a-z])logos?(?![a-z])", re.I)  # in the path: cam.php?logo=0 is a camera
TAG = re.compile(r"<[^>]+>")


class Facts(TypedDict):
    """What a page's HTML says, all that the rules ask of it (facts())."""

    challenge: bool  # a captcha or bot-check page
    live: bool  # its first words say webcam, cam or live
    webcam: bool  # its text says webcam
    viewers: list[viewers.Viewer]
    said: list[str]  # images whose URL or alt says webcam / cam / live
    others: list[str]  # its site's other images
    in_source: list[str]  # image URLs that say so elsewhere in the source
    srcs: list[str]  # every image and iframe URL
    frames: list[str]  # iframes that may show its camera


class Finding(TypedDict):
    url: str  # the link visited
    page: str  # where it led (after redirects)
    verdict: Verdict
    image: Image | None
    viewer: viewers.Viewer | None
    status: int | None
    note: str | None
    checked: str  # UTC, ISO


class Seen(TypedDict):
    """An image as a run saw it (the database keeps them for the next run's hash check)."""

    sha256: str
    fetched: float  # epoch: when that answer was fetched
    updated: float | None
    renewed: bool | None
    note: str | None
    every_min: int | None  # minutes between two updates, once two runs have seen them


def visible_text(html: str) -> str:
    return " ".join(TAG.sub(" ", SCRIPT.sub(" ", html)).split())


def finding(url: str, r: Response | None, verdict: Verdict, note: str | None = None) -> Finding:
    return {
        "url": url,
        "page": r["final_url"] if r else url,
        "verdict": verdict,
        "image": None,
        "viewer": None,
        "status": r["status"] if r else None,
        "note": note,
        "checked": utc(r["fetched"] if r else time.time()),
    }


# R11: renewed?


def http_date(value: str | None) -> float | None:
    if not value:
        return None
    try:
        return email.utils.parsedate_to_datetime(value).timestamp()
    except (TypeError, ValueError):
        return None


def exif_date(value: str | None) -> float | None:
    """EXIF's "1969:07:20 20:17:00", no time zone: taken as Swiss time."""
    if not value:
        return None
    try:
        return dt.datetime.strptime(value[:19], "%Y:%m:%d %H:%M:%S").replace(tzinfo=SWISS).timestamp()
    except ValueError:
        return None


def url_date(url: str) -> float | None:
    """A date (and time) in an image's URL (…/2026/12/09/1430.jpg, cam_20261209_1430.jpg), as Swiss time:
    the last one in the URL that is a real date."""
    for m in reversed(list(URL_DATE.finditer(url))):
        y, mo, d, h, mi, s = (int(g) if g else 0 for g in m.groups())
        try:
            return dt.datetime(y, mo, d, h, mi, s, tzinfo=SWISS).timestamp()
        except ValueError:
            continue
    return None


def renewal(r: Response, seen: Seen | None) -> Seen:
    """Whether an image answer is renewed, when it was updated and why: by its Last-Modified, else its EXIF
    date, else a date in its URL, else its hash against the last run's (renewed None: no way to tell yet)."""
    assert r["image"] is not None
    if seen and seen["fetched"] == r["fetched"]:  # the same answer (from the cache): the same outcome
        return seen
    now = r["fetched"]
    sha = r["image"]["sha256"]
    out: Seen = {
        "sha256": sha,
        "fetched": now,
        "updated": None,
        "renewed": None,
        "note": None,
        "every_min": None,
    }
    updated = (
        http_date(r["headers"].get("last-modified"))
        or exif_date(r["image"]["exif_date"])
        or url_date(r["final_url"])
    )
    if updated is not None:
        out["updated"], out["renewed"] = updated, now - updated < FRESH
    elif seen is None:
        out["note"] = "renewal unknown: no date, no earlier run"
    elif seen["sha256"] != sha:
        out["updated"], out["renewed"], out["note"] = (
            now,
            True,
            "renewed: its hash changed since the last run",
        )
    else:
        out["updated"], out["renewed"], out["note"] = seen["updated"], False, "the same image as the last run"
    if seen:
        out["every_min"] = every_min(seen, out) or seen["every_min"]
    return out


def every_min(before: Seen, now: Seen) -> int | None:
    """Minutes between two updates, the last run's and this one's, when both are known."""
    if before["updated"] and now["updated"] and 0 < now["updated"] - before["updated"] < FRESH:
        return round((now["updated"] - before["updated"]) / 60)
    return None


def hotlink(fetcher: Getter, image: Image) -> None:
    """R12: the image once more, with another site as Referer: an image of the same size → ok."""

    def shown(r: Response) -> bool:
        size = (r["image"]["width"], r["image"]["height"]) if r["image"] else None
        return r["status"] == 200 and size == (image["width"], image["height"])

    r = fetcher.get(image["url"], referer=FOREIGN, max_age=WEEK)  # a site's rule on it changes rarely
    if r["from_cache"] and not shown(r):
        r = fetcher.get(image["url"], referer=FOREIGN, max_age=0)
    if r["status"] is not None:
        image["hotlink"] = "ok" if shown(r) else "refused"


def image_finding(
    fetcher: Getter, url: str, page: Response, img: Response, stable: bool, state: MutableMapping[str, Seen]
) -> Finding:
    assert img["image"] is not None
    now = renewal(img, state.get(img["final_url"]))
    state[img["final_url"]] = now
    image: Image = {
        "url": img["final_url"],
        "stable_url": stable,
        "type": img["headers"].get("content-type", "").split(";")[0] or None,
        "width": img["image"]["width"],
        "height": img["image"]["height"],
        "updated": utc(now["updated"]) if now["updated"] else None,
        "every_min": now["every_min"],
        "hotlink": "unknown",
    }
    verdict: Verdict = "stale" if now["renewed"] is False else ("image" if stable else "image-changing")
    if verdict != "stale":
        hotlink(fetcher, image)
    f = finding(url, page, verdict, now["note"])
    f["image"] = image
    return f


def current(r: Response) -> bool:
    """Whether a Roundshot's picture is there and renewed. Its link redirects to the newest one, on a host
    whose robots.txt keeps crawlers out: it isn't loaded, the time in its URL says when it was taken
    (storage2.roundshot.com/<id>/2026-12-23/11-20-00/…)."""
    if r["error"] == "robots" and r["final_url"] != r["url"]:
        taken = url_date(r["final_url"])
    elif r["status"] == 200 and r["image"]:
        taken = http_date(r["headers"].get("last-modified"))
    else:
        return False
    return taken is not None and r["fetched"] - taken < FRESH


def with_stills(fetcher: Getter, found: list[viewers.Viewer], r: Response) -> list[viewers.Viewer]:
    """The viewers, each Roundshot page with the picture it names, when that is there and renewed: a camera
    that is down keeps its last one. One camera linked in two ways (its page, its picture) counts once.
    r: the page they were found on, a Roundshot page itself or not."""
    out: list[viewers.Viewer] = []
    stills: set[str] = set()
    for v in found:
        if v["kind"] == "roundshot" and v["still"] is None:
            own = viewers.viewer(r["final_url"]) == v
            page = r if own else fetcher.get(f"https://{v['id']}/")
            still = viewers.roundshot_still(page["final_url"], page["text"] or "")
            if still and page["status"] == 200 and current(fetcher.get(still)):
                v = viewers.Viewer(kind=v["kind"], id=v["id"], still=still)
        if v["still"] in stills:
            continue
        if v["still"]:
            stills.add(v["still"])
        out.append(v)
    return out


# The rules


def challenge(html: str, visible: str) -> bool:
    """A captcha or bot-check page: short, and saying so."""
    return bool(CAPTCHA.search(html[:20000])) and len(visible) < 2000


def in_source(page: str, html: str) -> list[str]:
    """The image URLs that say webcam / cam / live anywhere in a page's source."""
    found: dict[str, None] = {}
    for m in IMAGE_URL.finditer(html.replace("\\/", "/").replace("\\u0026", "&")):
        url = urljoin(page, htmllib.unescape(m.group(1)).strip())
        if (
            url.startswith(("http://", "https://"))
            and "\\" not in url
            and LIVE.search(url)
            and not LOGO.search(url.split("?")[0])
        ):
            found[url] = None
    return list(found)


def facts(page: str, html: str) -> Facts:
    """Everything the rules need from a page, read at once: the crawl's heaviest work (workers.py)."""
    visible = visible_text(html)
    said: dict[str, None] = {}
    others: dict[str, None] = {}
    frames: dict[str, None] = {}
    srcs: dict[str, None] = {}
    for tag, src, alt in parse(html):
        try:
            url = urljoin(page, src.strip())
        except ValueError:  # not a URL ("http://[…")
            continue
        srcs[url] = None
        web = url.startswith(("http://", "https://"))
        if tag == "iframe" and web and not NO_CAMERA_FRAME.search(url):
            frames[url] = None
        if tag not in ("img", "source") or not web:
            continue
        if url.lower().split("?")[0].endswith((".svg", ".gif", ".ico")) or LOGO.search(url.split("?")[0]):
            continue
        if LIVE.search(url + " " + alt):
            said[url] = None
        elif same_site(url, page):
            others[url] = None
    return {
        "challenge": challenge(html, visible),
        "live": bool(LIVE.search(visible[:5000])),
        "webcam": bool(WEBCAM_WORDS.search(visible)),
        "viewers": viewers.in_page(html),
        "said": list(said),
        "others": list(others),
        "in_source": in_source(page, html),
        "srcs": list(srcs),
        "frames": list(frames),
    }


def read(r: Response) -> Facts:
    return workers.run(facts, r["final_url"], r["text"] or "")


def page_images(fetcher: Getter, page: Facts, big: bool = True) -> list[tuple[str, Response]]:
    """Up to MAX_IMAGES of a page's images that look like its webcam, by URL, loaded: the URL or alt says
    webcam / cam / live; when none of those is one (they don't load, or are SMALL), one whose URL says so
    elsewhere in the page (a script, a CSS background); when no image says so at all (and if big), a big one
    (≥ WIDE px) from the page's own site."""

    def loaded(urls: list[str], tried: int, wide: int) -> list[tuple[str, Response]]:
        found: list[tuple[str, Response]] = []
        for url in urls[:tried]:
            img = fetcher.get(url)
            if img["image"] is None:
                continue
            width = img["image"]["width"]
            if width is None and wide == WIDE or width is not None and width < wide:
                continue
            found.append((url, img))
            if len(found) == MAX_IMAGES:
                break
        return found

    if page["said"] or page["in_source"]:
        return loaded(page["said"], MAX_TRIED, SMALL) or loaded(page["in_source"], MAX_TRIED, SMALL)
    return loaded(page["others"], MAX_IMAGES, WIDE) if big else []


def without_query(fetcher: Getter, img: Response) -> Response | None:
    """An image's answer without its URL's query (a time against caches: cam.jpg?t=1766443200), when the
    site gives the same image that way: a URL that stays."""
    bare = img["final_url"].split("?")[0]
    if bare == img["final_url"] or img["image"] is None:
        return None
    r = fetcher.get(bare)
    if r["status"] != 200 or r["image"] is None or not r["image"]["width"]:
        return None
    same = all(r["image"][k] == img["image"][k] for k in ("type", "width", "height"))
    return r if same else None


def shown_images(
    fetcher: Getter, url: str, page: Response, seen: Facts, big: bool, state: MutableMapping[str, Seen]
) -> list[Finding]:
    """The cameras among a page's images."""
    images = page_images(fetcher, seen, big)
    if not images:
        return []
    # the page a second time: do the images' URLs stay?
    again = read(fetcher.get(page["final_url"], max_age=WEEK, load=2))
    srcs = {*again["srcs"], *again["in_source"]}
    out = []
    for src, img in images:
        stable = src in srcs
        bare = None if stable else without_query(fetcher, img)
        out.append(image_finding(fetcher, url, page, bare or img, stable or bare is not None, state))
    return out


def visit(
    fetcher: Getter, url: str, context: str = "", state: MutableMapping[str, Seen] | None = None
) -> list[Finding]:
    """The findings of one link. context: what its source says about it (a name, the link's text), for the
    rules that ask whether it is about webcams. state: the images as last seen, updated."""
    state = state if state is not None else {}
    host = (url.split("/")[2] if "://" in url else "").split(":")[0].lower()
    # 0. may only be linked; known not to be a camera
    if hosts.link_only(host):
        r = fetcher.get(url, body=False)
        ok = r["status"] is not None and r["status"] < 400
        return [
            finding(
                url, r, "link-only" if ok else "dead", None if ok else r["error"] or f"HTTP {r['status']}"
            )
        ]
    if hosts.not_webcam(host):
        return [finding(url, None, "not-webcam", "a host known not to be a camera")]

    r = fetcher.get(url)
    # 1. refused
    if r["error"] == "robots":
        return [finding(url, r, "blocked", "robots.txt")]
    if r["status"] in (401, 403, 429):
        return [finding(url, r, "blocked", f"HTTP {r['status']}")]
    page = read(r)
    if page["challenge"]:
        return [finding(url, r, "blocked", f"HTTP {r['status']}, a challenge page")]
    # 2. no answer
    if r["status"] is None or r["status"] >= 400:
        return [finding(url, r, "dead", r["error"] or f"HTTP {r['status']}")]

    # 3. a known viewer: the URL, or what the page embeds
    about_webcams = page["live"] or bool(LIVE.search(url + " " + context))
    own = viewers.viewer(r["final_url"]) or viewers.viewer(url)
    found = [own] if own else page["viewers"]
    # a YouTube video is a webcam only on a page about webcams, or as a /live/ link
    found = [v for v in found if v["kind"] != "youtube" or about_webcams or "/live/" in url]
    if found:
        out = []
        for v in with_stills(fetcher, found, r):
            f = finding(url, r, "viewer")
            f["viewer"] = v
            out.append(f)
        return out

    # 4. the URL is an image
    if r["image"] is not None:
        return [image_finding(fetcher, url, r, r, True, state)]

    # 5. the page's images
    # a big image counts only on a link that says webcam (its URL, or its source's words): else a shop's or a
    # tourist office's photo would pass for one
    big = bool(WEBCAM_WORDS.search(url + " " + r["final_url"] + " " + context))
    out = shown_images(fetcher, url, r, page, big, state)
    if out:
        return out
    # or in an iframe, on a link that says webcam
    for src in page["frames"][:MAX_FRAMES] if big else []:
        inner = fetcher.get(src)
        if inner["status"] != 200:
            continue
        if inner["image"] is not None:
            out.append(image_finding(fetcher, url, r, inner, True, state))
            continue
        inside = read(inner)
        embedded = [v for v in inside["viewers"] if v["kind"] != "youtube" or about_webcams]
        for v in with_stills(fetcher, embedded, inner):
            f = finding(url, r, "viewer")
            f["viewer"] = v
            out.append(f)
        if not out:
            out = shown_images(fetcher, url, inner, inside, False, state)
            for f in out:
                f["page"] = r["final_url"]
        if out:
            break
    if out:
        return out

    # 6. a page about webcams without an image we could find; or no webcam at all
    if page["webcam"] or WEBCAM_WORDS.search(url + " " + context):
        return [finding(url, r, "page-only")]
    return [finding(url, r, "not-webcam")]
