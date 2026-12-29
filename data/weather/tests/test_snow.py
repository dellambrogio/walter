"""Tests for snow.py with made-up model fields (no download)."""

import datetime as dt
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[1]))
import fog  # noqa: E402
import snow  # noqa: E402


def test_rows_are_even_in_mercator() -> None:
    def lat_at(row: float) -> float:  # the latitude a row's edge is at (0: north edge)
        y = snow.Y_NORTH - (snow.Y_NORTH - snow.Y_SOUTH) * row / snow.HEIGHT
        return float(np.degrees(2 * np.arctan(np.exp(y)) - np.pi / 2))

    # the middle edge is north of the middle latitude (Mercator stretches northwards)
    assert lat_at(snow.HEIGHT / 2) > (snow.NORTH + snow.SOUTH) / 2
    lat = np.array([lat_at(0.5), lat_at(122.5), lat_at(244.5), 46.0])
    lon = np.array([snow.WEST + 0.001, 8.0, snow.EAST - 0.001, 4.0])
    where, inside = snow.cells(lon, lat)
    assert list(inside) == [True, True, True, False]
    assert [int(w) // snow.WIDTH for w in where[:3]] == [0, 122, 244]
    assert int(where[0]) % snow.WIDTH == 0 and int(where[2]) % snow.WIDTH == snow.WIDTH - 1


def test_regrid_means_and_fills() -> None:
    n = snow.WIDTH * snow.HEIGHT
    where = np.array([0, 0, 2], dtype=np.intp)
    inside = np.array([True, True, True])
    out = snow.regrid(np.array([0.2, 0.4, 1.0]), where, inside)
    assert abs(out[0, 0] - 0.3) < 1e-9
    assert abs(out[0, 2] - 1.0) < 1e-9
    assert out[0, 1] > 0  # empty: filled from its neighbours
    assert out.size == n


def test_encode() -> None:
    assert list(snow.encode(np.array([0.0, 0.009, 0.45, 9.0]))) == [0, 0, 22, 255]


def test_one_hour_per_day_nearest_ten() -> None:
    start = dt.datetime(2026, 12, 5, 3, tzinfo=dt.UTC)  # 04:00 Swiss
    times = {start + dt.timedelta(hours=h) for h in range(34)}
    hours = snow.day_hours(times)
    assert [t.astimezone(fog.SWISS).strftime("%d %H") for t in hours] == ["05 10", "06 10"]
    late = {
        dt.datetime(2026, 12, 5, 15, tzinfo=dt.UTC) + dt.timedelta(hours=h) for h in range(3)
    }  # 16-18 Swiss
    assert [t.astimezone(fog.SWISS).hour for t in snow.day_hours(late)] == [16]


def test_a_day_from_the_first_model_that_reaches_it() -> None:
    ch1_start = dt.datetime(2026, 12, 11, 21, tzinfo=dt.UTC)  # +33 h: 13 Dec 07:00 Swiss
    ch2_start = dt.datetime(2026, 12, 11, 18, tzinfo=dt.UTC)
    ch1 = fog.Run(fog.CH1, "ch1", {("H_SNOW", ch1_start + dt.timedelta(hours=h)): "" for h in range(34)})
    ch2 = fog.Run(fog.CH2, "ch2", {("H_SNOW", ch2_start + dt.timedelta(hours=h)): "" for h in range(121)})
    days = snow.days_of([ch1, ch2])
    got = [(t.astimezone(fog.SWISS).strftime("%d %H"), r.model.name) for t, r in sorted(days.items())]
    assert got == [
        ("12 10", "ICON-CH1"),
        ("13 07", "ICON-CH1"),  # its last hours: still ICON-CH1's day
        ("14 10", "ICON-CH2"),
        ("15 10", "ICON-CH2"),
        ("16 10", "ICON-CH2"),
    ]


def test_encode_heights() -> None:
    assert snow.encode_heights(np.array([[-5.0, 0, 431, 4500, 9000]])).tolist() == [[0, 0, 22, 225, 255]]
