import sys
from collections.abc import Iterator
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import report  # noqa: E402
from classify import Seen, finding  # noqa: E402
from fetch import Response  # noqa: E402
from model import Verdict  # noqa: E402
from store import DAY, MAX_INTERVAL, Busy, Store  # noqa: E402

URL = "https://example.org/"


@pytest.fixture
def store(tmp_path: Path) -> Iterator[Store]:
    s = Store(tmp_path)
    yield s
    s.close()


def answer(url: str, text: str, fetched: float) -> Response:
    return {
        "url": url,
        "final_url": url,
        "status": 200,
        "headers": {"content-type": "text/html"},
        "text": text,
        "image": None,
        "error": None,
        "fetched": fetched,
        "from_cache": False,
    }


def test_an_answer_comes_back_as_it_was(store: Store) -> None:
    r = answer(URL, "Säntis", 1.0)
    store.keep("", r)
    assert store.answer(URL, "") == {**r, "from_cache": True}
    assert store.answer(URL, "head") is None


def test_prune_drops_old_answers_and_their_pages(store: Store) -> None:
    import time

    store.keep("", answer(URL, "old", 1.0))
    store.keep("", answer(URL + "a", "new", time.time()))
    store.keep("", answer(URL + "b", "new", time.time()))  # the same text: one file
    assert len(list(store.pages.glob("*/*.gz"))) == 2
    assert store.prune() == 1 and store.answer(URL, "") is None
    assert (store.answer(URL + "b", "") or {}).get("text") == "new"


def test_one_crawl_at_a_time(store: Store) -> None:
    with pytest.raises(Busy):
        Store(store.folder)


def test_a_site_that_stays_the_same_is_read_less_often(store: Store) -> None:
    assert store.interval(URL) == DAY
    store.scanned(URL, ["a"], 1)
    store.scanned(URL, ["a"], 2)
    store.scanned(URL, ["a"], 2)  # the same reading, from the cache: no change
    assert store.interval(URL) == 2 * DAY
    for at in range(3, 12):
        store.scanned(URL, ["a"], at)
    assert store.interval(URL) == MAX_INTERVAL
    store.scanned(URL, ["b"], 20)
    assert store.interval(URL) == MAX_INTERVAL / 2


def test_images_are_kept(store: Store) -> None:
    seen: Seen = {
        "sha256": "a",
        "fetched": 1.0,
        "updated": None,
        "renewed": True,
        "note": None,
        "every_min": 5,
    }
    store.images[URL] = seen
    assert store.images[URL] == seen and store.images.get("other") is None and list(store.images) == [URL]


def test_changes_since_the_last_whole_run(store: Store) -> None:
    def found(**verdicts: Verdict) -> dict:
        return {URL + k: [finding(URL + k, None, v)] for k, v in verdicts.items()}

    store.start(True, "")
    assert store.verdicts_before() == {}
    store.save_findings(found(a="image", b="dead", c="viewer"))
    store.finish(1, 3, 3)
    store.start(False, "")  # a trial: not compared with
    store.finish(1, 0, 0)
    store.start(True, "")
    text = "\n".join(report.changes(store.verdicts_before(), found(a="stale", b="image", c="viewer")))
    assert "1 links became usable, 1 no longer are" in text
    assert f"{URL}a: image → stale" in text and f"{URL}b: dead → image" in text and f"{URL}c" not in text
