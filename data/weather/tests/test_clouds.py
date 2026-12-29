"""Tests for clouds.py with made-up model fields (no download). Dates in 1969."""

import datetime as dt
import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import clouds  # noqa: E402
import fog  # noqa: E402

REF = "1969-07-20T06:00:00Z"
START = dt.datetime(1969, 7, 20, 6, tzinfo=dt.UTC)


def test_rates_split_rain_and_snow() -> None:
    total = np.array([4.0, 10.0, 1.0, 3.0])
    before = np.array([0.0, 4.0, 1.0, 5.0])  # the last: less than before (rounding): none
    snowfall = np.array([0.0, 4.0, 0.0, 0.0])
    snow_before = np.array([0.0, 0.0, 0.0, 0.0])
    rain, snow_ = clouds.rates(total, before, snowfall, snow_before, 2)
    assert np.allclose(rain, [2.0, 1.0, 0.0, 0.0])
    assert np.allclose(snow_, [0.0, 2.0, 0.0, 0.0])


def test_rates_snow_never_over_the_total() -> None:
    rain, snow_ = clouds.rates(np.array([1.0]), np.array([0.0]), np.array([3.0]), np.array([0.0]), 1)
    assert rain[0] == 0 and snow_[0] == 1


def test_rates_at_the_runs_start() -> None:
    rain, snow_ = clouds.rates(np.array([1.0]), np.array([0.0]), np.array([0.0]), np.array([0.0]), 0)
    assert rain[0] == 0 and snow_[0] == 0


def test_encode() -> None:
    px = clouds.encode(
        np.array([[0.04, 30.0]]), np.array([[1.26, 0.0]]), np.array([[55.4, 120.0]]), np.array([[0.0, 5.0]])
    )
    assert px.shape == (1, 2, 3)
    assert list(px[0, 0]) == [0, 13, 55]
    assert list(px[0, 1]) == [255, 0, 100 + clouds.STORM]  # capped; a storm


def test_since_is_two_hours_back_not_before_the_run() -> None:
    assert clouds.since(START + dt.timedelta(hours=4), START) == START + dt.timedelta(hours=2)
    assert clouds.since(START + dt.timedelta(hours=1), START) == START
    assert clouds.since(START, START) == START


def item(variable: str, hours: int) -> fog.Item:
    return (variable, REF, START + dt.timedelta(hours=hours), f"https://example.org/{variable}/{hours}")


def test_newest_run_needs_the_hours_before() -> None:
    # 06Z (08 Swiss summer time) … +33 h: every variable every hour
    items = [item(v, h) for v in clouds.VARIABLES for h in range(fog.CH1.steps + 1)]
    ref, files, hours = clouds.newest_run(items)
    assert ref == REF
    assert [h.astimezone(fog.SWISS).hour for h in hours[:5]] == [8, 10, 12, 14, 16]
    # without the precipitation at 10 Swiss (the start of 12's): no complete run
    gap = [i for i in items if not (i[0] == "TOT_PREC" and i[2] == START + dt.timedelta(hours=2))]
    try:
        clouds.newest_run(gap)
    except OSError:
        pass
    else:
        raise AssertionError("a run with a gap was taken")
    assert files[("LPI", START)].endswith("/LPI/0")


def test_ground_steps() -> None:
    assert list(clouds.ground(np.array([0.0, 1234.0, 9000.0]))) == [0, 62, 255]


def test_encode_layers() -> None:
    px = clouds.encode_layers(np.array([[12.4, 130.0]]), np.array([[0.0, 55.6]]), np.array([[-3.0, 100.0]]))
    assert px.tolist() == [[[12, 0, 0], [100, 56, 100]]]


def test_has_base() -> None:
    # 20,904 m: the model's "no ceiling"; NaN: no value
    assert clouds.has_base(np.array([0.0, 850.0, 20904.0, np.nan])).tolist() == [1, 1, 0, 0]


def test_encode_base() -> None:
    # all cells with a base at 800 m; 3 of 4 at 1,000 m (their mean times the share); half or fewer: none
    share = np.array([[1.0, 0.75, 0.5, 0.0, 1.0]])
    base_sum = np.array([[800.0, 750.0, 600.0, 0.0, 20000.0]])
    assert clouds.encode_base(share, base_sum).tolist() == [[16, 20, clouds.BASE_NONE, clouds.BASE_NONE, 254]]


def test_two_models_with_the_same_run_keep_their_fields_apart(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    # both 00Z: ICON-CH1 ends at 09Z the next day, where the rain of ICON-CH2's first hour (11Z) starts
    ref = "1969-07-20T00:00:00Z"
    start = dt.datetime(1969, 7, 20, tzinfo=dt.UTC)
    cells = {fog.CH1.name: 4, fog.CH2.name: 2}
    found = [
        fog.Run(
            model,
            ref,
            {
                (v, start + dt.timedelta(hours=h)): f"{model.name}/{v}"
                for v in clouds.VARIABLES
                for h in range(model.steps + 1)
            },
        )
        for model in (fog.CH1, fog.CH2)
    ]
    lon, lat = np.radians([8.0, 8.1, 8.2, 8.3]), np.radians([47.0, 47.1, 47.2, 47.3])

    def constants(size: int, model: fog.Model) -> dict[str, fog.Field]:
        assert size == cells[model.name]
        return {"CLON": lon[:size], "CLAT": lat[:size], "HSURF": np.full(size, 500.0)}

    monkeypatch.setattr(fog, "use_definitions", lambda: None)
    monkeypatch.setattr(fog, "runs", lambda newest: found)
    monkeypatch.setattr(fog, "download", lambda url, path: Path(url))
    monkeypatch.setattr(fog, "read_grib", lambda path: {path.name: np.zeros(cells[path.parent.name])})
    monkeypatch.setattr(fog, "constants", constants)
    index = clouds.convert(tmp_path)
    models = [h["model"] for day in index["days"] for h in day["hours"]]
    assert set(models) == set(cells)
