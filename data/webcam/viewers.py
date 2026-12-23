"""The webcam viewers the crawler knows: a JavaScript viewer (or a video) from a known maker, and how to read
the camera's id from its URL. A new kind is one row of VIEWERS.
"""

import re
import sys
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).parent))
from model import Viewer  # noqa: E402


@dataclass(frozen=True)
class Kind:
    kind: str
    url: re.Pattern[str]  # matches the whole URL; its group "id" is the camera's id
    still: str | None  # a still image by id ({id}), when one is known; None: to check, or a video
    skip: frozenset[str] = frozenset()  # ids that are the maker's own pages, not a camera


def p(pattern: str) -> re.Pattern[str]:
    return re.compile(pattern, re.I)


VIEWERS = (
    # the latest panorama by the backend's hex id (as MeteoSwiss's: app/src/data_providers/meteoswiss/)
    Kind(
        "roundshot",
        p(r"https?://backend\.roundshot\.com/cams/(?P<id>[0-9a-f]{8,})"),
        "https://backend.roundshot.com/cams/{id}/thumbnail",
    ),
    # the same under a customer's own name, by a number
    Kind(
        "roundshot",
        p(r"https?://(?P<id>(?!backend\.)[a-z0-9-]+\.roundshot\.com/cams/(?:[0-9a-f]{8,}|\d+))"),
        "https://{id}/thumbnail",
    ),
    # a camera's page: <name>.roundshot.com[/<sub>]; the page names its still (roundshot_still)
    Kind(
        "roundshot",
        p(r"https?://(?P<id>[a-z0-9-]+\.roundshot\.com(?:/(?!#)[a-z0-9_-]+)?)"),
        None,
        frozenset(
            {
                f"{n}.roundshot.com"
                for n in ("www", "backend", "static", "api", "storage", *(f"storage{i}" for i in range(10)))
            }
        ),
    ),
    Kind(
        "panomax",
        p(r"https?://(?:share\.)?panomax\.com/(?P<id>[a-z0-9_-]+)"),
        None,
        frozenset({"de", "en", "fr", "it", "about", "webcams"}),
    ),
    Kind(
        "panomax",
        p(r"https?://(?P<id>[a-z0-9-]+)\.panomax\.com"),
        None,
        frozenset({"www", "share", "api", "panodata"}),
    ),
    Kind("feratel", p(r"https?://webtv\.feratel\.com/webtv/\?.*?\bcam=(?P<id>\d+)"), None),
    Kind(
        "feratel",
        p(r"https?://(?:www\.)?feratel\.[a-z]+/.*?webcams?/(?P<id>[a-z0-9/_-]+?)(?:\.html)?/?(?:[?#].*)?$"),
        None,
    ),
    Kind(
        "foto-webcam",
        p(r"https?://(?:www\.)?foto-webcam\.eu/webcam/(?P<id>[a-z0-9_-]+)"),
        "https://www.foto-webcam.eu/webcam/{id}/current/1920.jpg",
    ),
    Kind(
        "youtube",
        p(
            r"https?://(?:www\.|m\.)?youtube(?:-nocookie)?\.com/(?:watch\?(?:.*&)?v=|embed/|live/)(?P<id>[\w-]{11})"
        ),
        None,
    ),
    Kind("youtube", p(r"https?://youtu\.be/(?P<id>[\w-]{11})"), None),
    Kind("yellow", p(r"https?://(?:api\.)?yellow\.camera/.*?(?P<id>[0-9a-f]{8}-[0-9a-f-]{27})"), None),
    Kind("yellow", p(r"https?://(?:www\.)?webcamera\.io/.*?(?:webcam|cam)/(?P<id>[a-z0-9_-]+)"), None),
)
# the picture a Roundshot page gives for sharing: <meta property="og:image" content="/cams/1268">
ROUNDSHOT_META = re.compile(
    r"""<meta\b[^>]*\bcontent=["'](?:https?://[a-z0-9.-]+)?/cams/([0-9a-f]{8,}|\d+)(?=["'/?])""", re.I
)
ROUNDSHOT_HEX = re.compile(r"backend\.roundshot\.com/cams/([0-9a-f]{8,})", re.I)


def viewer(url: str) -> Viewer | None:
    """The viewer a URL is, with its camera id; None when it's none of the known ones."""
    for kind in VIEWERS:
        m = kind.url.match(url.strip())
        if m and m.group("id").lower().split("/")[0] not in kind.skip:
            id_ = m.group("id")
            return {"kind": kind.kind, "id": id_, "still": kind.still.format(id=id_) if kind.still else None}
    return None


def roundshot_still(page: str, html: str) -> str | None:
    """The latest picture of the camera a Roundshot page (its URL and source) shows, if the page names it."""
    m = ROUNDSHOT_META.search(html)
    return f"https://{urlsplit(page).netloc}/cams/{m.group(1)}/thumbnail" if m else None


def in_page(html: str) -> list[Viewer]:
    """The viewers a page embeds or links (iframe, script, a), each once."""
    found: dict[tuple[str, str], Viewer] = {}
    for url in re.findall(r"""https?://[^\s"'<>\\]+""", html):
        v = viewer(url)
        if v:
            found.setdefault((v["kind"], v["id"].lower()), v)
    # a Roundshot page names its backend id: its latest panorama, as MeteoSwiss's
    for hex_id in ROUNDSHOT_HEX.findall(html):
        v = viewer(f"https://backend.roundshot.com/cams/{hex_id}")
        if v:
            found.setdefault(("roundshot", hex_id.lower()), v)
    return list(found.values())
