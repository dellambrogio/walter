"""Tests for the MySwitzerland stage texts and photos (no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import myswitzerland  # noqa: E402


def test_credit_keeps_the_holder_only() -> None:
    st = "ST image for editorial and touristic use / Switzerland Tourism/Tamara Fehr"
    assert myswitzerland.credit(st) == "Switzerland Tourism / Tamara Fehr"
    partner = "Partner image for editorial and touristic use / PASCAL GERTSCHEN"
    assert myswitzerland.credit(partner) == "PASCAL GERTSCHEN"
    assert myswitzerland.credit("Full buy-out (no restrictions)") == "Switzerland Tourism"


def tour(stage: str | None, images: list[dict[str, str]], text: str = "A hike.") -> dict:
    return {"switzerlandMobility": {"stage": stage}, "abstract": text, "url": "https://x/", "image": images}


def test_photos_without_copyright_are_left_out() -> None:
    entry = myswitzerland.stage_entry(tour("1.01", [{"url": "https://images.schweizmobil.ch/a.jpg"}]))
    assert entry == ("1.01", {"text": "A hike.", "url": "https://x/", "image": None})
    holder = "ST image for editorial and touristic use / Jane Doe"
    credited = {"url": "https://b.jpg", "copyrightHolder": holder}
    entry = myswitzerland.stage_entry(tour("1.01", [{"url": "https://a.jpg"}, credited]))
    assert entry and entry[1]["image"] == {"url": "https://b.jpg", "credit": "Jane Doe"}


def test_only_stages_with_something_to_show() -> None:
    assert myswitzerland.stage_entry(tour(None, [])) is None  # not a SchweizMobil stage
    assert myswitzerland.stage_entry(tour("2.03", [], text="")) is None
