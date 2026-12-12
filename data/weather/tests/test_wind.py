"""Tests for wind.py with made-up model fields (no download). Dates in 1969."""

import datetime as dt
import struct
import sys
import zlib
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[1]))
import fog  # noqa: E402
import wind  # noqa: E402


def test_direction_is_where_it_blows_from() -> None:
    # u east, v north (m/s): a wind blowing northwards comes from the south
    u = np.array([0.0, 0.0, 10.0, -10.0])
    v = np.array([10.0, -10.0, 0.0, 0.0])
    speed, direction = wind.wind(u, v)
    assert np.allclose(speed, 36.0)
    assert np.allclose(direction, [180, 0, 270, 90])


def test_encode() -> None:
    u = np.array([[0.0, 100.0]])
    v = np.array([[-5.0, 0.0]])  # 18 km/h from the north; 360 km/h from the west
    gust = np.array([[10.0, 1.0]])  # 36 km/h; under the mean wind: the mean wind
    px = wind.encode(u, v, gust)
    assert px.shape == (1, 2, 3)
    assert list(px[0, 0]) == [18, 0, 36]
    assert list(px[0, 1]) == [255, 192, 255]  # capped; from the west: 270° = 192 × 360/256


def test_png_rgb_round_trip() -> None:
    pixels = np.arange(2 * 3 * 3, dtype=np.uint8).reshape(2, 3, 3)
    data = wind.png_rgb(pixels)
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    w, h, depth, colour = struct.unpack(">IIBB", data[16:26])
    assert (w, h, depth, colour) == (3, 2, 8, 2)
    idat_len = struct.unpack(">I", data[33:37])[0]
    raw = zlib.decompress(data[41 : 41 + idat_len])
    for r in range(2):  # Sub: each byte the difference to the one 3 to its left
        line = raw[r * 10 : (r + 1) * 10]
        assert line[0] == 1
        out = list(line[1:])
        for i in range(3, 9):
            out[i] = (out[i] + out[i - 3]) % 256
        assert bytes(out) == pixels[r].tobytes()


def test_halve() -> None:
    field = np.arange(float(wind.snow.HEIGHT * wind.snow.WIDTH)).reshape(wind.snow.HEIGHT, wind.snow.WIDTH)
    mean, top = wind.halve(field), wind.halve(field, "max")
    assert mean.shape == top.shape == (wind.HEIGHT, wind.WIDTH)
    w = wind.snow.WIDTH
    assert mean[0, 0] == (0 + 1 + w + w + 1) / 4
    assert top[0, 0] == w + 1
    assert top[-1, 0] == field[-1, 1]  # the last row, repeated
    assert wind.SOUTH < wind.snow.SOUTH


def utc(day: int, hour: int) -> dt.datetime:
    return dt.datetime(1969, 7, day, hour, tzinfo=dt.UTC)


def test_newest_run_takes_the_ski_hours() -> None:
    # A run from 20 July 1969 00 UTC: +0 … +33 h. Switzerland had no summer time then (UTC+1): 8 … 16 Swiss
    # are 07 … 15 UTC
    ref = "1969-07-20T00:00:00Z"
    times = [utc(20, 0) + dt.timedelta(hours=h) for h in range(34)]
    items = [
        (v, ref, t, f"{v}/{t:%d%H}")
        for v in wind.VARIABLES
        for t in times
        if not (v == "VMAX_10M" and t == times[0])
    ]
    # an older run, complete too, isn't taken
    items += [(v, "1969-07-19T21:00:00Z", t, "old") for v in wind.VARIABLES for t in times]
    run, files, hours = wind.newest_run(items)
    assert run == ref
    swiss = [(h.astimezone(fog.SWISS).day, h.astimezone(fog.SWISS).hour) for h in hours]
    assert swiss == [(20, 8), (20, 10), (20, 12), (20, 14), (20, 16), (21, 8), (21, 10)]
    assert files[("VMAX_10M", hours[0])] == f"VMAX_10M/{hours[0]:%d%H}"


def test_newest_run_skips_a_run_missing_a_gust() -> None:
    ref, older = "1969-07-20T03:00:00Z", "1969-07-20T00:00:00Z"
    new_times = [utc(20, 3) + dt.timedelta(hours=h) for h in range(34)]
    old_times = [utc(20, 0) + dt.timedelta(hours=h) for h in range(34)]
    items = [
        (v, ref, t, "new")
        for v in wind.VARIABLES
        for t in new_times
        if not (v == "VMAX_10M" and t == utc(20, 9))
    ]
    items += [(v, older, t, "old") for v in wind.VARIABLES for t in old_times]
    assert wind.newest_run(items)[0] == older


def test_hours_grouped_by_swiss_day() -> None:
    index: wind.Index = {
        "run": "",
        "runs": {},
        "source": "",
        "step_kmh": 1,
        "grid": fog.grid(),
        "rows": "mercator",
        "days": [],
    }
    for t in (utc(20, 7), utc(20, 15), utc(21, 7)):
        wind.add_hour(index, t, fog.file_name(t), 40)
    assert [d["day"] for d in index["days"]] == ["1969-07-20", "1969-07-21"]
    assert [h["hour"] for h in index["days"][0]["hours"]] == [8, 16]
    assert index["days"][0]["hours"][0]["time"] == "1969-07-20T07:00:00Z"
