"""Tests for forecast.py with made-up forecast files (July 1969: Swiss time was UTC+1, no summer time)."""

import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import forecast  # noqa: E402

RUN = dt.datetime(1969, 7, 20, 0, 0, tzinfo=dt.UTC)
DATES = [dt.date(1969, 7, 20), dt.date(1969, 7, 21)]
COORDINATES = "point_coordinates_lv95_east;point_coordinates_lv95_north"
META = f"""point_id;point_type_id;station_abbr;postal_code;point_name;point_height_masl;{COORDINATES}
1;1;ARO;;Arosa;1878.0;2771031.0;1184830.0
381800;2;;3818;Grindelwald;1034.0;2645000.0;1164000.0
9;3;;;Testhorn;3000.0;2650000.0;1160000.0"""


def file(param: str, *lines: str) -> str:
    return "\n".join([f"point_id;point_type_id;Date;{param}", *lines])


def test_daily_as_the_browser_makes_it() -> None:
    # the same files as in app/src/data_providers/meteoswiss/source.test.ts
    files = {
        "jp2000d0": file("jp2000d0", "1;1;196907190000;4", "1;1;196907200000;1", "381800;2;196907210000;5"),
        "rka150p0": file("rka150p0", "1;1;196907200000;0.0", "381800;2;196907210000;-"),
        "tre200pn": file("tre200pn", "1;1;196907200000;8.1"),
        "tre200px": file("tre200px", "1;1;196907200000;19.4"),
    }
    d = forecast.daily(RUN, META, files, DATES[0])
    assert d["run"] == "1969-07-20T00:00:00Z"
    assert d["dates"] == ["1969-07-20", "1969-07-21"]
    assert [p["name"] for p in d["points"]] == ["Arosa", "3818 Grindelwald"]  # Testhorn has no values
    assert d["points"][0]["days"] == [[1, 0, 8.1, 19.4], None]
    assert d["points"][1]["days"] == [None, [5, None, None, None]]


def test_an_hour_takes_the_value_that_covers_it() -> None:
    # 08-09 in Switzerland is 07-08 UTC: its sum is the 08:00 UTC value, the 3 hours around it end at 09:00
    # UTC (10:00), the freezing level is the one at 07:00 UTC
    at_8 = forecast.HOURS.index(8)
    assert forecast.slot("196907200800", 1, DATES) == at_8
    assert forecast.slot("196907200900", 2, DATES) == at_8
    assert forecast.slot("196907200700", 0, DATES) == at_8
    assert forecast.slot("196907210800", 1, DATES) == len(forecast.HOURS) + at_8


def test_summer_and_winter_time() -> None:
    summer, winter = dt.date(2026, 7, 1), dt.date(2026, 12, 1)
    assert forecast.slot("202607010700", 1, [summer]) == forecast.HOURS.index(8)
    assert forecast.slot("202612010800", 1, [winter]) == forecast.HOURS.index(8)


def test_night_and_other_days_are_left_out() -> None:
    assert forecast.slot("196907200500", 1, DATES) is None  # 05-06
    assert forecast.slot("196907200600", 1, DATES) == 0  # 06-07, the first
    assert forecast.slot("196907201900", 1, DATES) == len(forecast.HOURS) - 1  # 19-20, the last
    assert forecast.slot("196907202000", 1, DATES) is None
    assert forecast.slot("196907221200", 1, DATES) is None


def test_hourly_rounds_and_leaves_gaps_null() -> None:
    v = forecast.hourly(
        file("x", "1;1;196907200600;1.26", "1;1;196907200700;-"), forecast.Hourly("rain", 1, 1), DATES
    )
    assert v[1, 1][:2] == [1.3, None]
    assert len(v[1, 1]) == 2 * len(forecast.HOURS)
    whole = forecast.hourly(file("x", "1;1;196907200600;41.7"), forecast.Hourly("gust", 1, 0), DATES)
    assert whole[1, 1][0] == 42
    tens = forecast.hourly(file("x", "1;1;196907200500;1834"), forecast.Hourly("zero", 0, -1), DATES)
    assert tens[1, 1][0] == 1830


def test_a_day_gets_its_hiking_hours() -> None:
    n = len(forecast.HOURS)
    eight = forecast.HOURS.index(8)
    rain: list[float | None] = [0.0] * (2 * n)
    rain[0] = 9.0  # 06-07: before the hike
    rain[eight], rain[eight + 9], rain[eight + 10] = 0.4, 0.3, 5.0  # 08-09, 17-18, and 18-19: after it
    chance: list[float | None] = [10] * (2 * n)
    chance[eight + 3] = 40
    sun: list[float | None] = [30] * (2 * n)
    sun[n + eight] = None  # the second day lacks an hour
    values: dict[str, forecast.Values] = {p: {} for p in forecast.HOURLY}
    values |= {"rre150h0": {(1, 1): rain}, "rp0003i0": {(1, 1): chance}, "sre000h0": {(1, 1): sun}}
    point: forecast.Point = {"kind": 1, "id": 1, "name": "", "height_m": 0, "x": 0, "y": 0, "days": []}
    point["days"] = [[1, 14.7, 1, 9], [1, 0, 1, 9]]
    other: forecast.Point = {**point, "id": 2, "days": [[1, 0, 1, 9], None]}  # no hours at all
    twice: forecast.Point = {**point, "days": [*point["days"]]}  # as in MeteoSwiss's list: the same days
    points = [point, twice, other]
    forecast.add_hiking({"run": "", "dates": ["1969-07-20", "1969-07-21"], "points": points}, values)
    assert point["days"] == [[1, 14.7, 1, 9, 0.7, 40, 300], [1, 0, 1, 9]]
    assert twice["days"] == point["days"]
    assert other["days"] == [[1, 0, 1, 9], None]


def test_shards_hold_each_point_once_with_every_field() -> None:
    n = len(DATES) * len(forecast.HOURS)
    values: dict[str, forecast.Values] = {p: {(1, 1): [0.0] * n} for p in forecast.HOURLY}
    values["tre200h0"][2, 381800] = [5.0] * n
    s = forecast.shards(RUN, ["1969-07-20", "1969-07-21"], values)
    assert len(s) == forecast.SHARDS
    assert sum(len(x["points"]) for x in s) == 2
    town = s[381800 % forecast.SHARDS]["points"]["2/381800"]
    assert len(town) == len(forecast.FIELDS)
    assert town[forecast.FIELDS.index("temp")][0] == 5
    assert town[forecast.FIELDS.index("rain")][0] is None
