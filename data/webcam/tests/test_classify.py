import datetime as dt
import sys
from pathlib import Path
from typing import Any

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import classify  # noqa: E402
from fetch import ImageInfo, Response  # noqa: E402

NOW = -14_000_000.0  # 20 Jul 1969 (epoch seconds)
HOUR = 3600.0


def answer(url: str, status: int | None = 200, **kw: Any) -> Response:  # noqa: ANN401
    r: Response = {
        "url": url,
        "final_url": url,
        "status": status,
        "headers": {},
        "text": None,
        "image": None,
        "error": None,
        "fetched": NOW,
        "from_cache": False,
    }
    r.update(kw)  # type: ignore[typeddict-item]
    return r


def jpeg(sha: str = "a", width: int = 1280, exif: str | None = None) -> ImageInfo:
    return {"sha256": sha, "type": "JPEG", "width": width, "height": 720, "exif_date": exif}


class Fake:
    """Answers by URL; a list of answers is served one after the other (the last one again)."""

    def __init__(self, answers: dict[str, Response | list[Response]]) -> None:
        self.answers = answers
        self.asked: list[tuple[str, str | None]] = []

    def get(
        self, url: str, referer: str | None = None, max_age: float = 0, body: bool = True, load: int = 1
    ) -> Response:
        self.asked.append((url, referer))
        a = self.answers.get(url) or answer(url, 404)
        if isinstance(a, list):
            return a.pop(0) if len(a) > 1 else a[0]
        return a


def verdicts(
    fake: Fake, url: str, context: str = "", state: dict[str, classify.Seen] | None = None
) -> list[str]:
    return [f["verdict"] for f in classify.visit(fake, url, context, state)]


PAGE = "https://berg.example.ch/webcam"
CAM = "https://berg.example.ch/cam/current.jpg"


def http(epoch: float) -> str:
    import email.utils

    return email.utils.formatdate(epoch, usegmt=True)


def test_link_only_and_not_webcam() -> None:
    fake = Fake({"https://www.bergfex.ch/x/webcams/c1/": answer("https://www.bergfex.ch/x/webcams/c1/")})
    assert verdicts(fake, "https://www.bergfex.ch/x/webcams/c1/") == ["link-only"]
    assert verdicts(fake, "https://www.bergfex.ch/gone/") == ["dead"]
    assert verdicts(fake, "https://pioupiou.fr/1") == ["not-webcam"]
    assert ("https://pioupiou.fr/1", None) not in fake.asked  # not visited


def test_blocked() -> None:
    fake = Fake(
        {
            "https://a.example.ch/": answer("https://a.example.ch/", None, error="robots"),
            "https://b.example.ch/": answer("https://b.example.ch/", 403),
            "https://c.example.ch/": answer(
                "https://c.example.ch/", 503, text="<title>Just a moment...</title><script>cf-chl-</script>"
            ),
        }
    )
    assert [verdicts(fake, f"https://{h}.example.ch/")[0] for h in "abc"] == ["blocked"] * 3


def test_dead() -> None:
    fake = Fake({"https://a.example.ch/": answer("https://a.example.ch/", None, error="URLError: timed out")})
    assert verdicts(fake, "https://a.example.ch/") == ["dead"]
    assert verdicts(fake, "https://b.example.ch/") == ["dead"]  # 404


def test_viewers_on_a_page() -> None:
    html = '<iframe src="https://examplepeak.roundshot.com/"></iframe><a href="https://youtu.be/abcdefghijk">x</a>'
    fake = Fake({PAGE: answer(PAGE, text=html)})
    found = classify.visit(fake, PAGE)
    assert [(f["verdict"], f["viewer"] and f["viewer"]["kind"]) for f in found] == [
        ("viewer", "roundshot"),
        ("viewer", "youtube"),  # a page about webcams: its video counts
    ]


ROUNDSHOT = "https://examplepeak.roundshot.com/"
STILL = ROUNDSHOT + "cams/1969/thumbnail"


def roundshot(age: float) -> dict[str, Response | list[Response]]:
    """A Roundshot page and the picture it names, taken so long ago: a link to a host closed to crawlers."""
    now = dt.datetime(2026, 12, 23, 12, tzinfo=classify.SWISS)
    taken = (now - dt.timedelta(seconds=age)).strftime("%Y-%m-%d/%H-%M-%S")
    newest = f"https://storage2.roundshot.com/0123abcd.1969/{taken}/{taken.replace('/', '-')}_thumbnail.jpg"
    return {
        ROUNDSHOT: answer(ROUNDSHOT, text='<meta property="og:image" content="/cams/1969">'),
        STILL: answer(STILL, None, final_url=newest, error="robots", fetched=now.timestamp()),
    }


def stills(fake: Fake, url: str) -> list[str | None]:
    return [f["viewer"]["still"] for f in classify.visit(fake, url) if f["viewer"]]


