import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parents[1]))
import bundle  # noqa: E402
from model import Camera  # noqa: E402


def cam(page: str, verdict: str, lon: float = 8.0, lat: float = 46.0, **kw: Any) -> Camera:  # noqa: ANN401
    host = page.split("/")[2]
    c: dict[str, Any] = {"id": host, "name": "Example", "page": page, "sources": [], "verdict": verdict,
                         "image": None, "viewer": None, "host": host, "checked": "1969-07-20T20:17:00Z",
                         "status": 200, "note": None, "lon": lon, "lat": lat}  # fmt: skip
    c.update(kw)
    return c  # type: ignore[return-value]


def image(url: str, hotlink: str = "ok") -> dict[str, Any]:
    return {"url": url, "stable_url": True, "type": "image/jpeg", "width": 1280, "height": 720,
            "updated": None, "every_min": None, "hotlink": hotlink}  # fmt: skip


def kinds(cams: list[Camera]) -> list[tuple[str, str | None]]:
    return [
        (f["properties"]["kind"], f["properties"]["image"] or f["properties"]["cam"])
        for f in bundle.features(cams)
    ]


def test_what_the_app_gets() -> None:
    cams = [
        cam("https://a.example.ch/webcam", "image", image=image("https://a.example.ch/cam.jpg")),
        cam(
            "https://b.example.ch/",
            "viewer",
            8.1,
            viewer={"kind": "roundshot", "id": "abcdef0123456789", "still": None},
        ),
        cam("https://c.example.ch/", "viewer", 8.2, viewer={"kind": "feratel", "id": "5031", "still": None}),
        cam(
            "https://d.example.ch/", "image", 8.3, image=image("http://d.example.ch/cam.jpg")
        ),  # http: a link
        cam("https://e.example.ch/", "image", 8.4, image=image("https://e.example.ch/cam.jpg", "refused")),
        cam("https://f.example.ch/", "stale", 8.5, image=image("https://f.example.ch/old.jpg")),  # left out
        cam(
            "https://h.example.ch/", "image", 8.7, image=image("https://h.example.ch/thumbnail/1-preview.jpg")
        ),
        cam(
            "https://g.example.ch/",
            "viewer",
            8.6,
            viewer={"kind": "roundshot", "id": "meteoschweiz.roundshot.com/x", "still": None},
            meteoswiss=True,
        ),
    ]
    assert kinds(cams) == [
        ("image", "https://a.example.ch/cam.jpg"),
        ("roundshot", "abcdef0123456789"),
        ("feratel", None),
        ("page", None),
        ("page", None),
        ("page", None),  # a list's preview
    ]


def test_one_per_page_and_per_place() -> None:
    page = "https://resort.example.ch/webcams"
    rs = [{"kind": "roundshot", "id": f"{n}.roundshot.com", "still": None} for n in ("one", "two")]
    cams = [
        cam(page, "viewer", viewer=rs[0]),
        cam(page, "viewer", viewer=rs[1]),
        cam(page + "#x", "image", image=image("https://resort.example.ch/cam.jpg")),  # the best of the page
        cam(
            "https://hotel.example.ch/",
            "viewer",
            viewer={"kind": "youtube", "id": "abcdefghijk", "still": None},
        ),
    ]
    assert kinds(cams) == [("image", "https://resort.example.ch/cam.jpg")]  # the hotel is at the same point
    assert (
        len(
            bundle.features(
                [cam(page, "image", image=image("https://x.example.ch/a.jpg"), lon=9.0)] + cams[3:]
            )
        )
        == 2
    )


def test_no_place_no_marker() -> None:
    c = cam("https://a.example.ch/", "image", image=image("https://a.example.ch/cam.jpg"))
    del c["lon"], c["lat"]
    assert bundle.features([c]) == []


def test_a_roundshot_page_with_its_picture() -> None:
    still = "https://examplepeak.roundshot.com/cams/1969/thumbnail"
    v = {"kind": "roundshot", "id": "examplepeak.roundshot.com/tower", "still": still}
    (f,) = bundle.features([cam("https://a.example.ch/", "viewer", viewer=v)])
    p = f["properties"]
    assert (p["kind"], p["cam"]) == ("roundshot", "examplepeak.roundshot.com/cams/1969")
    assert p["page"] == "https://examplepeak.roundshot.com/tower/"
