import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import classify  # noqa: E402
import workers  # noqa: E402

PAGE = "https://example.org/webcam"
HTML = '<title>Webcam</title><img src="cam.jpg"><iframe src="https://cams.example.net/1"></iframe>'


def test_run_here_or_in_a_process() -> None:
    assert workers.run(os.getpid) == os.getpid()
    here = workers.run(classify.facts, PAGE, HTML)
    assert here["said"] == ["https://example.org/cam.jpg"] and here["frames"] == [
        "https://cams.example.net/1"
    ]
    with workers.pool(1):
        assert workers.run(os.getpid) != os.getpid()
        assert workers.run(classify.facts, PAGE, HTML) == here
