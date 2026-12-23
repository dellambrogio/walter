import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import hosts  # noqa: E402
import viewers  # noqa: E402


@pytest.mark.parametrize(
    ("url", "kind", "id_"),
    [
        ("https://backend.roundshot.com/cams/0123456789abcdef/thumbnail", "roundshot", "0123456789abcdef"),
        ("https://examplepeak.roundshot.com/#/", "roundshot", "examplepeak.roundshot.com"),
        ("https://exampletown.roundshot.com/tower/#/", "roundshot", "exampletown.roundshot.com/tower"),
        ("https://share.panomax.com/examplegipfel", "panomax", "examplegipfel"),
        ("https://examplegipfel.panomax.com/", "panomax", "examplegipfel"),
        ("https://webtv.feratel.com/webtv/?design=v5&cam=5031&pg=1", "feratel", "5031"),
        ("https://www.foto-webcam.eu/webcam/examplehuette/", "foto-webcam", "examplehuette"),
        ("https://www.youtube.com/watch?v=abcdefghijk", "youtube", "abcdefghijk"),
        ("https://www.youtube.com/embed/abcdefghijk?autoplay=1", "youtube", "abcdefghijk"),
        ("https://youtu.be/abcdefghijk", "youtube", "abcdefghijk"),
        (
            "https://api.yellow.camera/v1/cams/12345678-1234-1234-1234-123456789abc/player",
            "yellow",
            "12345678-1234-1234-1234-123456789abc",
        ),
    ],
)
def test_viewer_kinds(url: str, kind: str, id_: str) -> None:
    v = viewers.viewer(url)
    assert v is not None and (v["kind"], v["id"]) == (kind, id_)


def test_stills() -> None:
    v = viewers.viewer("https://www.foto-webcam.eu/webcam/examplehuette/")
    assert v is not None and v["still"] == "https://www.foto-webcam.eu/webcam/examplehuette/current/1920.jpg"
    v = viewers.viewer("https://backend.roundshot.com/cams/0123456789abcdef")
    assert v is not None and v["still"] == "https://backend.roundshot.com/cams/0123456789abcdef/thumbnail"


def test_a_roundshot_under_its_customers_name() -> None:
    v = viewers.viewer("https://examplepeak.roundshot.com/cams/1969/default")
    assert v is not None and v["id"] == "examplepeak.roundshot.com/cams/1969"
    assert v["still"] == "https://examplepeak.roundshot.com/cams/1969/thumbnail"
    page = "https://examplepeak.roundshot.com/tower/"
    for content in ("/cams/1969", "/cams/1969/thumbnail", "https://examplepeak.roundshot.com/cams/1969"):
        html = f'<meta property="og:image" content="{content}">'
        assert viewers.roundshot_still(page, html) == v["still"]
    assert viewers.roundshot_still(page, '<meta property="og:image" content="/logo.png">') is None


def test_not_viewers() -> None:
    for url in (
        "https://www.roundshot.com/",
        "https://static.roundshot.com/styles/main.css",
        "https://storage4.roundshot.com/abc/x.jpg",
        "https://www.panomax.com/",
        "https://www.example.ch/webcam",
        "https://www.youtube.com/",
    ):
        assert viewers.viewer(url) is None, url


def test_in_page() -> None:
    html = """<iframe src="https://examplepeak.roundshot.com/"></iframe>
      <script>var cam = "https://backend.roundshot.com/cams/fedcba9876543210/default";</script>
      <a href="https://youtu.be/abcdefghijk">live</a> <a href="https://youtu.be/abcdefghijk">again</a>"""
    kinds = sorted((v["kind"], v["id"]) for v in viewers.in_page(html))
    assert kinds == [
        ("roundshot", "examplepeak.roundshot.com"),
        ("roundshot", "fedcba9876543210"),
        ("youtube", "abcdefghijk"),
    ]


def test_hosts() -> None:
    assert hosts.link_only("www.bergfex.ch") and hosts.link_only("www.bergfex.cz")
    assert not hosts.link_only("bergfexample.ch") and not hosts.link_only("bergfex.example.ch")
    assert hosts.not_webcam("pioupiou.fr") and not hosts.not_webcam("www.example.ch")
