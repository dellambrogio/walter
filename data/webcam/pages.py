"""Reading a page's HTML: its links, images and iframes, and the words that say it is about webcams."""

import re
from html.parser import HTMLParser

from fetch import host_of

# not "camera" alone: in Italian it's a room (hotel pages: "camera doppia"); the French needs its accent
WEBCAM_WORDS = re.compile(
    r"web-?cams?|live-?cams?|(?<![a-z])cams?(?![a-z])|kamera|caméra|telecamera|webkam"
    r"|roundshot|panomax|feratel|foto-webcam|panocam|wettercam|bergcam|skicam|livebild",
    re.I,
)

SRC = ("src", "data-src", "data-lazy-src", "data-original", "data-lazy")


class Anchors(HTMLParser):
    """A page's links (a href, with their text), iframes and images (src, alt)."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.found: list[tuple[str, str, str]] = []  # (tag, url, text)
        self._a: list[str] | None = None
        self._href = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: v or "" for k, v in attrs}
        if tag == "a" and a.get("href"):
            self._a, self._href = [a.get("title", "")], a["href"]
        elif tag in ("iframe", "img", "source"):
            # a lazy-loaded one has its URL elsewhere, and nothing or a data: placeholder in src
            srcs = [a[k] for k in SRC if a.get(k) and not a[k].startswith(("data:", "about:"))]
            if not srcs and (a.get("srcset") or a.get("data-srcset")):
                sets = a.get("srcset") or a.get("data-srcset") or ""
                srcs = [c.split()[0] for c in sets.split(", ") if c.strip()][-1:]  # the last: the largest
            if srcs:
                self.found.append((tag, srcs[0], a.get("alt", "") + " " + a.get("title", "")))

    def handle_data(self, data: str) -> None:
        if self._a is not None:
            self._a.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self._a is not None:
            self.found.append(("a", self._href, " ".join(" ".join(self._a).split())))
            self._a = None


def parse(html: str) -> list[tuple[str, str, str]]:
    parser = Anchors()
    try:
        parser.feed(html)
        parser.close()
    except Exception:  # noqa: BLE001 - a broken page: what was read so far
        pass
    return parser.found


def same_site(a: str, b: str) -> bool:
    ha, hb = host_of(a).removeprefix("www."), host_of(b).removeprefix("www.")
    return bool(ha) and (ha == hb or ha.endswith("." + hb) or hb.endswith("." + ha))
