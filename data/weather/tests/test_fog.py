"""Tests for fog.py with made-up model fields (no download)."""

import datetime as dt
import json
import struct
import sys
import urllib.request
import zlib
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import fog  # noqa: E402

NAN = np.nan


def lonlat(row: int, col: int) -> tuple[float, float]:
    """The centre of a grid cell."""
    return fog.WEST + (col + 0.5) * fog.DLON, fog.NORTH - (row + 0.5) * fog.DLAT


def test_fog_rule() -> None:
    clcl = np.array([100, 100, 100, 30, 100, 100])
    clcm = np.array([0, 80, 0, 0, 0, 0])
    cdct = np.array([900, 900, 3000, 900, 400, -1000])
    hsurf = np.array([500, 500, 500, 500, 500, 500])
    top = fog.fog_top(clcl, clcm, cdct, hsurf)
    # fog; a layer above; too high a top; too little cloud; top under the ground; no cloud top at all
    assert top[0] == 900
    assert np.isnan(top[1:]).all()
    # overcast: the layer above, the deep cloud, the cloud without a top; not the thin cloud nor the fog
    assert fog.overcast(clcl, clcm, top).tolist() == [False, True, True, False, True, True]


def test_cells_and_regrid() -> None:
    # Two model cells in grid cell (10, 20), one foggy (top 800); one in (10, 21), foggy (1000); one outside
    a, b = lonlat(10, 20), lonlat(10, 21)
    lon = np.array([a[0] - 0.002, a[0] + 0.002, b[0], 4.0])
    lat = np.array([a[1], a[1], b[1], 46.0])
    where, inside = fog.cells(lon, lat)
    assert list(inside) == [True, True, True, False]
    assert where[0] == 10 * fog.WIDTH + 20
    cloudy = np.array([False, True, False, False])
    top, grey = fog.regrid(np.array([800.0, NAN, 1000.0, 700.0]), cloudy, where, inside)
    assert top.shape == grey.shape == (fog.HEIGHT, fog.WIDTH)
    assert top[10, 20] == 800  # half the cell is fog: fog, its top the foggy one's
    assert not grey[10, 20]  # fog wins
    assert top[10, 21] == 1000
    assert np.isnan(top[200, 300])  # far from any model cell
    assert not grey[200, 300]


def test_regrid_overcast() -> None:
    a = lonlat(30, 30)
    where, inside = fog.cells(np.array([a[0] - 0.002, a[0] + 0.002]), np.array([a[1], a[1]]))
    top, grey = fog.regrid(np.array([NAN, NAN]), np.array([True, False]), where, inside)
    assert grey[30, 30] and np.isnan(top[30, 30])


def test_regrid_fills_a_cell_without_model_cells_from_its_neighbours() -> None:
    around = [lonlat(50 + dr, 50 + dc) for dr in (-1, 0, 1) for dc in (-1, 0, 1) if (dr, dc) != (0, 0)]
    where, inside = fog.cells(np.array([p[0] for p in around]), np.array([p[1] for p in around]))
    top, _ = fog.regrid(np.full(8, 1200.0), np.zeros(8, dtype=bool), where, inside)
    assert top[50, 50] == 1200


def test_smooth_flattens_the_top_and_keeps_where_the_fog_is() -> None:
    top = np.full((fog.HEIGHT, fog.WIDTH), NAN)
    top[100:110, 100:110] = 900.0
    top[104, 104] = 1500.0  # one odd cell
    out = fog.smooth(top)
    assert out[104, 104] == 900
    assert np.isnan(out[99, 99])  # no fog stays no fog
    assert out[100, 100] == 900


def test_despeckle_drops_lone_overcast_cells() -> None:
    grey = np.zeros((fog.HEIGHT, fog.WIDTH), dtype=bool)
    grey[10, 10] = True  # alone
    grey[50:60, 50:60] = True  # an area
    out = fog.despeckle(grey)
    assert not out[10, 10]
    assert out[55, 55] and out[50, 55]  # an edge cell has 6 of 9
    assert not out[50, 50]  # a corner has 4 of 9


def test_encode() -> None:
    px = fog.encode(
        np.array([[NAN, 850.0, 5.0, 9000.0, NAN]]), np.array([[False, False, False, False, True]])
    )
    assert px.tolist() == [[0, 42, 1, 254, 255]]  # 850 m ≈ 42 × 20 m; never 0 when foggy; capped; overcast


