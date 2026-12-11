import sys
from pathlib import Path

from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).parents[1]))
import merge  # noqa: E402
from classify import Finding  # noqa: E402
from model import Image, Link, Source, Verdict, Viewer  # noqa: E402


def link(
    source: Source,
    ref: str,
    url: str,
    name: str | None = None,
    lon: float | None = None,
    lat: float | None = None,
) -> Link:
    return {"source": source, "ref": ref, "url": url, "name": name, "lon": lon, "lat": lat}


def found(
    url: str, verdict: Verdict, image: str | None = None, stable: bool = True, viewer: Viewer | None = None
) -> Finding:
    img: Image | None = None
    if image:
        img = {"url": image, "stable_url": stable, "type": "image/jpeg", "width": 1280, "height": 720,
               "updated": None, "every_min": None, "hotlink": "ok"}  # fmt: skip
    return {"url": url, "page": url, "verdict": verdict, "image": img, "viewer": viewer, "status": 200,
            "note": None, "checked": "1969-07-20T20:17:00Z"}  # fmt: skip


def test_same_image_from_two_sources() -> None:
    links = [
        link("schweizmobil", "hike/1/1/direction:5", "https://berg.example.ch/webcam", "Tourism", 8.0, 46.0),
        link("osm", "node/1", "https://berg.example.ch/cam.jpg", "Webcam Gipfel", 8.1, 46.1),
    ]
    findings = {
        "https://berg.example.ch/webcam": [
            found("https://berg.example.ch/webcam", "image", "https://berg.example.ch/cam.jpg")
        ],
        "https://berg.example.ch/cam.jpg": [
            found("https://berg.example.ch/cam.jpg", "image", "https://berg.example.ch/cam.jpg")
        ],
    }
    (cam,) = merge.cameras(links, findings)
    assert cam["sources"] == [
        {"source": "schweizmobil", "ref": "hike/1/1/direction:5"},
        {"source": "osm", "ref": "node/1"},
    ]
    assert (cam["name"], cam["lon"], cam["lat"]) == ("Webcam Gipfel", 8.1, 46.1)  # OSM's place and name win


def test_same_viewer_and_meteoswiss() -> None:
    v: Viewer = {"kind": "roundshot", "id": "meteoschweiz.roundshot.com/zuerich", "still": None}
    links = [
        link("osm", "node/1", "https://meteoschweiz.roundshot.com/zuerich/#/"),
        link("sites", "hotel:A", "https://meteoschweiz.roundshot.com/zuerich/"),
    ]
    findings = {lk["url"]: [found(lk["url"], "viewer", viewer=v)] for lk in links}
    (cam,) = merge.cameras(links, findings)
    assert cam["verdict"] == "viewer" and cam.get("meteoswiss") is True and len(cam["sources"]) == 2


def test_a_page_with_two_cameras() -> None:
    page = "https://resort.example.ch/webcams"
    links = [link("sites", "lift:1", page, "Resort", 8.0, 46.0)]
    findings = {page: [found(page, "image", page + "/a.jpg"), found(page, "image", page + "/b.jpg")]}
    assert len(merge.cameras(links, findings)) == 2


def test_merged_by_place_and_name() -> None:
    links = [
        link("osm", "node/1", "https://huette.example.ch/", "Gletscherhütte Example", 8.0, 46.0),
        link(
            "schweizmobil",
            "hike/1/0/direction:1",
            "https://other.example.ch/huette",
            "Example glacier hut",
            8.0005,
            46.0005,
        ),
        link(
            "sites", "hotel:Fern", "https://fern.example.ch/", "Gletscherhütte Example", 8.1, 46.0
        ),  # 7 km away
    ]
    findings = {
        "https://huette.example.ch/": [
            found("https://huette.example.ch/", "image", "https://huette.example.ch/c.jpg")
        ],
        "https://other.example.ch/huette": [found("https://other.example.ch/huette", "page-only")],
        "https://fern.example.ch/": [found("https://fern.example.ch/", "page-only")],
    }
    cams = merge.cameras(links, findings)
    assert len(cams) == 2
    near = next(c for c in cams if c["verdict"] == "image")
    assert len(near["sources"]) == 2 and near["note"] == "merged by place"


def test_two_cameras_side_by_side_stay_apart() -> None:
    links = [
        link("osm", "node/1", "https://a.example.ch/ost.jpg", "Example Ost", 8.0, 46.0),
        link("osm", "node/2", "https://a.example.ch/west.jpg", "Example West", 8.0001, 46.0),
    ]
    findings = {lk["url"]: [found(lk["url"], "image", lk["url"])] for lk in links}
    assert len(merge.cameras(links, findings)) == 2


def test_in_switzerland() -> None:
    cams = merge.cameras(
        [
            link("osm", "node/1", "https://a.example.ch/", "A", 8.0, 46.5),
            link("osm", "node/2", "https://b.example.it/", "B", 10.5, 46.5),
            link("manual", "m:1", "https://c.example.ch/"),
        ],
        {
            u: [found(u, "page-only")]
            for u in ("https://a.example.ch/", "https://b.example.it/", "https://c.example.ch/")
        },
    )
    kept, dropped = merge.in_switzerland(cams, box(5.9, 45.8, 10.5 - 0.1, 47.8))
    assert [c["name"] for c in kept] == ["A", None] and [c["name"] for c in dropped] == ["B"]


def test_ids_are_unique() -> None:
    links = [link("osm", f"node/{i}", f"https://x.example.ch/{i}", "Webcam") for i in range(3)]
    findings = {lk["url"]: [found(lk["url"], "page-only")] for lk in links}
    assert len({c["id"] for c in merge.cameras(links, findings)}) == 3


def test_report_from_made_up_cameras() -> None:
    import report

    links = [
        link("osm", "node/1", "https://a.example.ch/cam.jpg", "Example Ost", 8.0, 46.0),
        link("sites", "hotel:B", "https://b.example.ch/webcam", "Hotel B", 8.5, 46.5),
        link("schweizmobil", "snowshoe/966/direction:1", "https://www.bergfex.example/c1/", None),
    ]
    links[1]["kind"] = "hotel"
    findings = {
        "https://a.example.ch/cam.jpg": [
            found("https://a.example.ch/cam.jpg", "image", "https://a.example.ch/cam.jpg")
        ],
        "https://b.example.ch/webcam": [found("https://b.example.ch/webcam", "page-only")],
        "https://www.bergfex.example/c1/": [found("https://www.bergfex.example/c1/", "link-only")],
    }
    text = report.build("20 Jul 1969", links, merge.cameras(links, findings), [], 1.0, 10)
    assert text.startswith("# Webcams: crawl of 20 Jul 1969")
    assert "| image | 1 | 1 |" in text and "| link-only | 1 | 0 |" in text
    assert "| hotel | 1 |" in text and "## Sources overlap" in text