def test_a_roundshot_page_gives_its_picture() -> None:
    assert stills(Fake(roundshot(HOUR)), ROUNDSHOT) == [STILL]
    # found on another page, by its page and its picture: one camera
    html = f'<iframe src="{ROUNDSHOT}"></iframe><img src="{STILL}">'
    assert stills(Fake({**roundshot(HOUR), PAGE: answer(PAGE, text=html)}), PAGE) == [STILL]


def test_a_roundshot_that_is_down_has_no_picture() -> None:
    assert stills(Fake(roundshot(48 * HOUR)), ROUNDSHOT) == [None]
    assert stills(Fake({ROUNDSHOT: roundshot(HOUR)[ROUNDSHOT]}), ROUNDSHOT) == [None]  # 404


def test_a_youtube_film_on_a_hotel_page_is_no_webcam() -> None:
    url = "https://hotel.example.ch/"
    fake = Fake(
        {
            url: answer(
                url, text='<p>Rooms and spa</p><iframe src="https://www.youtube.com/embed/abcdefghijk">'
            )
        }
    )
    assert verdicts(fake, url) == ["not-webcam"]


def test_image_url_fresh_by_last_modified() -> None:
    fake = Fake({CAM: answer(CAM, headers={"last-modified": http(NOW - HOUR)}, image=jpeg())})
    (f,) = classify.visit(fake, CAM)
    assert f["verdict"] == "image" and f["image"] is not None
    assert f["image"]["stable_url"] and f["image"]["hotlink"] == "ok"
    assert (CAM, classify.FOREIGN) in fake.asked


def test_image_stale_by_exif() -> None:
    fake = Fake({CAM: answer(CAM, image=jpeg(exif="1969:07:10 12:00:00"))})
    (f,) = classify.visit(fake, CAM)
    assert (
        f["verdict"] == "stale" and f["image"] is not None and f["image"]["updated"] == "1969-07-10T11:00:00Z"
    )


def test_image_fresh_by_a_date_in_its_url() -> None:
    url = "https://cam.example.ch/1969/07/20/0000.jpg"  # Swiss time, an hour or so before NOW
    fake = Fake({url: answer(url, image=jpeg())})
    assert verdicts(fake, url) == ["image"]


def test_image_by_hash_against_the_last_run() -> None:
    before: classify.Seen = {
        "sha256": "a",
        "fetched": NOW - 2 * HOUR,
        "updated": None,
        "renewed": None,
        "note": None,
        "every_min": None,
    }
    fake = Fake({CAM: answer(CAM, image=jpeg("b"))})
    state = {CAM: before}
    assert verdicts(fake, CAM, state=state) == ["image"] and state[CAM]["sha256"] == "b"
    fake = Fake({CAM: answer(CAM, image=jpeg("a"))})
    assert verdicts(fake, CAM, state={CAM: before}) == ["stale"]
    (f,) = classify.visit(Fake({CAM: answer(CAM, image=jpeg("a"))}), CAM, state={})
    assert f["verdict"] == "image" and f["note"] == "renewal unknown: no date, no earlier run"


def test_hotlink_refused() -> None:
    fake = Fake({CAM: [answer(CAM, headers={"last-modified": http(NOW)}, image=jpeg()), answer(CAM, 403)]})
    (f,) = classify.visit(fake, CAM)
    assert f["image"] is not None and f["image"]["hotlink"] == "refused"


def test_a_page_with_its_webcam_image() -> None:
    html = '<h1>Webcam</h1><img src="/cam/current.jpg" alt="Webcam Gipfel"><img src="/logo.svg">'
    fake = Fake(
        {PAGE: answer(PAGE, text=html), CAM: answer(CAM, headers={"last-modified": http(NOW)}, image=jpeg())}
    )
    (f,) = classify.visit(fake, PAGE)
    assert f["verdict"] == "image" and f["image"] is not None and f["image"]["url"] == CAM


def test_a_page_whose_image_url_changes() -> None:
    first = '<img src="/cam/1969-07-20_0010.jpg" alt="webcam">'
    second = '<img src="/cam/1969-07-20_0020.jpg" alt="webcam">'
    img = "https://berg.example.ch/cam/1969-07-20_0010.jpg"
    fake = Fake({PAGE: [answer(PAGE, text=first), answer(PAGE, text=second)], img: answer(img, image=jpeg())})
    assert verdicts(fake, PAGE) == ["image-changing"]


def test_a_big_image_of_the_site_counts_only_when_big() -> None:
    page = "https://hut.example.ch/webcam"
    hero = "https://hut.example.ch/hero.jpg"
    html = f'<img src="{hero}" alt="Our hut">'
    big = Fake(
        {
            page: answer(page, text=html),
            hero: answer(hero, headers={"last-modified": http(NOW)}, image=jpeg()),
        }
    )
    assert verdicts(big, page) == ["image"]
    small = Fake({page: answer(page, text=html), hero: answer(hero, image=jpeg(width=300))})
    assert verdicts(small, page) == ["page-only"]  # its URL says webcam, no image found


