import json
import sys
import time
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parents[1]))
from fetch import Response  # noqa: E402
from sources import schweizmobil as sm  # noqa: E402


class FakeApi:
    """Made-up answers in the API's shape (as route 966: a snowshoe route whose direction entry links
    bergfex); a land's list not given is empty."""

    def __init__(self, answers: dict[str, Any]) -> None:
        self.answers = answers
        self.asked: list[str] = []

    def get(
        self, url: str, referer: str | None = None, max_age: float = 0, body: bool = True, load: int = 1
    ) -> Response:
        path = url.removeprefix(sm.API + "/")
        self.asked.append(path)
        if path.startswith("routes/"):
            self.answers.setdefault(path, [])
        found = path in self.answers
        return {
            "url": url,
            "final_url": url,
            "status": 200 if found else 404,
            "headers": {},
            "text": json.dumps(self.answers[path] if found else {"message": "no"}),
            "image": None,
            "error": None,
            "fetched": time.time(),
            "from_cache": False,
        }


def route(nr: int, stages: int = 0, **ids: list[int]) -> dict[str, object]:
    return {"routeNumber": nr, "stages": stages, "arrivalIds": [], "directionIds": [], "detourIds": [], **ids}


def entry(id_: int, title: str, url: str | None = None, text: str | None = None) -> dict[str, object]:
    return {
        "id": id_,
        "title": title,
        "urlLink": url,
        "urlText": "www.example.ch" if url else None,
        "text": text,
    }


API: dict[str, Any] = {
    "routes/hike/national": [route(1, stages=2, arrivalIds=[11])],
    "route_or_segment/hike/1/1": route(1, arrivalIds=[11], directionIds=[12]),
    "route_or_segment/hike/1/2": route(1, directionIds=[12, 13]),
    "routes/snowshoe/local": [route(966, arrivalIds=[20], directionIds=[21, 22])],
    "route_or_segment/snowshoe/966/0.json": {
        "type": "MultiLineString",
        "coordinates": [[[600000.0, 200000.0, 500.0], [600010.0, 200000.0, 501.0]]],
    },
    "goodtoknow/arrivals/11,20": [entry(11, "Arrival Example"), entry(20, "Arrival Monte Example")],
    "goodtoknow/directions/12,13,21,22": [
        entry(12, "Tourism", "https://tourism.example.ch/"),
        entry(
            13,
            "Hut",
            text='See <a href="https://hut.example.ch/webcam">the webcam</a>. https://www.schweizmobil.ch/x',
        ),
        entry(21, "Routing"),
        entry(22, "Snow report", "https://www.bergfex.example/webcams/c1/"),
    ],
}


def test_links_from_routes_and_stages(tmp_path: Path) -> None:
    starts = {("national", "1", 1): (9.5, 47.1), ("national", "1", 2): (9.4, 47.0)}
    api = FakeApi(API)
    found = sm.owners(api, sm.placer(api, starts))
    links = [lk for kind, e in sm.entries(api, found) for lk in sm.to_links(found, kind, e)]
    by_url = {lk["url"]: lk for lk in links}
    assert set(by_url) == {
        "https://tourism.example.ch/",
        "https://hut.example.ch/webcam",
        "https://www.bergfex.example/webcams/c1/",
    }  # schweizmobil.ch's own link and entries without one left out
    snow = by_url["https://www.bergfex.example/webcams/c1/"]
    assert snow["ref"] == "snowshoe/966/direction:22" and snow["name"] == "Snow report"
    assert snow["lon"] is not None and snow["lat"] is not None
    assert (
        abs(snow["lon"] - 7.4386) < 0.001 and abs(snow["lat"] - 46.9511) < 0.001
    )  # LV03 600000/200000: Bern
    assert (
        by_url["https://tourism.example.ch/"]["ref"] == "hike/1/1/direction:12"
    )  # the first stage that has it
    assert (
        by_url["https://hut.example.ch/webcam"]["lon"],
        by_url["https://hut.example.ch/webcam"]["lat"],
    ) == (9.4, 47.0)


def test_entries_in_batches() -> None:
    ids = [("direction", n) for n in range(1, 121)]
    api = FakeApi({})
    try:
        list(sm.entries(api, ids))
    except RuntimeError:
        pass
    assert api.asked[0] == "goodtoknow/directions/" + ",".join(str(n) for n in range(1, 51))


def test_entry_urls() -> None:
    e = {
        "urlLink": "www.example.ch/webcam",
        "addressUrl": "https://www.example.ch/webcam",
        "text": "x https://a.example.ch/b.",
    }
    assert sm.entry_urls(e) == ["https://www.example.ch/webcam", "https://a.example.ch/b"]
    assert sm.entry_urls({"urlLink": "chrome-extension://abc/https://x.example.ch/a.pdf"}) == []


def test_bundle_starts(tmp_path: Path) -> None:
    path = tmp_path / "stages.json"
    path.write_text(
        json.dumps(
            [
                {
                    "level": "regional",
                    "route_nr": "22",
                    "nr": 1,
                    "ends": [[2600000, 1200000], [2610000, 1200000]],
                },
                {
                    "level": "snowshoe",
                    "route_nr": "S1",
                    "nr": 0,
                    "ends": [[2600000, 1200000], [2600000, 1200000]],
                },
            ]
        )
    )
    starts = sm.bundle_starts(path)
    assert set(starts) == {("regional", "22", 1), ("regional", "22", 0)}
