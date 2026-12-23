import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import workers  # noqa: E402
from sources import manual, osm, sites  # noqa: E402


def test_hstore() -> None:
    text = '"contact:webcam"=>"https://cam.example.org/a","name:de"=>"Gipfel \\"Ost\\""'
    assert osm.hstore(text) == {"contact:webcam": "https://cam.example.org/a", "name:de": 'Gipfel "Ost"'}
    assert osm.hstore(None) == {}


def test_osm_links_of_a_webcam_tag() -> None:
    tags = {
        "contact:webcam": "https://cam.example.org/a; https://cam.example.org/b",
        "website": "https://x.ch/",
    }
    links = osm.element_links("node/1", "Gipfel", tags, 8.5, 46.5)
    assert [(lk["url"], lk["tag"]) for lk in links] == [
        ("https://cam.example.org/a", "contact:webcam"),
        ("https://cam.example.org/b", "contact:webcam"),
    ]  # the website isn't a webcam's: the element isn't one
    assert links[0]["ref"] == "node/1" and (links[0]["lon"], links[0]["lat"]) == (8.5, 46.5)


def test_osm_links_of_an_element_that_is_a_webcam() -> None:
    tags = {
        "surveillance:type": "webcam",
        "website": "https://berg.example.ch/live",
        "image": "https://berg.example.ch/c.jpg",
    }
    assert {lk["tag"] for lk in osm.element_links("node/2", None, tags, 0, 0)} == {"website", "image"}


def test_osm_links_any_tag_saying_webcam() -> None:
    tags = {"website": "https://hotel.example.ch/", "website_1": "http://webcam.example.it"}
    assert [lk["tag"] for lk in osm.element_links("way/3", "Albergo", tags, 0, 0)] == ["website_1"]


def test_manual(tmp_path: Path) -> None:
    path = tmp_path / "manual.csv"
    path.write_text(
        "# a comment\nurl,name,lon,lat,note\n"
        "https://tourism.example.ch/webcams/,Hill panorama,8.9,47.3,from a flyer\n"
        "https://other.example.ch/cam,,,,\n"
    )
    a, b = manual.links(path)
    assert a == {
        "source": "manual",
        "ref": "manual.csv:1",
        "url": "https://tourism.example.ch/webcams/",
        "name": "Hill panorama",
        "lon": 8.9,
        "lat": 47.3,
        "note": "from a flyer",
    }
    assert (b["name"], b["lon"], b["lat"]) == (None, None, None) and "note" not in b


def test_no_manual_list(tmp_path: Path) -> None:
    assert manual.links(tmp_path / "manual.csv") == []


HUT = """<html><body>
<a href="/de/zimmer">Zimmer</a> <a href="/camping">Camping</a>
<a href="/de/aktuell/webcam">Webcam</a> <a href="https://www.examplehut.ch/live">Live <b>Kamera</b></a>
<a href="https://shop.examplehut.ch/cam1">Cam 1</a> <a href="/panorama-cam">Panorama</a>
<a href="https://other.example.org/webcam">Partner webcam</a>
<iframe src="https://examplehut.roundshot.com/"></iframe>
<a href="#webcam">top</a> <a href="/it/camera-doppia">Camera doppia</a>
<a href="https://youtu.be/abcdefghijk">Our hotel film</a>
</body></html>"""
HOTEL = '<html><a href="/rooms">Rooms</a><img src="/hero.jpg" alt="Our hotel"></html>'


def test_webcam_links_of_a_hut() -> None:
    found = dict(sites.webcam_links("https://www.examplehut.ch/", HUT))
    assert list(found) == [
        "https://www.examplehut.ch/de/aktuell/webcam",
        "https://www.examplehut.ch/live",
        "https://shop.examplehut.ch/cam1",  # 3 same-site links at most: /panorama-cam is the 4th
        "https://examplehut.roundshot.com/",  # a viewer, whatever its host
    ]  # camping isn't a cam, nor an Italian camera (a room); the partner is another site; a film isn't live
    assert found["https://www.examplehut.ch/live"] == "Live Kamera"


def test_webcam_links_of_a_hotel_without() -> None:
    assert sites.webcam_links("https://hotel.example.ch/", HOTEL) == []


def feature(props: dict[str, str], coords: list[float] | list[list[float]]) -> dict[str, object]:
    kind = "LineString" if isinstance(coords[0], list) else "Point"
    return {"properties": props, "geometry": {"type": kind, "coordinates": coords}}


def test_places_each_host_once(tmp_path: Path) -> None:
    (tmp_path / "places").mkdir()
    lift = feature(
        {"id": "l1", "name": "Example lift", "website": "https://www.example.ch/lift"},
        [[8.1, 46.1], [8.2, 46.2]],
    )
    (tmp_path / "lifts.geojson").write_text(json.dumps({"features": [lift]}))
    hotels = [
        feature({"name": "Hotel A", "url": "example.ch/hotel"}, [8, 46]),  # the lift's site
        feature({"name": "Hotel B", "url": "https://hotel-b.example.ch"}, [9, 47]),
        feature({"name": "Hotel C"}, [9, 47]),  # no website
    ]
    (tmp_path / "places" / "hotels.geojson").write_text(json.dumps({"features": hotels}))
    found = sites.places(tmp_path)
    assert [(s["kind"], s["ref"], s["url"], s["lon"]) for s in found] == [
        ("lift", "lift:l1", "https://www.example.ch/lift", 8.1),
        ("hotel", "hotel:Hotel B", "https://hotel-b.example.ch", 9),
    ]


def test_places_from_a_plain_list(tmp_path: Path) -> None:
    centres = [
        {
            "id": "c1",
            "name": "Centre nordique",
            "point": [6.46, 46.83],
            "website": "https://tourisme.example.ch",
        },
        {"id": "c2", "name": "No site", "point": [8.8, 46.5]},
    ]
    (tmp_path / "xc_centres.json").write_text(json.dumps(centres))
    (site,) = sites.places(tmp_path)
    assert site == {
        "kind": "xc-centre",
        "ref": "xc-centre:c1",
        "name": "Centre nordique",
        "url": "https://tourisme.example.ch",
        "lon": 6.46,
        "lat": 46.83,
    }


def test_osm_elements_are_kept_until_the_extract_changes(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    read: list[str] = []

    def elements(pbf: Path, layer: str) -> list[osm.Element]:
        read.append(layer)
        tags = '"contact:webcam"=>"https://example.org/cam"'
        return [{"ref": f"{layer}/1", "name": None, "tags": tags, "lon": 8.0, "lat": 47.0}]

    monkeypatch.setattr(osm, "read", elements)
    pbf, keep = tmp_path / "x.osm.pbf", tmp_path / "osm.json"
    pbf.write_bytes(b"1")
    first = osm.links(pbf, keep)
    assert len(first) == 3 and osm.links(pbf, keep) == first and len(read) == 3
    pbf.write_bytes(b"22")
    osm.links(pbf, keep)
    assert len(read) == 6


def test_osm_is_read_in_the_processes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """GDAL lets no other thread run while it reads: in the crawler's own process, every request froze."""
    handed: list[object] = []

    def run(work: object, *args: object) -> list[osm.Element]:
        handed.append(work)
        return []

    monkeypatch.setattr(workers, "run", run)
    pbf = tmp_path / "x.osm.pbf"
    pbf.write_bytes(b"1")
    assert osm.links(pbf) == [] and handed == [osm.read] * len(osm.LAYERS)
