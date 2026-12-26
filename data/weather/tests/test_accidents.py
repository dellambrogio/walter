"""Tests for accidents.py with a made-up accident list."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import accidents  # noqa: E402

HEADER = (
    "avalanche.id,date,date.quality,hydrological.year,canton,municipality,"
    '"start.zone.coordinates.latitude","start.zone.coordinates.longitude",coordinates.quality,'
    "start.zone.elevation,start.zone.slope.aspect,start.zone.inclination,"
    '"forecasted.dangerlevel.rating1","forecasted.dangerlevel.rating1.subdivision",'
    '"forecasted.dangerlevel.rating2","forecasted.dangerlevel.rating2.subdivision",'
    '"forecasted.most.dangerous.aspect.and.elevation",number.dead,number.caught,number.fully.buried,activity'
)
ABOUT = "WSL Institute\nAvalanche accidents\nUpdate: 1969-12-26 16:09 (UTC)\n"
LATER = '"b",1969-12-12,0,1969/70,"VD / BE","Testdorf, Dorf",46.5,7.25,,2029,NE,40_45,3,=,,,true,1,6,2,tour'
EARLIER = '"a",1969-11-08,0,1969/70,VS,Bergwil,46.1,7.9,,,,,,,,,,0,1,0,offpiste'
NOWHERE = '"c",1969-12-13,0,1969/70,VS,Bergwil,,,,,,,,,,,,0,1,0,offpiste'


def test_parse() -> None:
    early, late = accidents.parse(ABOUT + "\n".join([HEADER, LATER, NOWHERE, EARLIER]))
    assert early["properties"]["date"] == "1969-11-08"
    assert (early["properties"]["height_m"], early["properties"]["danger"]) == (None, "")
    assert late["geometry"]["coordinates"] == [7.25, 46.5]
    assert late["properties"] == {
        "date": "1969-12-12",
        "place": "Testdorf, Dorf",
        "canton": "VD / BE",
        "height_m": 2029,
        "aspect": "NE",
        "danger": "3",
        "dead": 1,
        "caught": 6,
        "buried": 2,
        "activity": "tour",
    }


def test_no_accidents_yet() -> None:
    assert accidents.parse(ABOUT + HEADER) == []


def test_another_file() -> None:
    with pytest.raises(ValueError, match="no header"):
        accidents.parse("<html>Not found</html>")


@pytest.mark.parametrize(
    ("first", "second", "expected"),
    [
        (("3", "-"), ("", ""), "3-"),
        (("2", "+"), ("3", "-"), "3-"),
        (("3", "="), ("3", "+"), "3+"),
        (("3", "="), ("3", "-"), "3"),
    ],
)
def test_danger_is_the_higher(first: tuple[str, str], second: tuple[str, str], expected: str) -> None:
    row = {}
    for n, (level, subdivision) in ((1, first), (2, second)):
        row[f"forecasted.dangerlevel.rating{n}"] = level
        row[f"forecasted.dangerlevel.rating{n}.subdivision"] = subdivision
    assert accidents.danger(row) == expected
