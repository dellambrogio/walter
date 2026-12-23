import json
import sys
from pathlib import Path
from typing import Any

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import merge  # noqa: E402
import places  # noqa: E402
from classify import Finding, finding  # noqa: E402
from fetch import Response  # noqa: E402
from model import Link, Source  # noqa: E402

RESORT = "https://resort.example.ch/weather"


class Fake:
    """Answers by URL with a text, else 404."""

    def __init__(self, texts: dict[str, str]) -> None:
        self.texts = texts

    def get(
        self, url: str, referer: str | None = None, max_age: float = 0, body: bool = True, load: int = 1
    ) -> Response:
        text = self.texts.get(url)
        return {"url": url, "final_url": url, "status": 200 if text else 404, "headers": {}, "text": text,
                "image": None, "error": None, "fetched": 0.0, "from_cache": False}  # fmt: skip


def link(
    source: Source, ref: str, url: str, name: str | None = None, lon: float = 8.0, lat: float = 46.0
) -> Link:
    return {"source": source, "ref": ref, "url": url, "name": name, "lon": lon, "lat": lat}


def found(url: str, verdict: Any, image: str | None = None, viewer: Any = None) -> Finding:  # noqa: ANN401
    f = finding(url, None, verdict, None)
    f["page"], f["viewer"] = url, viewer
    if image:
        f["image"] = {"url": image, "stable_url": True, "type": "image/jpeg", "width": 1280, "height": 720,
                      "updated": None, "every_min": None, "hotlink": "ok"}  # fmt: skip
    return f


def site(name: str, kind: str, on: str, url: str = RESORT) -> Link:
    return {**link("sites", f"{kind}:{name}", url, name, 8.29, 46.83), "kind": kind, "found_on": on}  # type: ignore[typeddict-item]


def settings(name: str, lon: float, lat: float, hash_: str = "") -> str:
    return json.dumps({"name": name, "position": {"longitude": lon, "latitude": lat}, "hash": hash_})


def test_a_resorts_roundshot_is_not_at_the_hotel_that_led_to_it() -> None:
    """Regression: Hotel Gasthaus Nünalp had Melchsee-Frutt's camera, 7 km away."""
    v: Any = {"kind": "roundshot", "id": "resort.roundshot.com/lake", "still": None}
    lk = site("Hotel Nünalp", "hotel", "https://resort.example.ch/de/page.cfm/restaurants/nuenalp")
    findings = {RESORT: [found(RESORT, "viewer", viewer=v)]}
    url = "https://resort.roundshot.com/lake/settings.json"
    assert places.locate(Fake({url: settings("Resort - Lake", 8.27, 46.77)}), findings) == 1
    (cam,) = merge.cameras([lk], findings)
    assert (cam["name"], cam["lon"], cam["lat"]) == ("Resort - Lake", 8.27, 46.77)


def test_no_settings_and_not_its_own_no_place() -> None:
    v: Any = {"kind": "roundshot", "id": "resort.roundshot.com/lake", "still": None}
    lk = site("Hotel Nünalp", "hotel", "https://resort.example.ch/de/page.cfm/restaurants/42")
    findings = {RESORT: [found(RESORT, "viewer", viewer=v)]}
    assert places.locate(Fake({}), findings) == 0
    (cam,) = merge.cameras([lk], findings)
    assert "lon" not in cam


def test_a_backend_id_is_placed_by_its_page() -> None:
    a: Any = {"kind": "roundshot", "id": "peak.roundshot.com", "still": None}
    b: Any = {"kind": "roundshot", "id": "0123456789abcdef", "still": None}
    findings = {"https://a.example.ch/": [found("https://a.example.ch/", "viewer", viewer=a)],
                "https://b.example.ch/": [found("https://b.example.ch/", "viewer", viewer=b)]}  # fmt: skip
    url = "https://peak.roundshot.com/settings.json"
    fake = Fake({url: settings("Peak - Peak", 8.5, 46.5, "0123456789ABCDEF")})
    assert places.locate(fake, findings) == 2
    assert b["spot"] == {"name": "Peak", "lon": 8.5, "lat": 46.5}


@pytest.mark.parametrize("text", [None, "", "<html>", "[]", settings("X", 0, 0), '{"position": null}'])
def test_settings_without_a_place(text: str | None) -> None:
    assert places.spot(text) is None


@pytest.mark.parametrize(
    ("name", "kind", "on", "image", "own"),
    [
        # its own site, its own image
        ("Hotel Bären", "hotel", "https://www.beispiel.ch/de/", "https://webcam.beispiel.ch/a.jpg", True),
        # its own site showing the resort's camera
        ("Hotel Reuti", "hotel", "https://hotelreuti.ch", "https://resort.example.ch/alp/life.jpg", False),
        # its own site, its camera on a camera service's host, by name
        ("Atzmännig Lodge", "guesthouse", "https://atzmaennig.ch/", "https://c.example.ch/atzmaennig", True),
        # a page on a region's site
        ("Capanna Alpe Example", "mountain-hut", "https://www.region.ch/huts/1.html", None, False),
        # a pool's website is its village's
        ("Freibad", "swimming", "https://www.village.ch/", "https://www.village.ch/cam.jpg", False),
        ("Linde von Linn", "sight", "https://www.linnaargau.ch/linde/", "https://linnaargau.ch/a.jpg", True),
    ],
)  # fmt: skip
def test_own(name: str, kind: str, on: str, image: str | None, own: bool) -> None:
    f = found(RESORT, "image" if image else "viewer", image)
    assert places.own(site(name, kind, on, on), f) is own


def test_osm_is_the_camera_and_a_routes_start_is_not() -> None:
    f = found(RESORT, "image", "https://x.example.ch/cam.jpg")
    assert places.own(link("osm", "node/1", RESORT), f)
    assert not places.own(link("schweizmobil", "snowshoe/1", RESORT), f)


def test_building_sites_are_left_out() -> None:
    url = "https://village.example.ch/Baustellenwebcam.php"
    f = found(url, "image", "https://village.example.ch/a.jpg")
    assert merge.cameras([link("osm", "node/1", url)], {url: [f]}) == []


def test_its_own_site_linking_another_webcam_page() -> None:
    f = found(RESORT, "viewer", viewer={"kind": "feratel", "id": "5031", "still": None})
    home = "https://www.beispiel.ch/"
    assert not places.own(site("Hotel Bären", "hotel", home), f)
    assert places.own(site("Hotel Bären", "hotel", home, home + "webcam"), f)
    # a museum on its village's site, named as it is
    assert not places.own(
        site("Musée d'Exempleville", "sight", "https://exempleville.ch/", "https://exempleville.ch/"), f
    )
