"""Tests for the public transport stops (no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import bav_stops  # noqa: E402


def stop(name: str, code: str, kind: str = "VP", end: str = "") -> dict[str, str]:
    return {
        "Name": name,
        "Betriebspunkttyp_Code": kind,
        "Verkehrsmittel_Code": code,
        "Gueltigkeit_EndeGueltigkeit": end,
        "E": "2600000",
        "N": "1200000",
    }


def test_modes_main_first() -> None:
    assert bav_stops.modes("A") == "bus"
    assert bav_stops.modes("AC") == "tram,bus"
    assert bav_stops.modes("AB") == "train,bus"
    assert bav_stops.modes("EGH") == "rack,cablecar,chairlift"
    assert bav_stops.modes("") is None


def test_rows() -> None:
    found = bav_stops.rows(
        [
            stop("Bern, Zytglogge", "AC"),
            stop("Bern", "B", kind="VPG"),
            stop("Weiche", "B", kind="Vzw"),  # not a stop
            stop("Gone", "A", end="20261201"),  # no longer valid
            stop("Until Christmas", "A", end="20261224"),
            stop("Nothing", ""),
        ],
        today="20261212",
    )
    # Bern's old observatory, LV95's origin; trains first
    assert found == [
        [7.43863, 46.95108, "Bern", "train"],
        [7.43863, 46.95108, "Bern, Zytglogge", "tram,bus"],
        [7.43863, 46.95108, "Until Christmas", "bus"],
    ]
