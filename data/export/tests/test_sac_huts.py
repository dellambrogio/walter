"""Tests for the SAC huts from OpenStreetMap (no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import sac_huts  # noqa: E402


def element(id: int, lon: float, lat: float, **tags: str) -> dict:
    return {"type": "node", "id": id, "lon": lon, "lat": lat, "tags": {"tourism": "alpine_hut", **tags}}


def test_keeps_the_sac_huts_only() -> None:
    answer = {
        "elements": [
            element(
                1, 7.76, 46.49, name="Blüemlisalphütte", operator="SAC Sektion Blüemlisalp", ele="2840 m"
            ),
            element(2, 8.0, 46.0, name="Capanna Sasc Furä CAS"),
            element(3, 7.9, 46.0, name="Mischabelhütte", operator="Akademischer Alpen-Club Zürich"),
            element(4, 7.0, 46.0, name="Cabane privée", operator="Casa Bella"),  # CAS inside a word
        ]
    }
    names = [f["properties"]["name"] for f in sac_huts.huts(answer)["features"]]
    assert names == ["Blüemlisalphütte", "Capanna Sasc Furä CAS"]


def test_properties() -> None:
    way = {
        "type": "way",
        "id": 9,
        "center": {"lon": 8.152234, "lat": 46.555531},
        "tags": {
            "tourism": "wilderness_hut",
            "name": "Aarbiwak",
            "operator": "SAC Pilatus",
            "ele": "2'731",
            "capacity": "17",
            "website": "https://www.sac-pilatus.ch/",
        },
    }
    (f,) = sac_huts.huts({"elements": [way]})["features"]
    assert f["geometry"]["coordinates"] == [8.15223, 46.55553]
    assert f["properties"] == {
        "id": "way/9",
        "name": "Aarbiwak",
        "kind": "bivouac",
        "height_m": 2731,
        "section": "SAC Pilatus",
        "beds": 17,
        "url": "https://www.sac-pilatus.ch/",
        "booking": None,
    }


def test_the_club_is_not_a_section() -> None:
    (f,) = sac_huts.huts({"elements": [element(1, 8, 46, name="Hütte", operator="SAC - CAS")]})["features"]
    assert f["properties"]["section"] is None


def test_a_hut_mapped_twice_is_one() -> None:
    answer = {
        "elements": [
            element(1, 8.0, 46.0, name="Leutschachhütte SAC Winterraum"),
            element(2, 8.0003, 46.0, name="Leutschachhütte SAC", ele="2208", website="https://x/"),
        ]
    }
    assert [f["properties"]["name"] for f in sac_huts.huts(answer)["features"]] == ["Leutschachhütte SAC"]
