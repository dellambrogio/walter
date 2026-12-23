import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
from sources import foto_webcam, panomax  # noqa: E402


def test_foto_webcam_in_the_box_and_online() -> None:
    data = {
        "cams": [
            {"id": "pizol", "title": "Pizol", "latitude": 47.0, "longitude": 9.4, "offline": False},
            {"id": "gone", "latitude": 47.0, "longitude": 9.4, "offline": True},
            {"id": "wien", "latitude": 48.2, "longitude": 16.4, "offline": False},
            {"id": "noplace", "offline": False},
        ]
    }
    (link,) = foto_webcam.cameras(data)
    assert link == {
        "source": "networks",
        "ref": "foto-webcam:pizol",
        "url": "https://www.foto-webcam.eu/webcam/pizol/",
        "name": "Pizol",
        "lon": 9.4,
        "lat": 47.0,
        "kind": "foto-webcam",
    }


def test_panomax_instances() -> None:
    data = {
        "instances": {
            "2285": {"id": 2285, "name": "Männlichen", "cam": {"latitude": 46.61, "longitude": 7.94}},
            "7": {"id": 7, "name": "Grossglockner", "cam": {"latitude": 47.07, "longitude": 12.75}},
        }
    }
    (link,) = panomax.cameras(data)
    assert (link["url"], link["name"], link["ref"]) == (
        "https://share.panomax.com/2285",
        "Männlichen",
        "panomax:2285",
    )


def test_no_list() -> None:
    assert foto_webcam.cameras(None) == [] and panomax.cameras({}) == []