def test_a_big_image_on_a_page_not_about_webcams_is_no_webcam() -> None:
    page = "https://shop.example.ch/rental"
    hero = "https://shop.example.ch/hero.jpg"
    fake = Fake({page: answer(page, text=f'<img src="{hero}">'), hero: answer(hero, image=jpeg())})
    assert verdicts(fake, page, "Snowshoe hire") == ["not-webcam"]


@pytest.mark.parametrize(
    ("url", "text", "verdict"),
    [
        ("https://tourism.example.ch/webcams", "<p>Our webcams are being renewed</p>", "page-only"),
        ("https://tourism.example.ch/", "<p>Welcome to the valley</p>", "not-webcam"),
    ],
)
def test_page_only_or_not_webcam(url: str, text: str, verdict: str) -> None:
    assert verdicts(Fake({url: answer(url, text=text)}), url) == [verdict]


def test_url_date() -> None:
    assert classify.url_date("https://x.ch/cam_19690720_2017.jpg") == classify.url_date(
        "https://x.ch/1969/07/20/20-17.jpg"
    )
    assert classify.url_date("https://x.ch/cam.jpg?t=1796838805") is None


def test_lazy_and_scripted_images() -> None:
    lazy = f'<img src="data:image/gif;base64,R0" data-src="{CAM}"> Webcam'
    script = '<script>var g = ["' + CAM.replace("/", "\\/") + '"]</script> Webcam'
    for html in (lazy, script, f"<div style=\"background:url('{CAM}')\">Webcam</div>"):
        fake = Fake({PAGE: answer(PAGE, text=html), CAM: answer(CAM, image=jpeg("a"))})
        (f,) = classify.visit(fake, PAGE)
        assert f["image"] is not None and f["image"]["url"] == CAM and f["verdict"] == "image", html


def test_image_in_an_iframe() -> None:
    inner = "https://cams.example.net/view"
    fake = Fake(
        {
            PAGE: answer(PAGE, text=f'<iframe src="{inner}"></iframe>'),
            inner: answer(inner, text=f'<img src="{CAM}">'),
            CAM: answer(CAM, image=jpeg("a")),
        }
    )
    (f,) = classify.visit(fake, PAGE, "Webcam")
    assert (f["verdict"], f["page"]) == ("image", PAGE)


def test_a_time_against_caches_is_left_out() -> None:
    first, second = f"{CAM}?t=1", f"{CAM}?t=2"
    pages = [answer(PAGE, text=f'<img src="{u}">') for u in (first, second)]
    fake = Fake({PAGE: [*pages], first: answer(first, image=jpeg("a")), CAM: answer(CAM, image=jpeg("a"))})
    (f,) = classify.visit(fake, PAGE, "Webcam")
    assert f["verdict"] == "image" and f["image"] is not None and f["image"]["url"] == CAM


def test_a_logo_is_not_a_camera() -> None:
    html = '<img src="https://example.org/webcam/logo/1.jpg"><img src="/webcam/1.jpg">'
    assert classify.facts(PAGE, html)["said"][0].endswith("/webcam/1.jpg")
    assert not any("logo" in u for u in classify.facts(PAGE, html)["said"])
    without = classify.facts(PAGE, '<img src="/webcam/cam.php?id=1&amp;logo=0">')
    assert len(without["said"]) == 1 and without["said"][0].endswith("/webcam/cam.php?id=1&logo=0")


def test_buttons_and_thumbnails_are_passed_over() -> None:
    """They took the places of the page's camera, which only its source names."""
    site = "https://berg.example.ch"
    icons = [f"{site}/webcam/button{i}.png" for i in range(4)]
    thumb, own = f"{site}/webcam/thumbnail/prague.jpg", f"{site}/webcam/preview/own.jpg"
    html = "".join(f'<img src="{u}">' for u in [*icons, thumb]) + f"<script>show('{own}')</script>"
    fresh = {"last-modified": http(NOW - HOUR)}
    answers: dict[str, Response | list[Response]] = {
        PAGE: answer(PAGE, text=html),
        **{u: answer(u, headers=fresh, image=jpeg(width=24)) for u in icons},
        thumb: answer(thumb, headers=fresh, image=jpeg(width=160)),
        own: answer(own, headers=fresh, image=jpeg(width=800)),
    }
    (f,) = classify.visit(Fake(answers), PAGE)
    assert f["verdict"] == "image" and f["image"] is not None and f["image"]["url"] == own
    # after the buttons, one of the page's own images
    answers[thumb] = answer(thumb, headers=fresh, image=jpeg(width=640))
    (f,) = classify.visit(Fake(answers), PAGE)
    assert f["image"] is not None and f["image"]["url"] == thumb
    # nothing but buttons: no camera
    answers[PAGE] = answer(PAGE, text=f'<img src="{icons[0]}">')
    assert verdicts(Fake(answers), PAGE) == ["page-only"]