def test_deck() -> None:
    cloudy = np.array([True, True, False, True])
    cdct = np.array([3000.0, -1000.0, 1500.0, 2200.0])
    hsurf = np.array([500.0, 500.0, 500.0, 2500.0])
    # overcast with a top; no top; not overcast; a top under the ground
    assert np.isnan(fog.deck_top(cloudy, cdct, hsurf)[1:]).all()
    assert fog.deck_top(cloudy, cdct, hsurf)[0] == 3000
    # Two model cells with a top in grid cell (30, 30), one without: the mean of the two; only where overcast
    a = lonlat(30, 30)
    where, inside = fog.cells(np.array([a[0] - 0.002, a[0], a[0] + 0.002]), np.array([a[1]] * 3))
    grey = np.zeros((fog.HEIGHT, fog.WIDTH), dtype=bool)
    grey[30, 30] = True
    out = fog.deck(np.array([2000.0, NAN, 3000.0]), grey, where, inside)
    assert out[30, 30] == 2500
    assert np.isnan(out[30, 31])  # a neighbour with the same top, but not overcast
    assert fog.encode(out, np.zeros_like(grey))[30, 30] == 125  # 2500 m in 20 m steps


def test_plateau() -> None:
    top = np.full((fog.HEIGHT, fog.WIDTH), NAN)
    assert fog.plateau(top) is None
    top[60:130, 80:250] = 845.0  # most of the Plateau box
    assert fog.plateau(top) == 840
    grey = np.zeros((fog.HEIGHT, fog.WIDTH), dtype=bool)
    assert fog.plateau_overcast(grey) == 0
    grey[:, :] = True
    assert fog.plateau_overcast(grey) == 1


def unpng(data: bytes) -> np.ndarray:
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    pos, idat, size = 8, b"", (0, 0)
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos : pos + 4])
        kind, body = data[pos + 4 : pos + 8], data[pos + 8 : pos + 8 + length]
        assert struct.unpack(">I", data[pos + 8 + length : pos + 12 + length])[0] == zlib.crc32(kind + body)
        if kind == b"IHDR":
            size = struct.unpack(">II", body[:8])
            assert body[8:10] == b"\x08\x00"  # 8-bit greyscale
        if kind == b"IDAT":
            idat += body
        pos += 12 + length
    w, h = size
    raw = np.frombuffer(zlib.decompress(idat), dtype=np.uint8).reshape(h, w + 1)
    assert (raw[:, 0] == 0).all()
    return raw[:, 1:]


def test_png_round_trip() -> None:
    pixels = np.zeros((fog.HEIGHT, fog.WIDTH), dtype=np.uint8)
    pixels[3, 7] = 42
    assert (unpng(fog.png8(pixels)) == pixels).all()
    assert len(fog.png8(pixels)) < 2000  # mostly zeros: tiny


def test_hours_and_names() -> None:
    # 20 July 1969: no summer time in Switzerland yet (UTC+1)
    assert fog.in_day(dt.datetime(1969, 7, 20, 5, tzinfo=dt.UTC))  # 06:00
    assert not fog.in_day(dt.datetime(1969, 7, 20, 4, tzinfo=dt.UTC))  # 05:00
    assert fog.in_day(dt.datetime(1969, 7, 20, 17, tzinfo=dt.UTC))  # 18:00
    assert not fog.in_day(dt.datetime(1969, 7, 20, 18, tzinfo=dt.UTC))
    assert fog.file_name(dt.datetime(1969, 7, 20, 9, tzinfo=dt.UTC)) == "19690720T0900Z.png"


def test_newest_complete_run() -> None:
    t0 = dt.datetime(1969, 7, 20, 0, tzinfo=dt.UTC)

    def run(ref: str, start: dt.datetime, skip: str | None = None) -> list[fog.Item]:
        return [
            (v, ref, start + dt.timedelta(hours=h), f"{ref}/{v}/{h}")
            for v in fog.VARIABLES
            for h in range(34)
            if not (v == skip and h == 20)
        ]

    older = run("1969-07-20T00:00:00Z", t0)
    newer = run("1969-07-20T03:00:00Z", t0 + dt.timedelta(hours=3), skip="CDCT")  # still being published
    ref, files = fog.newest_run(older + newer)
    assert ref == "1969-07-20T00:00:00Z"
    assert files[("CLCL", t0)] == "1969-07-20T00:00:00Z/CLCL/0"
    with pytest.raises(OSError):
        fog.newest_run(newer)


def test_plan_takes_the_second_model_after_the_first() -> None:
    t0 = dt.datetime(1969, 7, 20, 0, tzinfo=dt.UTC)
    ch1 = fog.Run(
        fog.CH1, "1969-07-20T00:00:00Z", {("CLCL", t0 + dt.timedelta(hours=h)): "1" for h in range(34)}
    )
    # ICON-CH2's run is older: its first hours overlap ICON-CH1's, which wins them
    ch2_start = t0 - dt.timedelta(hours=6)
    ch2 = fog.Run(
        fog.CH2,
        "1969-07-19T18:00:00Z",
        {("CLCL", ch2_start + dt.timedelta(hours=h)): "2" for h in range(121)},
    )
    out = fog.plan([ch1, ch2], fog.in_day)
    times = [t for t, _ in out]
    assert times == sorted(set(times))
    first_ch2 = next(t for t, r in out if r.model == fog.CH2)
    assert all(r.model == fog.CH1 for t, r in out if t < first_ch2)
    assert first_ch2 > t0 + dt.timedelta(hours=33)
    days = {t.astimezone(fog.SWISS).date() for t, _ in out}
    assert len(days) == 5  # 20 to 24 July: ICON-CH2 to its +120 h (24 July 18 UTC)
    assert fog.run_names([ch1, ch2]) == {"ICON-CH1": ch1.ref, "ICON-CH2": ch2.ref}
    assert fog.newest_key([ch1, ch2]) == fog.index_key({"run": ch1.ref, "runs": fog.run_names([ch1, ch2])})
    assert fog.index_key({"run": ch1.ref}) == ch1.ref  # an index from before ICON-CH2


def test_runs_go_on_without_the_second_model() -> None:
    def newest(model: fog.Model) -> tuple[str, fog.Files]:
        if model == fog.CH2:
            raise OSError("none online")
        return "ref", {}

    assert [r.model for r in fog.runs(newest)] == [fog.CH1]

    def none(model: fog.Model) -> tuple[str, fog.Files]:
        raise OSError("none online")

    with pytest.raises(OSError):
        fog.runs(none)


class Answer:
    """What urlopen gives back, as a context manager"""

    def __enter__(self) -> "Answer":
        return self

    def __exit__(self, *_: object) -> bool:
        return False

    def read(self) -> bytes:
        return b"ok"


def test_request_tries_again_after_a_reset(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[int] = []

    def urlopen(*_args: object, **_kwargs: object) -> Answer:
        calls.append(1)
        if len(calls) < 3:
            raise ConnectionResetError(104, "Connection reset by peer")
        return Answer()

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)
    monkeypatch.setattr(fog.time, "sleep", lambda _s: None)
    assert fog.request("https://example.org/x", waits=(0, 0, 0)) == b"ok"
    assert len(calls) == 3


def test_request_gives_up_after_the_last_try(monkeypatch: pytest.MonkeyPatch) -> None:
    def urlopen(*_args: object, **_kwargs: object) -> Answer:
        raise ConnectionResetError(104, "Connection reset by peer")

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)
    monkeypatch.setattr(fog.time, "sleep", lambda _s: None)
    with pytest.raises(ConnectionResetError):
        fog.request("https://example.org/x", waits=(0, 0))


def test_download_shares_a_file_between_scripts(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    fetched: list[str] = []

    def request(url: str) -> bytes:
        fetched.append(url)
        return url.encode()

    monkeypatch.setattr(fog, "request", request)
    monkeypatch.setenv(fog.FILES_ENV, str(tmp_path / "shared"))
    a, b = "https://example.org/run1/clcl.grib2", "https://example.org/run2/clcl.grib2"
    first = fog.download(a, tmp_path / "fog-CLCL.grib2")
    again = fog.download(a, tmp_path / "clouds-CLCL.grib2")  # clouds.py after fog.py: not downloaded again
    signed = fog.download(a + "?Signature=other", tmp_path / "wind.grib2")  # signed again: the same file
    other = fog.download(b, tmp_path / "clouds-CLCL.grib2")  # the same name in a newer run: its own file
    assert fetched == [a, b]
    assert signed == first and first.name.endswith("-clcl.grib2")
    assert first == again != other
    assert first.read_bytes() == a.encode() and other.read_bytes() == b.encode()
    assert not list((tmp_path / "shared").glob("*.part"))


def test_download_without_a_shared_folder_writes_the_path(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(fog, "request", lambda url: b"x")
    monkeypatch.delenv(fog.FILES_ENV, raising=False)
    path = tmp_path / "CLCL.grib2"
    assert fog.download("https://example.org/clcl.grib2", path) == path
    assert path.read_bytes() == b"x"


def test_search_skips_a_file_listed_before_it_is_there(monkeypatch: pytest.MonkeyPatch) -> None:
    def feature(hour: int, assets: dict[str, dict[str, str]]) -> dict[str, object]:
        times = {
            "datetime": f"1969-07-20T{hour:02}:00:00Z",
            "forecast:reference_datetime": "1969-07-20T06:00:00Z",
        }
        return {"properties": times, "assets": assets}

    page = {"features": [feature(6, {"a": {"href": "https://example.org/a"}}), feature(7, {})]}
    monkeypatch.setattr(fog, "request", lambda url, body: json.dumps(page).encode())
    found = fog.search("CLCL")
    assert [url for *_, url in found] == ["https://example.org/a"]
